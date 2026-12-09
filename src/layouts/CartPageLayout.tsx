// src/layouts/CartPageLayout.tsx
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { CartSessionInfo } from '../models/cart'
import CartSidebar from "../components/cart/CartSidebar.tsx"
import { useApp } from '../context/AppContext'
import Breadcrumbs from "../components/Breadcrumbs.tsx";

interface SidebarSummary {
    content:      ReactNode
    total:        number
    ctaLabel:     string
    onCta:        () => void
    ctaDisabled?: boolean
    note?:        string
}

interface Props {
    session:    CartSessionInfo
    sidebar:    SidebarSummary
    children:   ReactNode
    mobileBar?: ReactNode
}

export default function CartPageLayout({ session, sidebar, children, mobileBar }: Props) {
    const { t } = useApp()

    return (
        <div className="min-h-screen pb-24 select-none">
            {/* Sub-header */}
            <div
                className="backdrop-blur-sm sticky top-16 z-20 border-b"
                style={{
                    backgroundColor: 'color-mix(in srgb, var(--surface) 60%, transparent)',
                    borderColor: 'var(--border)',
                }}
            >
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
                    <Link
                        to={session.backHref}
                        className="text-sm shrink-0 transition-colors"
                        style={{ color: 'var(--fg-muted)' }}
                        onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
                        onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg-muted)')}
                    >
                        {t('cartBack')}
                    </Link>

                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: 'var(--fg)' }}>
                            {session.movieTitle}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--fg-muted)' }}>
                            {session.cinemaName} · {session.hallName} · {session.date} · {session.time}
                            {session.endTime && (
                                <span style={{ color: 'var(--fg-subtle)' }}> – {session.endTime}</span>
                            )}
                            {' · '}
                            <span style={{ color: 'var(--fg-muted)' }}>{session.format}</span>
                        </p>
                    </div>

                    {/* ← вместо CartBreadcrumbs */}
                    <Breadcrumbs className="hidden sm:flex py-0" />
                </div>
            </div>

            {/* Body */}
            <div className="max-w-5xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
                <div>{children}</div>
                <CartSidebar session={session} sidebar={sidebar} />
            </div>

            {mobileBar}
        </div>
    )
}