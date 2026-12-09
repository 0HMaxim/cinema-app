import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Breadcrumbs from '../components/Breadcrumbs'
import { Search, X } from 'lucide-react'
import { motion } from 'framer-motion'

const TMDB_TOKEN = import.meta.env.VITE_TMDB_TOKEN
const LANG_TMDB: Record<string, string> = { uk: 'uk-UA', en: 'en-US', ru: 'ru-RU' }

// '|' = ИЛИ (комедия или драма), ',' = И (комедия и драма)
const GENRE_JOIN = '|'
// Максимум запросов к TMDB за один раз (годы × языки × страницы)
const MAX_REQUESTS = 24

// ─── Labels ────────────────────────────────────────────────────────────────────

const TABS_LABELS: Record<string, Record<string, string>> = {
    uk: { all: 'Усі', now: 'Зараз у кіно', soon: 'Скоро у прокаті', archive: 'Архів' },
    en: { all: 'All', now: 'Now Playing',  soon: 'Coming Soon',      archive: 'Archive' },
    ru: { all: 'Все', now: 'Сейчас в кино', soon: 'Скоро в прокате', archive: 'Архив' },
}

const UI: Record<string, Record<string, string>> = {
    uk: {
        title: 'Фільми', search: 'Пошук фільмів...', genre: 'Жанр', year: 'Рік',
        language: 'Мова', actor: 'Актор', director: 'Режисер', country: 'Країна',
        clearAll: 'Скинути', noResults: 'Нічого не знайдено',
        actorSearch: 'Пошук актора...', popular: 'Популярні',
    },
    en: {
        title: 'Movies', search: 'Search movies...', genre: 'Genre', year: 'Year',
        language: 'Language', actor: 'Actor', director: 'Director', country: 'Country',
        clearAll: 'Reset', noResults: 'Nothing found',
        actorSearch: 'Search actor...', popular: 'Popular',
    },
    ru: {
        title: 'Фильмы', search: 'Поиск фильмов...', genre: 'Жанр', year: 'Год',
        language: 'Язык', actor: 'Актёр', director: 'Режиссёр', country: 'Страна',
        clearAll: 'Сбросить', noResults: 'Ничего не найдено',
        actorSearch: 'Поиск актёра...', popular: 'Популярные',
    },
}

const GENRES = [
    { id: 28,    uk: 'Бойовик',        en: 'Action',      ru: 'Боевик'         },
    { id: 12,    uk: 'Пригоди',        en: 'Adventure',   ru: 'Приключения'    },
    { id: 16,    uk: 'Анімація',       en: 'Animation',   ru: 'Анимация'       },
    { id: 35,    uk: 'Комедія',        en: 'Comedy',      ru: 'Комедия'        },
    { id: 80,    uk: 'Кримінал',       en: 'Crime',       ru: 'Криминал'       },
    { id: 99,    uk: 'Документальний', en: 'Documentary', ru: 'Документальный' },
    { id: 18,    uk: 'Драма',          en: 'Drama',       ru: 'Драма'          },
    { id: 10751, uk: 'Сімейний',       en: 'Family',      ru: 'Семейный'       },
    { id: 14,    uk: 'Фентезі',        en: 'Fantasy',     ru: 'Фэнтези'        },
    { id: 36,    uk: 'Історичний',     en: 'History',     ru: 'История'        },
    { id: 27,    uk: 'Жахи',           en: 'Horror',      ru: 'Ужасы'          },
    { id: 10402, uk: 'Музичний',       en: 'Music',       ru: 'Музыкальный'    },
    { id: 9648,  uk: 'Детектив',       en: 'Mystery',     ru: 'Детектив'       },
    { id: 10749, uk: 'Романтика',      en: 'Romance',     ru: 'Романтика'      },
    { id: 878,   uk: 'Фантастика',     en: 'Sci-Fi',      ru: 'Фантастика'     },
    { id: 53,    uk: 'Трилер',         en: 'Thriller',    ru: 'Триллер'        },
    { id: 10752, uk: 'Військовий',     en: 'War',         ru: 'Военный'        },
    { id: 37,    uk: 'Вестерн',        en: 'Western',     ru: 'Вестерн'        },
]

const LANGUAGES = [
    { code: 'en', uk: 'Англійська',    en: 'English',    ru: 'Английский'    },
    { code: 'fr', uk: 'Французька',    en: 'French',     ru: 'Французский'   },
    { code: 'de', uk: 'Німецька',      en: 'German',     ru: 'Немецкий'      },
    { code: 'es', uk: 'Іспанська',     en: 'Spanish',    ru: 'Испанский'     },
    { code: 'it', uk: 'Італійська',    en: 'Italian',    ru: 'Итальянский'   },
    { code: 'ja', uk: 'Японська',      en: 'Japanese',   ru: 'Японский'      },
    { code: 'ko', uk: 'Корейська',     en: 'Korean',     ru: 'Корейский'     },
    { code: 'zh', uk: 'Китайська',     en: 'Chinese',    ru: 'Китайский'     },
    { code: 'ru', uk: 'Російська',     en: 'Russian',    ru: 'Русский'       },
    { code: 'uk', uk: 'Українська',    en: 'Ukrainian',  ru: 'Украинский'    },
    { code: 'hi', uk: 'Гінді',         en: 'Hindi',      ru: 'Хинди'         },
    { code: 'pt', uk: 'Португальська', en: 'Portuguese', ru: 'Португальский' },
]

const currentYear = new Date().getFullYear()
// от следующего года (для «скоро») до 1980
const YEARS = Array.from({ length: currentYear + 1 - 1980 + 1 }, (_, i) => currentYear + 1 - i)

// ─── Types ─────────────────────────────────────────────────────────────────────

type TabKey = 'all' | 'now' | 'soon' | 'archive'
type LangKey = 'uk' | 'en' | 'ru'
const TAB_KEYS: TabKey[] = ['all', 'now', 'soon', 'archive']

interface Movie {
    id: number
    title: string
    poster_path: string | null
    release_date?: string
    vote_average?: number
    popularity?: number
    original_language?: string
    genre_ids?: number[]
}

interface Actor { id: number; name: string; profile: string | null }
interface Person { id: number; name: string }
interface CountryFilter { code: string; name: string }

// ─── TMDB fetch ────────────────────────────────────────────────────────────────

async function fetchMovies(
    tab: TabKey,
    tmdbLang: string,
    genreIds: string[],
    years: string[],
    languages: string[],
    actorIds: number[],
    directorId: number | null,
    country: string,
): Promise<Movie[]> {
    const h = { Authorization: `Bearer ${TMDB_TOKEN}` }
    const day = 86400_000
    const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
    const today = iso(Date.now())

    // Диапазоны дат: выбранные годы складываются (2022 + 2023 = оба года).
    // Если годы не выбраны, диапазон берётся от вкладки.
    let ranges: { gte: string; lte: string }[]
    if (years.length) {
        ranges = [...years]
            .sort()
            .reverse()
            .map(y => ({ gte: `${y}-01-01`, lte: `${y}-12-31` }))
    } else {
        let gte = '1900-01-01'
        let lte = '2100-12-31'
        // с актёром или режиссёром вкладки не режут по датам
        if (!actorIds.length && !directorId) {
            if (tab === 'now')          { gte = iso(Date.now() - 180 * day); lte = today }
            else if (tab === 'soon')    { gte = today; lte = iso(Date.now() + 120 * day) }
            else if (tab === 'archive') { lte = '2022-12-31' }
        }
        ranges = [{ gte, lte }]
    }

    const base = new URLSearchParams({ language: tmdbLang, sort_by: 'popularity.desc' })
    if (genreIds.length) base.set('with_genres', genreIds.join(GENRE_JOIN))
    if (actorIds.length) base.set('with_cast', actorIds.join(','))
    if (directorId)      base.set('with_crew', String(directorId))
    if (country)         base.set('with_origin_country', country)

    const langs = languages.length ? languages : ['']
    const combos = ranges.length * langs.length
    const pagesPerCombo = combos === 1 ? 3 : combos <= 4 ? 2 : 1

    const jobs: { range: { gte: string; lte: string }; lg: string; page: number }[] = []
    for (const range of ranges)
        for (const lg of langs)
            for (let page = 1; page <= pagesPerCombo; page++)
                jobs.push({ range, lg, page })

    const pages = await Promise.all(
        jobs.slice(0, MAX_REQUESTS).map(({ range, lg, page }) => {
            const p = new URLSearchParams(base)
            p.set('primary_release_date.gte', range.gte)
            p.set('primary_release_date.lte', range.lte)
            if (lg) p.set('with_original_language', lg)
            p.set('page', String(page))
            return fetch(`https://api.themoviedb.org/3/discover/movie?${p}`, { headers: h })
                .then(r => r.json())
                .catch(() => ({ results: [] }))
        })
    )

    const seen = new Set<number>()
    const all: Movie[] = pages
        .flatMap(p => p.results ?? [])
        .filter((m: Movie) => (seen.has(m.id) ? false : (seen.add(m.id), true)))

    return combos > 1
        ? all.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
        : all
}

const toActor = (p: any): Actor => ({ id: p.id, name: p.name, profile: p.profile_path ?? null })

async function searchActors(name: string): Promise<Actor[]> {
    const h = { Authorization: `Bearer ${TMDB_TOKEN}` }
    const res = await fetch(
        `https://api.themoviedb.org/3/search/person?query=${encodeURIComponent(name)}&page=1`,
        { headers: h }
    ).then(r => r.json()).catch(() => ({ results: [] }))
    const list: any[] = res.results ?? []
    const acting = list.filter(p => p.known_for_department === 'Acting')
    return (acting.length ? acting : list).slice(0, 18).map(toActor)
}

async function fetchPopularActors(): Promise<Actor[]> {
    const h = { Authorization: `Bearer ${TMDB_TOKEN}` }
    const res = await fetch(
        'https://api.themoviedb.org/3/person/popular?page=1',
        { headers: h }
    ).then(r => r.json()).catch(() => ({ results: [] }))
    return (res.results ?? [])
        .filter((p: any) => p.known_for_department === 'Acting')
        .slice(0, 18)
        .map(toActor)
}

// ─── Grid ──────────────────────────────────────────────────────────────────────

const GRID_CLASSES =
    'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'

function MovieGrid({ movies, onMovieClick }: { movies: Movie[]; onMovieClick: (id: number) => void }) {
    return (
        <div className={GRID_CLASSES}>
            {movies.map(movie => (
                <button
                    key={movie.id}
                    type="button"
                    onClick={() => onMovieClick(movie.id)}
                    className="group flex flex-col gap-2 text-left outline-none"
                >
                    <div
                        className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]
                                   shadow-sm transition-all duration-300
                                   group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-black/30
                                   group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]"
                    >
                        {movie.poster_path ? (
                            <img
                                src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                                alt={movie.title}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-4xl text-[var(--fg-subtle)]">
                                🎬
                            </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                        {!!movie.vote_average && movie.vote_average > 0 && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                                <span className="text-[var(--accent)]">★</span>
                                {movie.vote_average.toFixed(1)}
                            </span>
                        )}
                    </div>

                    <div className="px-0.5">
                        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--fg)] transition-colors group-hover:text-[var(--accent)] sm:text-sm">
                            {movie.title}
                        </p>
                        {movie.release_date && (
                            <p className="mt-0.5 text-xs text-[var(--fg-subtle)]">
                                {movie.release_date.slice(0, 4)}
                            </p>
                        )}
                    </div>
                </button>
            ))}
        </div>
    )
}

function GridSkeleton() {
    return (
        <div className={`${GRID_CLASSES} animate-pulse`}>
            {Array.from({ length: 18 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-2">
                    <div className="aspect-[2/3] w-full rounded-xl bg-[var(--surface-2)]" />
                    <div className="h-3 w-4/5 rounded bg-[var(--surface-2)]" />
                    <div className="h-2.5 w-1/3 rounded bg-[var(--surface-2)]" />
                </div>
            ))}
        </div>
    )
}

// ─── Main ──────────────────────────────────────────────────────────────────────

const splitParam = (v: string | null) => (v ?? '').split(',').filter(Boolean)

export default function Movies() {
    const { lang } = useApp()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const l = lang as LangKey
    const tmdbLang = LANG_TMDB[lang]
    const ui       = UI[lang]
    const tabs     = TABS_LABELS[lang]

    // ── Начальные значения из URL (ссылки со страницы фильма) ──
    const tabParam = searchParams.get('tab') as TabKey
    const initTab: TabKey = TAB_KEYS.includes(tabParam) ? tabParam : 'now'

    const [activeTab,      setActiveTab     ] = useState<TabKey>(initTab)
    const [genreIds,       setGenreIds      ] = useState<string[]>(() => splitParam(searchParams.get('genre')))
    const [years,          setYears         ] = useState<string[]>(() => splitParam(searchParams.get('year')))
    const [languages,      setLanguages     ] = useState<string[]>(() => splitParam(searchParams.get('language')))
    const [selectedActors, setSelectedActors] = useState<Actor[]>(() => {
        const id = Number(searchParams.get('cast'))
        const name = searchParams.get('castName')
        return id && name ? [{ id, name, profile: searchParams.get('castPhoto') }] : []
    })
    const [director, setDirector] = useState<Person | null>(() => {
        const id = Number(searchParams.get('director'))
        const name = searchParams.get('directorName')
        return id && name ? { id, name } : null
    })
    const [country, setCountry] = useState<CountryFilter | null>(() => {
        const code = searchParams.get('country')
        return code ? { code, name: searchParams.get('countryName') ?? code } : null
    })
    const [search, setSearch] = useState('')

    const [movies,  setMovies ] = useState<Movie[]>([])
    const [loading, setLoading] = useState(true)

    // Загрузка фильмов при смене фильтров (с защитой от гонки запросов)
    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setMovies([])
        fetchMovies(
            activeTab, tmdbLang, genreIds, years, languages,
            selectedActors.map(a => a.id), director?.id ?? null, country?.code ?? '',
        )
            .then(r => { if (!cancelled) setMovies(r) })
            .catch(console.error)
            .finally(() => { if (!cancelled) setLoading(false) })
        return () => { cancelled = true }
    }, [activeTab, tmdbLang, genreIds, years, languages, selectedActors, director, country])

    // Синхронизация с URL (актёр/режиссёр/страна считываются один раз и убираются из адреса)
    useEffect(() => {
        const next = new URLSearchParams()
        next.set('tab', activeTab)
        if (genreIds.length)  next.set('genre', genreIds.join(','))
        if (years.length)     next.set('year', years.join(','))
        if (languages.length) next.set('language', languages.join(','))
        setSearchParams(next, { replace: true })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, genreIds, years, languages])

    const displayMovies = useMemo(() => {
        if (!search.trim()) return movies
        const q = search.toLowerCase()
        return movies.filter(m => m.title?.toLowerCase().includes(q))
    }, [movies, search])

    const hasFilters = !!(
        genreIds.length || years.length || languages.length ||
        selectedActors.length || director || country
    )

    const resetFilters = () => {
        setGenreIds([]); setYears([]); setLanguages([])
        setSelectedActors([]); setDirector(null); setCountry(null); setSearch('')
    }

    const genreName = (id: string) => GENRES.find(g => g.id === Number(id))?.[l] ?? id
    const langName  = (code: string) => LANGUAGES.find(lg => lg.code === code)?.[l] ?? code

    return (
        <div style={{ minHeight: '100vh', color: 'var(--fg)' }}>
            <Breadcrumbs />

            <div style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 20px 0' }}>

                {/* ── Header ── */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>
                        {ui.title}
                    </h1>
                    {hasFilters && (
                        <button
                            onClick={resetFilters}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '4px 10px', borderRadius: 20,
                                border: '1px solid var(--border-strong)',
                                background: 'var(--surface-2)', color: 'var(--fg-muted)',
                                fontSize: 12, cursor: 'pointer',
                            }}
                        >
                            <X size={11} />
                            {ui.clearAll}
                        </button>
                    )}
                </div>

                {/* ── Search input ── */}
                <div style={{ position: 'relative', marginBottom: 16, maxWidth: 480 }}>
                    <Search
                        size={15}
                        style={{
                            position: 'absolute', left: 12, top: '50%',
                            transform: 'translateY(-50%)', color: 'var(--fg-subtle)',
                            pointerEvents: 'none',
                        }}
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={ui.search}
                        style={{
                            width: '100%', padding: '9px 36px 9px 36px',
                            borderRadius: 12, border: '1px solid var(--border)',
                            background: 'var(--surface-2)', color: 'var(--fg)',
                            fontSize: 13, outline: 'none', boxSizing: 'border-box',
                        }}
                    />
                    {search && (
                        <button
                            onClick={() => setSearch('')}
                            style={{
                                position: 'absolute', right: 10, top: '50%',
                                transform: 'translateY(-50%)', background: 'none',
                                border: 'none', cursor: 'pointer', color: 'var(--fg-subtle)',
                                padding: 2,
                            }}
                        >
                            <X size={13} />
                        </button>
                    )}
                </div>

                {/* ── Filters row (панели поверх вкладок) ── */}
                <div className="relative z-30 mb-5 flex flex-wrap items-center gap-2.5">
                    <CheckboxDropdown
                        label={ui.genre}
                        options={GENRES.map(g => ({ value: String(g.id), label: g[l] }))}
                        selected={genreIds}
                        onChange={setGenreIds}
                    />

                    <CheckboxDropdown
                        label={ui.year}
                        options={YEARS.map(y => ({ value: String(y), label: String(y) }))}
                        selected={years}
                        onChange={setYears}
                    />

                    <CheckboxDropdown
                        label={ui.language}
                        options={LANGUAGES.map(lg => ({ value: lg.code, label: lg[l] }))}
                        selected={languages}
                        onChange={setLanguages}
                    />

                    <ActorPicker
                        label={ui.actor}
                        searchPlaceholder={ui.actorSearch}
                        popularLabel={ui.popular}
                        selected={selectedActors}
                        onChange={setSelectedActors}
                    />
                </div>

                {/* ── Active filter chips ── */}
                {hasFilters && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {genreIds.map(id => (
                            <Chip key={`g${id}`} label={ui.genre} value={genreName(id)}
                                  onClear={() => setGenreIds(prev => prev.filter(x => x !== id))} />
                        ))}
                        {years.map(y => (
                            <Chip key={`y${y}`} label={ui.year} value={y}
                                  onClear={() => setYears(prev => prev.filter(x => x !== y))} />
                        ))}
                        {languages.map(code => (
                            <Chip key={`l${code}`} label={ui.language} value={langName(code)}
                                  onClear={() => setLanguages(prev => prev.filter(x => x !== code))} />
                        ))}
                        {selectedActors.map(a => (
                            <Chip key={`a${a.id}`} label={ui.actor} value={a.name}
                                  onClear={() => setSelectedActors(prev => prev.filter(x => x.id !== a.id))} />
                        ))}
                        {director && (
                            <Chip label={ui.director} value={director.name} onClear={() => setDirector(null)} />
                        )}
                        {country && (
                            <Chip label={ui.country} value={country.name} onClear={() => setCountry(null)} />
                        )}
                    </div>
                )}

                {/* ── Tabs ── */}
                <div
                    className="mb-6 flex overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    style={{ borderColor: 'var(--border)' }}
                >
                    {TAB_KEYS.map(key => (
                        <button
                            key={key}
                            onClick={() => setActiveTab(key)}
                            style={{
                                position: 'relative',
                                padding: '10px 16px', fontSize: 14, whiteSpace: 'nowrap',
                                background: 'none', border: 'none',
                                borderBottom: '2px solid transparent',
                                cursor: 'pointer', letterSpacing: '0.01em',
                                fontWeight: activeTab === key ? 600 : 400,
                                color: activeTab === key ? 'var(--fg)' : 'var(--fg-muted)',
                                marginBottom: -1,
                                transition: 'color 0.4s, font-weight 0.4s',
                            }}
                        >
                            {tabs[key]}
                            {!loading && (
                                <span style={{
                                    marginLeft: 6, fontSize: 11,
                                    fontFamily: 'monospace',
                                    opacity: activeTab === key ? 0.6 : 0.25,
                                }}>
                                    {activeTab === key ? displayMovies.length : ''}
                                </span>
                            )}

                            {activeTab === key && (
                                <motion.div
                                    layoutId="tab-indicator"
                                    style={{
                                        position: 'absolute',
                                        bottom: -1, left: 0, right: 0,
                                        height: 2,
                                        background: 'var(--accent)',
                                        borderRadius: 2,
                                    }}
                                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Grid ── */}
            <div className="mx-auto w-full max-w-[1600px] px-3 pb-10 sm:px-5">
                {loading ? (
                    <GridSkeleton />
                ) : displayMovies.length === 0 ? (
                    <div className="py-16 text-center text-[var(--fg-muted)]">
                        <div className="mb-3 text-5xl">🎬</div>
                        <p className="text-sm">{ui.noResults}</p>
                    </div>
                ) : (
                    <MovieGrid movies={displayMovies} onMovieClick={id => navigate(`/movie/${id}`)} />
                )}
            </div>
        </div>
    )
}

// ─── Chip ──────────────────────────────────────────────────────────────────────

function Chip({ label, value, onClear }: { label: string; value: string; onClear: () => void }) {
    return (
        <span
            style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
                color: 'var(--accent)',
            }}
        >
            <span style={{ color: 'var(--fg-subtle)', fontSize: 10, fontWeight: 400 }}>{label}:</span>
            {value}
            <button
                onClick={onClear}
                style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--accent)', opacity: 0.6, padding: 0, lineHeight: 1,
                    display: 'flex', alignItems: 'center',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '0.6')}
            >
                <X size={11} />
            </button>
        </span>
    )
}

// ─── CheckboxDropdown ──────────────────────────────────────────────────────────

function CheckboxDropdown({ label, options, selected, onChange }: {
    label: string
    options: { value: string; label: string }[]
    selected: string[]
    onChange: (next: string[]) => void
}) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const h = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('mousedown', h)
        return () => document.removeEventListener('mousedown', h)
    }, [])

    const toggle = (v: string) =>
        onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v])

    const active = selected.length > 0

    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <button
                onClick={() => setOpen(o => !o)}
                style={{
                    padding: '7px 12px', borderRadius: 10, fontSize: 12, cursor: 'pointer',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'color-mix(in srgb, var(--accent) 10%, var(--surface-2))' : 'var(--surface-2)',
                    color: active ? 'var(--accent)' : 'var(--fg-muted)',
                    fontWeight: active ? 600 : 400,
                }}
            >
                {label}{active ? ` (${selected.length})` : ''} ▾
            </button>

            {open && (
                <div
                    style={{
                        position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 50,
                        minWidth: 200, maxHeight: 280, overflowY: 'auto',
                        background: 'var(--surface)', border: '1px solid var(--border-strong)',
                        borderRadius: 12, padding: 6,
                        boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
                    }}
                >
                    {options.map(o => (
                        <label
                            key={o.value}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '6px 8px', borderRadius: 8, fontSize: 12,
                                cursor: 'pointer', color: 'var(--fg)',
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={selected.includes(o.value)}
                                onChange={() => toggle(o.value)}
                                style={{ accentColor: 'var(--accent)' }}
                            />
                            {o.label}
                        </label>
                    ))}
                </div>
            )}
        </div>
    )
}

// ─── ActorPicker ───────────────────────────────────────────────────────────────

function ActorAvatar({ actor, size }: { actor: Actor; size: number }) {
    return actor.profile ? (
        <img
            src={`https://image.tmdb.org/t/p/w185${actor.profile}`}
            alt={actor.name}
            loading="lazy"
            style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
        />
    ) : (
        <div style={{
            width: size, height: size, borderRadius: '50%',
            background: 'var(--surface-3)', color: 'var(--fg-muted)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: size * 0.4, fontWeight: 600,
        }}>
            {actor.name.charAt(0)}
        </div>
    )
}

function ActorPicker({ label, searchPlaceholder, popularLabel, selected, onChange }: {
    label: string
    searchPlaceholder: string
    popularLabel: string
    selected: Actor[]
    onChange: (next: Actor[]) => void
}) {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [popular, setPopular] = useState<Actor[]>([])
    const [results, setResults] = useState<Actor[]>([])
    const [loading, setLoading] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const h = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('mousedown', h)
        return () => document.removeEventListener('mousedown', h)
    }, [])

    useEffect(() => {
        if (open && popular.length === 0) fetchPopularActors().then(setPopular)
    }, [open, popular.length])

    useEffect(() => {
        const q = query.trim()
        if (!q) { setResults([]); setLoading(false); return }
        let cancelled = false
        setLoading(true)
        const handle = setTimeout(async () => {
            const list = await searchActors(q)
            if (!cancelled) { setResults(list); setLoading(false) }
        }, 350)
        return () => { cancelled = true; clearTimeout(handle) }
    }, [query])

    const isSelected = (id: number) => selected.some(a => a.id === id)
    const toggle = (a: Actor) =>
        onChange(isSelected(a.id) ? selected.filter(x => x.id !== a.id) : [...selected, a])

    const list = query.trim() ? results : popular
    const active = selected.length > 0

    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <button
                onClick={() => setOpen(o => !o)}
                style={{
                    padding: '7px 12px', borderRadius: 10, fontSize: 12, cursor: 'pointer',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    background: active ? 'color-mix(in srgb, var(--accent) 10%, var(--surface-2))' : 'var(--surface-2)',
                    color: active ? 'var(--accent)' : 'var(--fg-muted)',
                    fontWeight: active ? 600 : 400,
                }}
            >
                {label}{active ? ` (${selected.length})` : ''} ▾
            </button>

            {open && (
                <div
                    style={{
                        position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 50,
                        width: 340, maxWidth: '90vw', maxHeight: 420, overflowY: 'auto',
                        background: 'var(--surface)', border: '1px solid var(--border-strong)',
                        borderRadius: 14, padding: 10,
                        boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
                    }}
                >
                    <div style={{ position: 'relative', marginBottom: 10 }}>
                        <Search size={13} style={{
                            position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                            color: 'var(--fg-subtle)', pointerEvents: 'none',
                        }} />
                        <input
                            autoFocus
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder={searchPlaceholder}
                            style={{
                                width: '100%', boxSizing: 'border-box', padding: '8px 30px 8px 30px',
                                borderRadius: 10, border: '1px solid var(--border)',
                                background: 'var(--surface-2)', color: 'var(--fg)',
                                fontSize: 12, outline: 'none',
                            }}
                        />
                        {query && (
                            <button
                                onClick={() => setQuery('')}
                                style={{
                                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'var(--fg-subtle)', padding: 2,
                                }}
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    {selected.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                            {selected.map(a => (
                                <button
                                    key={a.id}
                                    onClick={() => toggle(a)}
                                    title={a.name}
                                    style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 6,
                                        padding: '3px 8px 3px 3px', borderRadius: 20, cursor: 'pointer',
                                        border: '1px solid var(--accent)',
                                        background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                                        color: 'var(--accent)', fontSize: 11, fontWeight: 600,
                                    }}
                                >
                                    <ActorAvatar actor={a} size={20} />
                                    {a.name}
                                    <X size={10} />
                                </button>
                            ))}
                        </div>
                    )}

                    {!query.trim() && (
                        <p style={{
                            fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em',
                            color: 'var(--fg-subtle)', margin: '0 0 8px',
                        }}>
                            {popularLabel}
                        </p>
                    )}

                    {loading ? (
                        <p style={{ fontSize: 12, color: 'var(--fg-muted)', textAlign: 'center', padding: '16px 0' }}>…</p>
                    ) : list.length === 0 ? (
                        <p style={{ fontSize: 12, color: 'var(--fg-muted)', textAlign: 'center', padding: '16px 0' }}>
                            {query.trim() ? '—' : '…'}
                        </p>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
                            gap: 10,
                        }}>
                            {list.map(a => {
                                const sel = isSelected(a.id)
                                return (
                                    <button
                                        key={a.id}
                                        onClick={() => toggle(a)}
                                        style={{
                                            background: 'none', border: 'none', cursor: 'pointer',
                                            padding: 0, display: 'flex', flexDirection: 'column',
                                            alignItems: 'center', gap: 5,
                                        }}
                                    >
                                        <div style={{ position: 'relative', borderRadius: '50%' }}>
                                            <div style={{
                                                borderRadius: '50%', padding: 2,
                                                border: `2px solid ${sel ? 'var(--accent)' : 'transparent'}`,
                                                opacity: sel ? 1 : 0.85,
                                                transition: 'all 0.15s',
                                            }}>
                                                <ActorAvatar actor={a} size={56} />
                                            </div>
                                            {sel && (
                                                <div style={{
                                                    position: 'absolute', right: 0, bottom: 2,
                                                    width: 18, height: 18, borderRadius: '50%',
                                                    background: 'var(--accent)', color: 'var(--accent-fg)',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: 11, fontWeight: 700,
                                                    border: '2px solid var(--surface)',
                                                }}>
                                                    ✓
                                                </div>
                                            )}
                                        </div>
                                        <span style={{
                                            fontSize: 10, lineHeight: 1.2, textAlign: 'center',
                                            color: sel ? 'var(--accent)' : 'var(--fg-muted)',
                                            fontWeight: sel ? 600 : 400,
                                            display: '-webkit-box', WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                        }}>
                                            {a.name}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}