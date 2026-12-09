// src/components/Breadcrumbs.tsx
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'

interface BreadcrumbItem {
    label: string
    to?: string
}

interface BreadcrumbsProps {
    items?: BreadcrumbItem[]
    className?: string
}

const SEGMENT_KEY_MAP: Record<string, { key: string; to?: string }> = {
    movie:      { key: 'breadMovies',     to: '/movies'     },
    movies:     { key: 'breadMovies',     to: '/movies'     },
    cart:       { key: 'breadCart',       to: '/cart'       },
    cinema:     { key: 'breadCinemas',    to: '/cinemas'    },
    cinemas:    { key: 'breadCinemas',    to: '/cinemas'    },
    promotions: { key: 'breadPromotions', to: '/promotions' },
    about:      { key: 'breadAbout',      to: '/about'      },
    admin:      { key: 'breadAdmin',      to: '/admin'      },
}

export default function Breadcrumbs({ items, className = '' }: BreadcrumbsProps) {
    const { t } = useApp()
    const location = useLocation()

    const resolvedItems: BreadcrumbItem[] = items ?? buildAutoItems(location.pathname, t)

    if (resolvedItems.length <= 1) return null

    return (
        <nav aria-label="breadcrumb"
             className={`flex items-center gap-1 flex-wrap text-sm py-6 ${className}`}>
            {resolvedItems.map((item, i) => {
                const isLast = i === resolvedItems.length - 1
                return (
                    <span key={i} className="flex items-center gap-1"
                          style={{ color: 'var(--fg-muted)' }}>
                        {i > 0 && (
                            <span className="select-none text-xs"
                                  style={{ color: 'var(--border-strong)' }}>›</span>
                        )}
                        {isLast ? (
                            <span className="font-medium truncate max-w-[200px]"
                                  style={{ color: 'var(--fg)' }}>
                                {item.label}
                            </span>
                        ) : (
                            <Link
                                to={item.to ?? '/'}
                                className="transition-colors duration-150"
                                style={{ color: 'var(--fg-muted)' }}
                                onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
                                onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg-muted)')}
                            >
                                {item.label}
                            </Link>
                        )}
                    </span>
                )
            })}
        </nav>
    )
}

function buildAutoItems(pathname: string, t: (key: string) => string): BreadcrumbItem[] {
    const segments = pathname.split('/').filter(Boolean)
    const items: BreadcrumbItem[] = [{ label: t('home'), to: '/' }]

    segments.forEach((seg, i) => {
        const mapped = SEGMENT_KEY_MAP[seg]
        const isLast = i === segments.length - 1

        if (mapped) {
            items.push(isLast
                ? { label: t(mapped.key) }
                : { label: t(mapped.key), to: mapped.to }
            )
        } else {
            if (!isLast) {
                const path = '/' + segments.slice(0, i + 1).join('/')
                items.push({ label: seg, to: path })
            }
        }
    })

    return items
}