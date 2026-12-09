import {useRef, useState, useEffect, useLayoutEffect} from 'react'
import { Link } from 'react-router-dom'
import { Search, X, LoaderCircle, Film, ChevronDown } from 'lucide-react'
import { useApp } from '../../context/AppContext.tsx'
import { createPortal } from 'react-dom'
import {AnimatePresence, motion} from "framer-motion";

const TMDB_TOKEN = import.meta.env.VITE_TMDB_TOKEN
const LANG_TMDB: Record<string, string> = { uk: 'uk-UA', en: 'en-US', ru: 'ru-RU' }

interface SearchResult {
    id: number; title: string
    poster_path: string | null
    release_date: string; vote_average: number
}

export default function SearchBar() {
    const { lang, t } = useApp()
    const [query, setQuery]             = useState('')
    const [results, setResults]         = useState<SearchResult[]>([])
    const [searching, setSearching]     = useState(false)
    const [dropdownOpen, setDropdown]   = useState(false)
    const [focused, setFocused]         = useState(false)

    const searchRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 })

    useLayoutEffect(() => {
        if (dropdownOpen && searchRef.current) {
            const rect = searchRef.current.getBoundingClientRect()
            const isMobile = window.innerWidth < 640
            setDropdownPos({
                top:   rect.bottom + window.scrollY + 8,
                left:  isMobile ? 8 : rect.left + window.scrollX,
                width: isMobile ? window.innerWidth - 16 : rect.width,
            })
        }
    }, [dropdownOpen, results])

    useEffect(() => {
        if (timerRef.current) clearTimeout(timerRef.current)
        if (!query.trim()) { setResults([]); setDropdown(false); return }
        timerRef.current = setTimeout(async () => {
            setSearching(true)
            try {
                const res  = await fetch(
                    `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&language=${LANG_TMDB[lang]}&page=1`,
                    { headers: { Authorization: `Bearer ${TMDB_TOKEN}` } }
                )
                const data = await res.json()
                setResults(data.results?.slice(0, 6) ?? [])
                setDropdown(true)
            } catch { setResults([]) }
            finally { setSearching(false) }
        }, 400)
    }, [query, lang])

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            const target = e.target as Node
            const clickedInsideSearch = searchRef.current?.contains(target)
            const clickedInsideDropdown = dropdownRef.current?.contains(target)
            if (!clickedInsideSearch && !clickedInsideDropdown) {
                setDropdown(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    // Добавь временно в SearchBar
    console.log('TOKEN:', import.meta.env.VITE_TMDB_TOKEN)

    return (
        <div ref={searchRef} className="relative w-full navbar-btn">
            <div
                className="flex items-center gap-2 h-9 px-3 rounded-xl nav-item"
                style={{
                    boxShadow: focused ? '0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent)' : 'none',
                }}
            >
                {searching
                    ? <LoaderCircle size={15} className="animate-spin shrink-0" style={{ color: 'var(--fg-subtle)' }} />
                    : <Search size={15} className="shrink-0" style={{ color: 'var(--fg-subtle)' }} />
                }
                <input
                    type="text" value={query}
                    onChange={e => setQuery(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder={t('search')}
                    className="flex-1 bg-transparent border-none outline-none text-[0.8125rem] min-w-0"
                    style={{ color: 'var(--fg)' }}
                />
                {query && (
                    <button onClick={() => { setQuery(''); setResults([]); setDropdown(false) }}
                            style={{ color: 'var(--fg-subtle)', flexShrink: 0 }}>
                        <X size={14} />
                    </button>
                )}
            </div>

            {createPortal(
                <AnimatePresence>
                    {dropdownOpen && results.length > 0 && (
                        <motion.div
                            key="results"
                            ref={dropdownRef}
                            initial={{ opacity: 0, y: -8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8, scale: 0.98 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            style={{
                                position: 'absolute',
                                top: dropdownPos.top,
                                left: dropdownPos.left,
                                width: dropdownPos.width,
                                zIndex: 9999,
                                borderRadius: 16,
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                backgroundColor: 'var(--surface)',
                                boxShadow: '0 16px 48px rgba(0,0,0,0.35)',
                            }}
                        >
                            {results.map((m, i) => (
                                <Link
                                    key={m.id}
                                    to={`/movie/${m.id}`}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={() => { setQuery(''); setDropdown(false) }}
                                    className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-[color:var(--surface-2)]"
                                    style={{ borderBottom: i < results.length - 1 ? '1px solid var(--border)' : 'none' }}
                                >
                                    {m.poster_path
                                        ? <img src={`https://image.tmdb.org/t/p/w92${m.poster_path}`} alt={m.title} className="w-9 h-12 object-cover rounded-lg shrink-0" />
                                        : <div className="w-9 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--fg-subtle)' }}><Film size={16} /></div>
                                    }
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[0.8125rem] font-medium truncate" style={{ color: 'var(--fg)' }}>{m.title}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[0.6875rem]" style={{ color: 'var(--fg-muted)' }}>{m.release_date?.slice(0, 4) ?? '—'}</span>
                                            {m.vote_average > 0 && <span className="text-[0.6875rem] font-medium" style={{ color: 'var(--accent)' }}>★ {m.vote_average.toFixed(1)}</span>}
                                        </div>
                                    </div>
                                    <ChevronDown size={14} className="shrink-0 -rotate-90" style={{ color: 'var(--fg-subtle)' }} />
                                </Link>
                            ))}
                        </motion.div>
                    )}

                    {dropdownOpen && query && results.length === 0 && !searching && (
                        <motion.div
                            key="not-found"
                            ref={dropdownRef}
                            initial={{ opacity: 0, y: -8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8, scale: 0.98 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            style={{
                                position: 'absolute',
                                top: dropdownPos.top,
                                left: dropdownPos.left,
                                width: dropdownPos.width,
                                zIndex: 9999,
                                borderRadius: 16,
                                border: '1px solid var(--border)',
                                backgroundColor: 'var(--surface)',
                                padding: '16px',
                                textAlign: 'center',
                            }}
                        >
                            <Film size={24} className="mx-auto mb-2" style={{ color: 'var(--fg-subtle)' }} />
                            <p className="text-[0.8125rem]" style={{ color: 'var(--fg-muted)' }}>{t('searchNotFound')}</p>
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    )
}