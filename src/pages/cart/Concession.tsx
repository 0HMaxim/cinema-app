// src/pages/cart/Concession.tsx

import type { ConcessionItem } from '../../models/order.ts'
import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../../firebase.ts'
import { collection, onSnapshot } from 'firebase/firestore'
import CartPageLayout from "../../layouts/CartPageLayout.tsx";
import {Button} from "@nextui-org/react";
import {useApp} from "../../context/AppContext.tsx";



export default function Concession() {
    const { t } = useApp()
    const navigate = useNavigate()
    const { orderId } = useParams()

    const [items,    setItems]    = useState<ConcessionItem[]>([])
    const [products, setProducts] = useState<ConcessionItem[]>([])

    const ticketsCart = useMemo(() => JSON.parse(
        sessionStorage.getItem('cart_seats') ?? '{"seats":[]}'
    ), [])

    const ticketsTotal: number =
        ticketsCart.seats?.reduce(
            (sum: number, seat: any) => sum + seat.price, 0
        ) ?? 0

    // Читаємо мета-дані сеансу зі збереженого кошика (cinemaId_sessionId)
    // Якщо хочеш — можна завантажити з Firestore, але для лейауту достатньо
    // того що вже є в cart_seats
    const sessionMeta = useMemo(() => {
        const raw = sessionStorage.getItem('cart_session_meta')
        return raw ? JSON.parse(raw) : null
    }, [])

    useEffect(() => {
        const unsub = onSnapshot(collection(db, 'concessions'), snapshot => {
            setProducts(
                snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ConcessionItem[]
            )
        })
        return () => unsub()
    }, [])

    function changeQuantity(product: Omit<ConcessionItem, 'quantity'>, delta: number) {
        setItems(prev => {
            const existing = prev.find(i => i.id === product.id)
            if (!existing && delta > 0) return [...prev, { ...product, quantity: 1 }]
            return prev
                .map(item =>
                    item.id === product.id
                        ? { ...item, quantity: Math.max(0, item.quantity + delta) }
                        : item
                )
                .filter(item => item.quantity > 0)
        })
    }

    const concessionTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const grandTotal       = ticketsTotal + concessionTotal

    function handleContinue() {
        sessionStorage.setItem('cart_concessions', JSON.stringify(items))
        navigate(`/cart/${orderId}/checkout`)
    }

    // ── Sidebar summary content ──────────────────────────────────────────────
    const sidebarContent = (
        <>
            {/* Tickets */}
            {ticketsCart.seats?.map((seat: any) => (
                <div key={`${seat.row}_${seat.seat}`}
                     className="flex justify-between text-sm py-1 border-b border-white/5">
                    <span className="font-mono font-semibold">{seat.label}</span>
                    <span className="text-zinc-300">{seat.price}₴</span>
                </div>
            ))}

            {/* Concessions */}
            {items.length > 0 && (
                <>
                    <div className="border-t border-white/10 my-2" />
                    {items.map(item => (
                        <div key={item.id}
                             className="flex justify-between text-sm py-1 border-b border-white/5">
                            <span className="text-zinc-300">{item.name} × {item.quantity}</span>
                            <span className="text-zinc-300">{item.price * item.quantity}₴</span>
                        </div>
                    ))}
                </>
            )}
        </>
    )

    // ── Fallback session info (якщо немає мета) ──────────────────────────────
    const sessionInfo = {
        movieTitle:  sessionMeta?.movieTitle  ?? '—',
        cinemaName:  sessionMeta?.cinemaName  ?? '—',
        hallName:    sessionMeta?.hallName    ?? '—',
        date:        sessionMeta?.date        ?? '—',
        time:        sessionMeta?.time        ?? '—',
        endTime:     sessionMeta?.endTime     ?? null,
        format:      sessionMeta?.format      ?? '—',
        backHref:    `/cart/${orderId}/seatplan`,
    }

    return (
        <CartPageLayout
            session={sessionInfo}
            sidebar={{
                content:  sidebarContent,
                total:    grandTotal,
                ctaLabel: `${t('cartNext')} → ${grandTotal}₴`,
                onCta:    handleContinue,
                note:     t('cartSkip'),
            }}
            mobileBar={
                <div className="fixed bottom-0 inset-x-0 lg:hidden backdrop-blur border-t px-4 py-3 flex items-center gap-3 z-30"
                     style={{
                         background:  'color-mix(in srgb, var(--surface) 95%, transparent)',
                         borderColor: 'var(--border-strong)',
                     }}>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                            {items.length} {t('cartItems')}
                        </p>
                        <p className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                            {grandTotal}₴
                        </p>
                    </div>
                    <Button
                        onPress={handleContinue}
                        className="px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                        style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                    >
                        {t('cartNext')} →
                    </Button>
                </div>
            }
        >

            <div className="grid sm:grid-cols-2 gap-4">
                {products.map(product => {
                    const quantity = items.find(i => i.id === product.id)?.quantity ?? 0
                    return (
                        <div key={product.id}
                             className="rounded-2xl border p-5 flex items-center gap-4"
                             style={{
                                 background:  'var(--surface-2)',
                                 borderColor: 'var(--border-strong)',
                             }}>
                            <span className="text-4xl">{product.image}</span>

                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm"
                                   style={{ color: 'var(--fg)' }}>
                                    {product.name}
                                </p>
                                <p className="text-xs mt-0.5"
                                   style={{ color: 'var(--fg-muted)' }}>
                                    {product.price}₴
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => changeQuantity(product, -1)}
                                    className="w-8 h-8 rounded-lg font-semibold text-sm transition-colors"
                                    style={{
                                        background: 'var(--surface-3)',
                                        color:      'var(--fg)',
                                        border:     '1px solid var(--border-strong)',
                                    }}
                                >−</button>
                                <span className="w-5 text-center font-semibold text-sm"
                                      style={{ color: 'var(--fg)' }}>
                        {quantity}
                    </span>
                                <button
                                    onClick={() => changeQuantity(product, 1)}
                                    className="w-8 h-8 rounded-lg font-semibold text-sm transition-colors"
                                    style={{
                                        background: 'var(--accent)',
                                        color:      'var(--accent-fg)',
                                    }}
                                >+</button>
                            </div>
                        </div>
                    )
                })}
            </div>


        </CartPageLayout>
    )
}