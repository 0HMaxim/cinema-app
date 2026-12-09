// src/components/cart/CartSidebar.tsx
import type { ReactNode } from 'react'
import type { CartSessionInfo } from '../../models/cart.ts'
import { useApp } from '../../context/AppContext'

interface SidebarSummary {
    content:      ReactNode
    total:        number
    ctaLabel:     string
    onCta:        () => void
    ctaDisabled?: boolean
    note?:        string
}

interface Props {
    session: CartSessionInfo
    sidebar: SidebarSummary
}

export default function CartSidebar({ session, sidebar }: Props) {
    const { t } = useApp()

    return (
        <div className="lg:sticky lg:top-[136px] space-y-4">

            <div className="rounded-2xl border p-5 space-y-4"
                 style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)' }}>

                <h2 className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
                    {t('cartOrderTitle')}
                </h2>

                <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
                    {sidebar.content}
                </div>

                <div className="flex justify-between items-center pt-2"
                     style={{ borderTop: '1px solid var(--border)' }}>
                    <span className="text-sm" style={{ color: 'var(--fg-muted)' }}>
                        {t('cartTotal')}
                    </span>
                    <span className="text-lg font-bold" style={{ color: 'var(--fg)' }}>
                        {sidebar.total}₴
                    </span>
                </div>

                <button
                    onClick={sidebar.onCta}
                    disabled={sidebar.ctaDisabled}
                    className="w-full py-3 rounded-xl font-semibold text-sm transition-colors
                               disabled:opacity-30 disabled:cursor-not-allowed"
                    style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                    {sidebar.ctaLabel}
                </button>

                {sidebar.note && (
                    <p className="text-center text-[11px]" style={{ color: 'var(--fg-subtle)' }}>
                        {sidebar.note}
                    </p>
                )}
            </div>

            <div className="rounded-2xl border p-4 space-y-3 text-xs"
                 style={{ background: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--fg-muted)' }}>
                <div className="flex justify-between">
                    <span>{t('cartHall')}</span>
                    <span style={{ color: 'var(--fg)' }}>{session.hallName}</span>
                </div>
                <div className="flex justify-between">
                    <span>{t('cartFormat')}</span>
                    <span style={{ color: 'var(--fg)' }}>{session.format}</span>
                </div>
                <div className="flex justify-between">
                    <span>{t('cartStart')}</span>
                    <span style={{ color: 'var(--fg)' }}>{session.time}</span>
                </div>
                {session.endTime && (
                    <div className="flex justify-between">
                        <span>{t('cartEnd')}</span>
                        <span style={{ color: 'var(--fg)' }}>{session.endTime}</span>
                    </div>
                )}
            </div>
        </div>
    )
}