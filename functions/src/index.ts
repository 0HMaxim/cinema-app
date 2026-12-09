// functions/src/index.ts
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import crypto from 'node:crypto'

initializeApp()
const db = getFirestore()

const MONO_TOKEN     = defineSecret('MONO_TOKEN')
const LIQPAY_PUBLIC  = defineSecret('LIQPAY_PUBLIC')
const LIQPAY_PRIVATE = defineSecret('LIQPAY_PRIVATE')

const REGION  = 'europe-west1'
const PROJECT = process.env.GCLOUD_PROJECT
const FN_URL  = (name: string) => `https://${REGION}-${PROJECT}.cloudfunctions.net/${name}`

const RETURN_BASES: Record<string, string> = {
    'http://localhost:5173':       'http://localhost:5173/',
    'https://YOUR_USER.github.io': 'https://YOUR_USER.github.io/cinema-app/',
}
type Method = 'mono' | 'privat24' | 'card' | 'applepay'

// какие способы оплаты показывает страница LiqPay
const LIQPAY_PAYTYPES: Record<Exclude<Method, 'mono'>, string> = {
    card:     'card',
    applepay: 'apay',
    privat24: 'privat24',
}

const liqpaySign = (data: string, privateKey: string) =>
    crypto.createHash('sha1').update(privateKey + data + privateKey).digest('base64')

/* ─────────── создание платежа ─────────── */
export const createPayment = onCall(
    { region: REGION, secrets: [MONO_TOKEN, LIQPAY_PUBLIC, LIQPAY_PRIVATE] },
    async (req) => {
        const { orderId, method, origin } = req.data as { orderId: string; method: Method; origin?: string }

        const snap = await db.doc(`orders/${orderId}`).get()
        if (!snap.exists) throw new HttpsError('not-found', 'Order not found')
        const order = snap.data()!
        if (order.status !== 'pending') throw new HttpsError('failed-precondition', 'Already processed')

        // TODO: пересчитай сумму здесь по ценам сеанса/снеков из Firestore,
        // не доверяй order.total, который записал клиент
        const total: number = order.total
        const base = RETURN_BASES[origin ?? ''] ?? Object.values(RETURN_BASES)[1]
        const resultUrl = `${base}#/cart/${orderId}/success`
        const description = `Квитки в кіно, замовлення ${orderId.slice(0, 8)}`

        /* ----- monobank ----- */
        if (method === 'mono') {
            const r = await fetch('https://api.monobank.ua/api/merchant/invoice/create', {
                method: 'POST',
                headers: { 'X-Token': MONO_TOKEN.value(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: Math.round(total * 100),   // копейки
                    ccy: 980,                           // UAH
                    merchantPaymInfo: { reference: orderId, destination: description },
                    redirectUrl: resultUrl,
                    webHookUrl:  FN_URL('monoWebhook'),
                    validity:    900,                   // ссылка живёт 15 минут
                }),
            })
            if (!r.ok) throw new HttpsError('internal', `monobank: ${await r.text()}`)
            const { invoiceId, pageUrl } = await r.json()
            await snap.ref.update({ provider: 'mono', invoiceId, paymentMethod: 'mono' })
            return { kind: 'redirect', url: pageUrl }
        }

        /* ----- LiqPay (Privat24 / карта / Apple Pay) ----- */
        const paytypes = LIQPAY_PAYTYPES[method as Exclude<Method, 'mono'>]
        if (!paytypes) throw new HttpsError('invalid-argument', 'Unknown method')

        const data = Buffer.from(JSON.stringify({
            public_key:  LIQPAY_PUBLIC.value(),
            version:     3,
            action:      'pay',
            amount:      total,
            currency:    'UAH',
            description,
            order_id:    orderId,
            result_url:  resultUrl,
            server_url:  FN_URL('liqpayWebhook'),
            paytypes,
            language:    'uk',
        })).toString('base64')

        await snap.ref.update({ provider: 'liqpay', paymentMethod: method })
        return {
            kind: 'form',
            url: 'https://www.liqpay.ua/api/3/checkout',
            fields: { data, signature: liqpaySign(data, LIQPAY_PRIVATE.value()) },
        }
    }
)

/* ─────────── вебхук monobank ─────────── */
let monoKeyCache: string | null = null
async function monoPubKey(token: string) {
    if (!monoKeyCache) {
        const r = await fetch('https://api.monobank.ua/api/merchant/pubkey', { headers: { 'X-Token': token } })
        const { key } = await r.json()
        monoKeyCache = Buffer.from(key, 'base64').toString('utf8')   // PEM
    }
    return monoKeyCache
}

export const monoWebhook = onRequest(
    { region: REGION, secrets: [MONO_TOKEN] },
    async (req, res) => {
        try {
            const sign = req.headers['x-sign'] as string
            const ok = crypto.createVerify('SHA256')
                .update(req.rawBody)
                .verify(await monoPubKey(MONO_TOKEN.value()), sign, 'base64')
            if (!ok) { res.status(400).send('Bad signature'); return }

            const { reference, status, amount } = req.body as { reference: string; status: string; amount: number }
            const ref = db.doc(`orders/${reference}`)
            const order = (await ref.get()).data()
            if (!order) { res.sendStatus(200); return }

            if (status === 'success' && order.status === 'pending') {
                if (amount !== Math.round(order.total * 100)) { res.status(400).send('Amount mismatch'); return }
                await ref.update({ status: 'paid', paidAt: Date.now() })
            } else if (['failure', 'expired', 'reversed'].includes(status) && order.status === 'pending') {
                await ref.update({ status: 'failed' })
            }
            res.sendStatus(200)
        } catch (e) {
            console.error(e)
            res.sendStatus(500)
        }
    }
)

/* ─────────── вебхук LiqPay ─────────── */
export const liqpayWebhook = onRequest(
    { region: REGION, secrets: [LIQPAY_PRIVATE] },
    async (req, res) => {
        const { data, signature } = req.body as { data: string; signature: string }
        if (signature !== liqpaySign(data, LIQPAY_PRIVATE.value())) {
            res.status(400).send('Bad signature'); return
        }

        const p = JSON.parse(Buffer.from(data, 'base64').toString('utf8'))
        const ref = db.doc(`orders/${p.order_id}`)
        const order = (await ref.get()).data()
        if (!order) { res.sendStatus(200); return }

        // 'sandbox' приходит при тестовых платежах
        if (['success', 'sandbox'].includes(p.status) && order.status === 'pending') {
            if (Number(p.amount) !== Number(order.total)) { res.status(400).send('Amount mismatch'); return }
            await ref.update({ status: 'paid', paidAt: Date.now() })
        } else if (['failure', 'error', 'reversed'].includes(p.status) && order.status === 'pending') {
            await ref.update({ status: 'failed' })
        }
        res.sendStatus(200)
    }
)