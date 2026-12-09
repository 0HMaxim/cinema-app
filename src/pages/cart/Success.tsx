// src/pages/cart/Success.tsx
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase.ts'
import type { Order } from '../../models/order.ts'
import { useApp } from '../../context/AppContext.tsx'

const CART_KEYS = ['cart_seats', 'cart_concessions', 'cart_session_meta', 'cart_route_id']

function readJson<T>(key: string): T | null {
    try {
        const raw = sessionStorage.getItem(key)
        return raw ? (JSON.parse(raw) as T) : null
    } catch {
        return null
    }
}

/* ───────────── иконки статуса ───────────── */
function StatusIcon({ kind }: { kind: 'pending' | 'paid' | 'failed' | 'error' }) {
    if (kind === 'pending') return (
        <svg className="w-8 h-8 animate-spin" viewBox="0 0 24 24" fill="none"
             style={{ color: 'var(--accent)' }} aria-hidden>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
    )
    const paid = kind === 'paid'
    return (
        <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
             style={{ color: paid ? '#22c55e' : '#ef4444' }} aria-hidden>
            {paid
                ? <path d="M5 13l4 4L19 7" />
                : <path d="M6 6l12 12M18 6L6 18" />}
        </svg>
    )
}

export default function Success() {
    const { t } = useApp()
    const { orderId } = useParams()
    const navigate = useNavigate()

    // t() может вернуть сам ключ, если перевода нет: тогда берём запасной текст
    const tr = (key: string, fallback: string) => {
        const v = t(key as any) as unknown
        return typeof v === 'string' && v && v !== key ? v : fallback
    }

    const [order, setOrder] = useState<Order | null | undefined>(undefined) // undefined = грузим
    const [loadError, setLoadError] = useState(false)
    const [slow, setSlow] = useState(false)

    // данные о сеансе берём один раз, до очистки корзины
    const [meta] = useState(() => readJson<any>('cart_session_meta'))

    /* слушаем заказ в реальном времени: вебхук банка меняет status */
    useEffect(() => {
        if (!orderId) { setOrder(null); return }
        const unsub = onSnapshot(
            doc(db, 'orders', orderId),
            snap => setOrder(snap.exists() ? (snap.data() as Order) : null),
            err => { console.error(err); setLoadError(true) },
        )
        return unsub
    }, [orderId])

    /* оплата прошла: очищаем корзину */
    useEffect(() => {
        if (order?.status === 'paid') CART_KEYS.forEach(k => sessionStorage.removeItem(k))
    }, [order?.status])

    /* если статус долго pending, подсказываем, что делать */
    useEffect(() => {
        if (order?.status !== 'pending') { setSlow(false); return }
        const id = setTimeout(() => setSlow(true), 45_000)
        return () => clearTimeout(id)
    }, [order?.status])

    function retry() {
        const routeId = sessionStorage.getItem('cart_route_id') || orderId
        navigate(`/cart/${routeId}/checkout`)
    }

    /* ───────────── определяем, что показывать ───────────── */
    let kind: 'pending' | 'paid' | 'failed' | 'error'
    if (loadError || order === null) kind = 'error'
    else if (order === undefined || order.status === 'pending') kind = 'pending'
    else kind = order.status === 'paid' ? 'paid' : 'failed'

    const titles = {
        pending: tr('successPendingTitle', 'Перевіряємо оплату…'),
        paid:    tr('successPaidTitle',    'Оплата пройшла успішно'),
        failed:  tr('successFailedTitle',  'Оплата не пройшла'),
        error:   tr('successErrorTitle',   'Замовлення не знайдено'),
    }
    const texts = {
        pending: tr('successPendingText', 'Не закривайте сторінку: підтвердження від банку зазвичай приходить за кілька секунд.'),
        paid:    tr('successPaidText',    'Покажіть номер замовлення в кінотеатрі.'),
        failed:  tr('successFailedText',  'Гроші не списано. Місця можна оплатити ще раз.'),
        error:   tr('successErrorText',   'Не вдалося завантажити замовлення. Перевірте посилання або спробуйте пізніше.'),
    }

    const shortId = (orderId ?? '').slice(0, 8).toUpperCase()

    return (
        <div className="max-w-xl mx-auto p-6">
            <div className="rounded-2xl border p-6 space-y-5"
                 style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)' }}>

                {/* Статус */}
                <div className="flex flex-col items-center text-center gap-3 pt-2">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center"
                         style={{ background: 'var(--surface-2)' }}>
                        <StatusIcon kind={kind} />
                    </div>
                    <h1 className="text-xl font-bold" style={{ color: 'var(--fg)' }}>{titles[kind]}</h1>
                    <p className="text-sm max-w-sm" style={{ color: 'var(--fg-muted)' }}>{texts[kind]}</p>

                    {kind === 'pending' && slow && (
                        <p className="text-xs rounded-xl px-4 py-3 border"
                           style={{ color: 'var(--fg-muted)', borderColor: 'var(--border-strong)', background: 'var(--surface-2)' }}>
                            {tr('successSlow', 'Підтвердження затримується. Якщо гроші вже списано, зачекайте хвилину або оновіть сторінку.')}
                        </p>
                    )}
                </div>

                {/* Квитки: только когда оплачено */}
                {kind === 'paid' && order && (
                    <>
                        <div className="rounded-xl p-4 text-center" style={{ background: 'var(--surface-2)' }}>
                            <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                                {tr('successOrderNumber', 'Номер замовлення')}
                            </p>
                            <p className="font-mono text-2xl font-bold tracking-wider mt-1" style={{ color: 'var(--fg)' }}>
                                {shortId}
                            </p>
                        </div>

                        {meta && (
                            <div className="text-sm space-y-1" style={{ color: 'var(--fg)' }}>
                                <p className="font-semibold text-base">{meta.movieTitle}</p>
                                <p style={{ color: 'var(--fg-muted)' }}>
                                    {meta.cinemaName}, {meta.hallName}
                                </p>
                                <p style={{ color: 'var(--fg-muted)' }}>
                                    {meta.date}, {meta.time}{meta.endTime ? `–${meta.endTime}` : ''}
                                    {meta.format && meta.format !== '—' ? `, ${meta.format}` : ''}
                                </p>
                            </div>
                        )}

                        <div>
                            {order.tickets.map(tk => (
                                <div key={`${tk.row}_${tk.seat}`}
                                     className="flex justify-between text-sm py-2 border-b"
                                     style={{ borderColor: 'var(--border)' }}>
                                    <span className="font-mono font-semibold" style={{ color: 'var(--fg)' }}>
                                        {tr('successRowSeat', 'Ряд {row}, місце {seat}')
                                            .replace('{row}', String(tk.row))
                                            .replace('{seat}', String(tk.seat))}
                                    </span>
                                    <span style={{ color: 'var(--fg-muted)' }}>{tk.price}₴</span>
                                </div>
                            ))}
                            {(order.concessions as any[] | undefined)?.map(item => (
                                <div key={item.id}
                                     className="flex justify-between text-sm py-2 border-b"
                                     style={{ borderColor: 'var(--border)' }}>
                                    <span style={{ color: 'var(--fg-muted)' }}>{item.name} × {item.quantity}</span>
                                    <span style={{ color: 'var(--fg-muted)' }}>{item.price * item.quantity}₴</span>
                                </div>
                            ))}
                            <div className="flex justify-between pt-3 font-bold" style={{ color: 'var(--fg)' }}>
                                <span>{tr('successTotal', 'Разом')}</span>
                                <span>{order.total}₴</span>
                            </div>
                        </div>
                    </>
                )}

                {/* Кнопки */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    {kind === 'failed' && (
                        <button onClick={retry}
                                className="flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                                style={{ background: 'var(--accent)', color: '#fff' }}>
                            {tr('successRetry', 'Спробувати ще раз')}
                        </button>
                    )}
                    <Link to="/"
                          className="flex-1 text-center rounded-xl px-4 py-3 text-sm font-semibold border transition-colors hover:border-[var(--accent)]"
                          style={{
                              borderColor: 'var(--border-strong)',
                              color: 'var(--fg)',
                              background: kind === 'paid' ? 'var(--accent)' : 'transparent',
                              ...(kind === 'paid' ? { color: '#fff', borderColor: 'var(--accent)' } : {}),
                          }}>
                        {tr('successHome', 'На головну')}
                    </Link>
                </div>
            </div>
        </div>
    )
}