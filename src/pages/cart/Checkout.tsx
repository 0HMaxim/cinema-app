// src/pages/cart/Checkout.tsx
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { doc, setDoc } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { db, functions } from '../../firebase.ts'
import type { Order } from '../../models/order.ts'
import CartLayout from '../../layouts/CartPageLayout.tsx'
import { useApp } from '../../context/AppContext.tsx'

interface SelectedSeat {
    row: number; seat: number; category: string; price: number; label: string
}
interface Cart { cinemaId: string; sessionId: string; seats: SelectedSeat[] }

const read = <T,>(key: string, fallback: T): T => {
    try {
        const raw = sessionStorage.getItem(key)
        return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
        return fallback
    }
}

function Field(props: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            {...props}
            className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-colors
                       bg-[var(--surface-2)] border border-[var(--border-strong)]
                       text-[var(--fg)] placeholder:text-[var(--fg-muted)]
                       focus:border-[var(--accent)]"
        />
    )
}

export default function Checkout() {
    const { t } = useApp()
    const { orderId } = useParams()

    const [name,   setName]   = useState('')
    const [email,  setEmail]  = useState('')
    const [phone,  setPhone]  = useState('')
    const [saving, setSaving] = useState(false)
    const [error,  setError]  = useState<string | null>(null)

    const cart        = useMemo(() => read<Cart | null>('cart_seats', null), [])
    const concessions = useMemo(() => read<any[]>('cart_concessions', []), [])
    const sessionMeta = useMemo(() => read<any>('cart_session_meta', null), [])

    const ticketsTotal = cart?.seats.reduce((s, x) => s + x.price, 0) ?? 0
    const snacksTotal  = concessions.reduce((s, i) => s + i.price * i.quantity, 0)
    const grandTotal   = ticketsTotal + snacksTotal

    async function handlePay() {
        if (!name || !email || !phone) { alert(t('checkoutFillAll')); return }
        if (!cart || saving) return

        setSaving(true)
        setError(null)
        try {
            // 1. заказ со статусом pending
            const id = crypto.randomUUID()
            const order: Order = {
                id,
                cinemaId:  cart.cinemaId,
                sessionId: cart.sessionId,
                customer:  { name, email, phone },
                tickets:   cart.seats.map(s => ({
                    row: s.row, seat: s.seat, category: s.category as any, price: s.price,
                })),
                concessions,
                total:         grandTotal,
                paymentMethod: 'mono',
                status:        'pending',
                createdAt:     Date.now(),
            }
            await setDoc(doc(db, 'orders', id), order)

            // 2. сервер создаёт счёт в monobank
            const create = httpsCallable<
                { orderId: string; method: 'mono'; origin: string },
                { kind: 'redirect'; url: string }
            >(functions, 'createPayment')

            sessionStorage.setItem('cart_route_id', orderId ?? '')
            const { data } = await create({ orderId: id, method: 'mono', origin: window.location.origin })
            // 3. уходим на страницу оплаты monobank
            //    (корзину очищай на странице успеха, когда заказ станет paid)
            window.location.href = data.url
        } catch (e) {
            console.error(e)
            setError(t('checkoutError'))
            setSaving(false)
        }
    }

    if (!cart) return (
        <div className="max-w-4xl mx-auto p-6 text-center" style={{ color: 'var(--fg-muted)' }}>
            {t('checkoutNotFound')}
        </div>
    )

    const sidebarContent = (
        <>
            {cart.seats.map(seat => (
                <div key={`${seat.row}_${seat.seat}`}
                     className="flex justify-between text-sm py-1 border-b"
                     style={{ borderColor: 'var(--border)' }}>
                    <span className="font-mono font-semibold" style={{ color: 'var(--fg)' }}>
                        {seat.label}
                    </span>
                    <span style={{ color: 'var(--fg-muted)' }}>{seat.price}₴</span>
                </div>
            ))}
            {concessions.length > 0 && (
                <>
                    <div className="border-t my-2" style={{ borderColor: 'var(--border)' }} />
                    {concessions.map((item: any) => (
                        <div key={item.id}
                             className="flex justify-between text-sm py-1 border-b"
                             style={{ borderColor: 'var(--border)' }}>
                            <span style={{ color: 'var(--fg-muted)' }}>{item.name} × {item.quantity}</span>
                            <span style={{ color: 'var(--fg-muted)' }}>{item.price * item.quantity}₴</span>
                        </div>
                    ))}
                </>
            )}
        </>
    )

    const sessionInfo = {
        movieTitle: sessionMeta?.movieTitle ?? '—',
        cinemaName: sessionMeta?.cinemaName ?? '—',
        hallName:   sessionMeta?.hallName   ?? '—',
        date:       sessionMeta?.date       ?? '—',
        time:       sessionMeta?.time       ?? '—',
        endTime:    sessionMeta?.endTime    ?? null,
        format:     sessionMeta?.format     ?? '—',
        backHref:   `/cart/${orderId}/concession`,
    }

    return (
        <CartLayout
            session={sessionInfo}
            sidebar={{
                content:     sidebarContent,
                total:       grandTotal,
                ctaLabel:    saving ? t('checkoutSaving') : `${t('checkoutPay')} ${grandTotal}₴`,
                onCta:       handlePay,
                ctaDisabled: !name || !email || !phone || saving,
            }}
        >
            <div className="space-y-6">

                {/* Данные покупателя */}
                <div className="rounded-2xl border p-6 space-y-4"
                     style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)' }}>
                    <h1 className="text-lg font-bold" style={{ color: 'var(--fg)' }}>
                        {t('checkoutCustomer')}
                    </h1>
                    <Field type="text"  placeholder={t('checkoutName')}  value={name}  onChange={e => setName(e.target.value)}  autoComplete="name" />
                    <Field type="email" placeholder="Email"              value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
                    <Field type="tel"   placeholder={t('checkoutPhone')} value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" />
                </div>

                {/* Оплата: monobank (карта, Apple Pay, Google Pay, mono pay на его странице) */}
                <div className="rounded-2xl border p-6 space-y-3"
                     style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)' }}>
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold" style={{ color: 'var(--fg)' }}>
                            {t('checkoutPaymentMethod')}
                        </h2>
                        <span className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                            🔒 {t('checkoutSecure')}
                        </span>
                    </div>

                    <div className="flex items-center gap-4 p-4 rounded-xl border"
                         style={{
                             borderColor: 'var(--accent)',
                             background:  'color-mix(in srgb, var(--accent) 8%, transparent)',
                             boxShadow:   '0 0 0 1px var(--accent)',
                         }}>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>Debit Card </p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                                Visa, Mastercard, Apple Pay, Google Pay, mono pay
                            </p>
                        </div>
                        <span className="ml-auto px-2 py-1 rounded-md text-[11px] font-bold leading-none
                                         bg-black text-white border border-white/20">
                            mono
                        </span>
                    </div>

                    {error && (
                        <p role="alert"
                           className="rounded-xl px-4 py-3 text-sm border border-red-500/30 bg-red-500/10 text-red-500">
                            {error}
                        </p>
                    )}

                    <p className="text-xs text-center pt-1" style={{ color: 'var(--fg-muted)' }}>
                        {t('checkoutRedirectNote')}
                    </p>
                </div>
            </div>
        </CartLayout>
    )
}