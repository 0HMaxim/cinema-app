import { useState, useEffect, type ReactNode } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Breadcrumbs from '../components/Breadcrumbs'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import {
    MapPin, Star, Clock, Globe, Film, ChevronRight, User, Calendar, Flag, Play, Ticket,
} from 'lucide-react'

const TMDB_TOKEN = import.meta.env.VITE_TMDB_TOKEN
const LANG_TMDB: Record<string, string> = { uk: 'uk-UA', en: 'en-US', ru: 'ru-RU' }
const LOCALE: Record<string, string> = { uk: 'uk-UA', en: 'en-US', ru: 'ru-RU' }

const FORMAT_COLORS: Record<string, string> = {
    IMAX: '#8b5cf6', ATMOS: '#3b82f6', LUX: '#0ea5e9',
    VIP: '#f59e0b', CHILL: '#10b981', SDH: '#6b7280',
    ScreenX: '#ec4899', Dolby: '#3b82f6',
}
function fmtColor(fmt: string): string {
    const entry = Object.entries(FORMAT_COLORS).find(([k]) => fmt.toUpperCase().includes(k.toUpperCase()))
    return entry?.[1] ?? '#6b7280'
}

const LABELS: Record<string, Record<string, string>> = {
    uk: {
        home: 'Головна', movies: 'Фільми',
        ageLimit: 'Вікові обмеження', year: 'Рік', original: 'Оригінальна назва',
        director: 'Режисер', userRating: 'Рейтинг глядачів', language: 'Мова',
        genre: 'Жанр', duration: 'Тривалість', production: 'Виробництво',
        cast: 'У головних ролях', watchTrailer: 'Трейлер', showtimes: 'Сеанси',
        similar: 'Дивіться також', sameGenre: 'Фільми у жанрі', comingSoon: 'Скоро в прокаті',
        schedule: 'Розклад сеансів', notFound: 'Фільм не знайдено',
        allInGenre: 'Усі фільми жанру', city: 'Місто', date: 'Дата',
        noSessions: 'Немає сеансів на цю дату', tryOther: 'Спробуйте іншу дату або місто',
        today: 'Сьог', about: 'Про фільм', details: 'Деталі',
    },
    en: {
        home: 'Home', movies: 'Movies',
        ageLimit: 'Age rating', year: 'Year', original: 'Original title',
        director: 'Director', userRating: 'User rating', language: 'Language',
        genre: 'Genre', duration: 'Runtime', production: 'Production',
        cast: 'Starring', watchTrailer: 'Trailer', showtimes: 'Showtimes',
        similar: 'You may also like', sameGenre: 'More in genre', comingSoon: 'Coming soon',
        schedule: 'Showtimes', notFound: 'Movie not found',
        allInGenre: 'All in genre', city: 'City', date: 'Date',
        noSessions: 'No sessions on this date', tryOther: 'Try another date or city',
        today: 'Today', about: 'Synopsis', details: 'Details',
    },
    ru: {
        home: 'Главная', movies: 'Фильмы',
        ageLimit: 'Возрастные ограничения', year: 'Год', original: 'Оригинальное название',
        director: 'Режиссёр', userRating: 'Рейтинг зрителей', language: 'Язык',
        genre: 'Жанр', duration: 'Длительность', production: 'Производство',
        cast: 'В главных ролях', watchTrailer: 'Трейлер', showtimes: 'Сеансы',
        similar: 'Смотрите также', sameGenre: 'Фильмы в жанре', comingSoon: 'Скоро в прокате',
        schedule: 'Расписание сеансов', notFound: 'Фильм не найден',
        allInGenre: 'Все фильмы жанра', city: 'Город', date: 'Дата',
        noSessions: 'Нет сеансов на эту дату', tryOther: 'Попробуйте другую дату или город',
        today: 'Сег', about: 'О фильме', details: 'Детали',
    },
}

interface MovieDetail {
    id: number; title: string; original_title: string; overview: string; tagline?: string
    poster_path: string | null; backdrop_path: string | null
    vote_average: number; release_date: string; runtime: number; adult?: boolean
    genres: { id: number; name: string }[]
    production_countries: { iso_3166_1: string; name: string }[]
    spoken_languages: { iso_639_1: string; name: string; english_name: string }[]
}
interface CrewMember { id: number; name: string; job: string }
interface CastMember { id: number; name: string; character?: string; profile_path: string | null }
interface SimilarMovie { id: number; title: string; poster_path: string | null; release_date?: string; vote_average?: number }
interface ScheduleSession { time: string; format: string; sessionId: string }
interface ScheduleCinema { id: string; name: string; city: string; cityKey: string; sessions: ScheduleSession[] }

// ─── Small pieces ─────────────────────────────────────────────────────────────

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section>
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold tracking-tight text-[var(--fg)] sm:text-lg">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}

function MovieRail({ movies }: { movies: SimilarMovie[] }) {
    return (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {movies.map(m => (
                <Link
                    key={m.id}
                    to={`/movie/${m.id}`}
                    className="group w-32 shrink-0 snap-start sm:w-36 lg:w-40"
                >
                    <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)] shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-black/30">
                        {m.poster_path ? (
                            <img
                                src={`https://image.tmdb.org/t/p/w342${m.poster_path}`}
                                alt={m.title}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--fg-subtle)]">
                                <Film size={28} />
                            </div>
                        )}
                        {!!m.vote_average && m.vote_average > 0 && (
                            <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                                <span className="text-[var(--accent)]">★</span>
                                {m.vote_average.toFixed(1)}
                            </span>
                        )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-medium leading-snug text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent)] sm:text-[13px]">
                        {m.title}
                    </p>
                    {m.release_date && (
                        <p className="mt-0.5 text-[11px] text-[var(--fg-subtle)]">{m.release_date.slice(0, 4)}</p>
                    )}
                </Link>
            ))}
        </div>
    )
}

function PageSkeleton() {
    return (
        <div className="min-h-screen animate-pulse px-4 py-6 sm:px-6">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="h-[28rem] rounded-3xl bg-[var(--surface-2)] md:h-[24rem]" />
                <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
                    <div className="space-y-4">
                        <div className="h-40 rounded-2xl bg-[var(--surface-2)]" />
                        <div className="h-56 rounded-2xl bg-[var(--surface-2)]" />
                    </div>
                    <div className="h-96 rounded-2xl bg-[var(--surface-2)]" />
                </div>
            </div>
        </div>
    )
}

function DetailRow({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4">
            <dt className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--detail-label-color,var(--fg-subtle))] sm:w-44 sm:pt-1">
                {icon && <span className="text-[var(--detail-icon-color,var(--fg-subtle))]">{icon}</span>}
                {label}
            </dt>
            <dd className="flex min-w-0 flex-wrap gap-1.5 text-sm text-[var(--detail-value-color,var(--fg))]">
                {children}
            </dd>
        </div>
    )
}

function LinkChip({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--detail-value-color,var(--fg))] transition-all hover:scale-[1.03] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] active:scale-95"
        >
            {children}
        </button>
    )
}

function RatingRing({ percent }: { percent: number }) {
    const r = 20
    const c = 2 * Math.PI * r
    const color = percent >= 70 ? '#22c55e' : percent >= 50 ? '#facc15' : '#ef4444'
    return (
        <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
                <circle cx="24" cy="24" r={r} fill="rgba(0,0,0,0.55)" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
                <circle
                    cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)}
                />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[13px] font-bold text-white">
                {percent}<span className="text-[8px]">%</span>
            </span>
        </div>
    )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function MoviePage() {
    const { lang, tCity, dataVersion } = useApp()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const t = LABELS[lang]
    const locale = LOCALE[lang] ?? 'en-US'

    const [movie, setMovie]           = useState<MovieDetail | null>(null)
    const [director, setDirector]     = useState<CrewMember | null>(null)
    const [cast, setCast]             = useState<CastMember[]>([])
    const [trailerKey, setTrailerKey] = useState<string | null>(null)
    const [similar, setSimilar]       = useState<SimilarMovie[]>([])
    const [sameGenre, setSameGenre]   = useState<SimilarMovie[]>([])
    const [comingSoon, setComingSoon] = useState<SimilarMovie[]>([])
    const [loading, setLoading]       = useState(true)

    const [allCinemasRaw, setAllCinemasRaw]   = useState<any[]>([])
    const [cinemaSchedule, setCinemaSchedule] = useState<ScheduleCinema[]>([])
    const [userCity, setUserCity]             = useState<string | null>(null)
    const [scheduleDate, setScheduleDate]     = useState(new Date().toISOString().slice(0, 10))

    // Переход на каталог с готовым фильтром
    const goFilter = (params: Record<string, string>) =>
        navigate(`/movies?${new URLSearchParams({ tab: 'all', ...params })}`)

    useEffect(() => {
        if (!id) return
        setLoading(true)
        window.scrollTo({ top: 0 })
        const headers  = { Authorization: `Bearer ${TMDB_TOKEN}` }
        const tmdbLang = LANG_TMDB[lang]
        const get = (path: string) =>
            fetch(`https://api.themoviedb.org/3${path}`, { headers }).then(r => r.json())

        Promise.all([
            get(`/movie/${id}?language=${tmdbLang}`),
            get(`/movie/${id}/credits?language=${tmdbLang}`),
            get(`/movie/${id}/similar?language=${tmdbLang}`),
            get(`/movie/upcoming?language=${tmdbLang}&page=1`),
            get(`/movie/${id}/videos?language=en-US`),
        ]).then(async ([details, credits, similarData, upcomingData, videos]) => {
            setMovie(details)
            setDirector(credits.crew?.find((c: CrewMember) => c.job === 'Director') ?? null)
            setCast(credits.cast?.slice(0, 14) ?? [])
            setSimilar(similarData.results?.slice(0, 20) ?? [])
            setComingSoon(upcomingData.results?.slice(0, 20) ?? [])

            const trailer = (videos.results ?? []).find(
                (v: any) => v.site === 'YouTube' && v.type === 'Trailer'
            ) ?? (videos.results ?? []).find((v: any) => v.site === 'YouTube')
            setTrailerKey(trailer?.key ?? null)

            const firstGenreId = details.genres?.[0]?.id
            if (firstGenreId) {
                const genreRes = await get(
                    `/discover/movie?language=${tmdbLang}&with_genres=${firstGenreId}&sort_by=popularity.desc&page=1`
                )
                setSameGenre(
                    (genreRes.results ?? []).filter((m: SimilarMovie) => m.id !== Number(id)).slice(0, 20)
                )
            } else {
                setSameGenre([])
            }
        }).catch(() => setMovie(null)).finally(() => setLoading(false))
    }, [id, lang])

    // Кинотеатры из Firestore (обновляются после сида через dataVersion)
    useEffect(() => {
        if (!id) return
        const movieIdNum = Number(id)
        getDocs(collection(db, 'cinemas')).then(snapshot => {
            const cinemas = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
            setAllCinemasRaw(cinemas)
            setUserCity(prev => {
                if (prev && (cinemas as any[]).some(c => (c.cityKey ?? c.city) === prev)) return prev
                for (const c of cinemas as any[]) {
                    if ((c.sessions ?? []).some((s: any) => s.movieId === movieIdNum)) {
                        return c.cityKey ?? c.city
                    }
                }
                return null
            })
        })
    }, [id, dataVersion])

    useEffect(() => {
        if (!allCinemasRaw.length || !id) { setCinemaSchedule([]); return }
        const movieIdNum = Number(id)
        const filtered = userCity
            ? allCinemasRaw.filter((c: any) => (c.cityKey ?? c.city) === userCity)
            : allCinemasRaw

        const schedule: ScheduleCinema[] = (filtered as any[])
            .map((c: any) => ({
                id: c.id,
                name: c.name,
                city: tCity(c.cityKey ?? c.city),
                cityKey: c.cityKey ?? c.city,
                sessions: (c.sessions ?? [])
                    .filter((s: any) => s.movieId === movieIdNum && s.date === scheduleDate)
                    .sort((a: any, b: any) => a.time.localeCompare(b.time))
                    .map((s: any) => ({ time: s.time, format: s.format, sessionId: s.id })),
            }))
            .filter(c => c.sessions.length > 0)

        setCinemaSchedule(schedule)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allCinemasRaw, userCity, scheduleDate, id])

    if (loading) return <PageSkeleton />
    if (!movie) return (
        <div className="flex min-h-screen items-center justify-center text-[var(--fg)]">
            <p>{t.notFound}</p>
        </div>
    )

    const ageLimit       = movie.adult ? '18+' : '12+'
    const year           = movie.release_date?.slice(0, 4) ?? ''
    const duration       = movie.runtime
        ? `${Math.floor(movie.runtime / 60)}:${(movie.runtime % 60).toString().padStart(2, '0')}`
        : ''
    const firstGenre     = movie.genres?.[0]
    const country        = movie.production_countries?.[0]
    const spoken         = movie.spoken_languages?.[0]
    const userRating     = movie.vote_average ? Math.round(movie.vote_average * 10) : 0
    const poster         = movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null
    const backdrop       = movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : null

    const allCityKeys = Array.from(
        new Set((allCinemasRaw as any[]).map((c: any) => c.cityKey ?? c.city).filter(Boolean))
    ).sort() as string[]

    const dateTabs = Array.from({ length: 7 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() + i)
        return {
            key: d.toISOString().slice(0, 10),
            day: d.getDate(),
            dayName: d.toLocaleDateString(locale, { weekday: 'short' }),
            isToday: i === 0,
        }
    })

    const scrollToSchedule = () =>
        document.getElementById('schedule')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

    return (
        <div className="min-h-screen text-[var(--fg)]">
            <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">

                <Breadcrumbs items={[
                    { label: t.home,   to: '/' },
                    { label: t.movies, to: '/movies' },
                    { label: movie.title },
                ]} />

                {/* ── Hero ── */}
                <section className="relative isolate mt-4 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-2)] shadow-2xl shadow-black/20">
                    {backdrop && (
                        <img
                            src={backdrop}
                            alt=""
                            className="absolute inset-0 -z-20 h-full w-full object-cover"
                        />
                    )}
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-black/40 md:bg-gradient-to-r md:from-black md:via-black/80 md:to-black/30" />

                    <div className="flex flex-col items-center gap-6 p-5 sm:p-8 md:flex-row md:items-end md:gap-8 lg:gap-10 lg:p-10">
                        {/* Постер */}
                        <div className="relative w-44 shrink-0 sm:w-52 md:w-56 lg:w-64">
                            <div className="aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--surface-2)] shadow-2xl ring-1 ring-white/15">
                                {poster ? (
                                    <img src={poster} alt={movie.title} className="h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[var(--fg-subtle)]">
                                        <Film size={40} />
                                    </div>
                                )}
                            </div>
                            <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white shadow-lg">
                                {ageLimit}
                            </span>
                        </div>

                        {/* Инфо */}
                        <div className="min-w-0 flex-1 text-center text-white md:text-left">
                            <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs font-medium md:justify-start">
                                {year && (
                                    <button
                                        type="button"
                                        onClick={() => goFilter({ year })}
                                        className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm transition hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                                    >
                                        {year}
                                    </button>
                                )}
                                {duration && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                                        <Clock size={12} /> {duration}
                                    </span>
                                )}
                                {country && (
                                    <button
                                        type="button"
                                        onClick={() => goFilter({ country: country.iso_3166_1, countryName: country.name })}
                                        className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm transition hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                                    >
                                        {country.name}
                                    </button>
                                )}
                            </div>

                            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                                {movie.title}
                            </h1>
                            {movie.original_title && movie.original_title !== movie.title && (
                                <p className="mt-1 text-sm text-white/60">{movie.original_title}</p>
                            )}
                            {movie.tagline && (
                                <p className="mt-3 text-sm italic text-white/70">“{movie.tagline}”</p>
                            )}

                            {/* Жанры */}
                            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
                                {movie.genres.map(g => (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => goFilter({ genre: String(g.id) })}
                                        className="rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-white transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                                    >
                                        {g.name}
                                    </button>
                                ))}
                            </div>

                            {/* Рейтинг + кнопки */}
                            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:justify-start">
                                {userRating > 0 && (
                                    <div className="flex items-center gap-3">
                                        <RatingRing percent={userRating} />
                                        <span className="max-w-[5.5rem] text-left text-[11px] leading-tight text-white/70">
                                            {t.userRating}
                                        </span>
                                    </div>
                                )}
                                <div className="flex flex-wrap justify-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={scrollToSchedule}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)] shadow-lg transition hover:opacity-90 active:scale-95"
                                    >
                                        <Ticket size={16} /> {t.showtimes}
                                    </button>
                                    {trailerKey && (
                                        <a
                                            href={`https://www.youtube.com/watch?v=${trailerKey}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
                                        >
                                            <Play size={16} className="fill-white" /> {t.watchTrailer}
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Контент + расписание ── */}
                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">

                    <div className="min-w-0 space-y-6">
                        {/* Описание */}
                        {movie.overview && (
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                                <h2 className="mb-2 text-base font-bold tracking-tight sm:text-lg">{t.about}</h2>
                                <p className="text-sm leading-relaxed text-[var(--fg-muted)] sm:text-[15px]">
                                    {movie.overview}
                                </p>
                            </div>
                        )}

                        {/* Детали */}
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2 sm:px-6">
                            <h2 className="pt-3 text-base font-bold tracking-tight sm:text-lg">{t.details}</h2>
                            <dl className="divide-y divide-[var(--border)]">
                                <DetailRow label={t.ageLimit}>
                                    <span>{ageLimit}</span>
                                </DetailRow>

                                {year && (
                                    <DetailRow label={t.year} icon={<Calendar size={12} />}>
                                        <LinkChip onClick={() => goFilter({ year })}>{year}</LinkChip>
                                    </DetailRow>
                                )}

                                {movie.original_title && (
                                    <DetailRow label={t.original}>
                                        <span>{movie.original_title}</span>
                                    </DetailRow>
                                )}

                                {director && (
                                    <DetailRow label={t.director} icon={<User size={12} />}>
                                        <LinkChip
                                            onClick={() => goFilter({ director: String(director.id), directorName: director.name })}
                                        >
                                            {director.name}
                                        </LinkChip>
                                    </DetailRow>
                                )}

                                {movie.genres.length > 0 && (
                                    <DetailRow label={t.genre} icon={<Film size={12} />}>
                                        {movie.genres.map(g => (
                                            <LinkChip key={g.id} onClick={() => goFilter({ genre: String(g.id) })}>
                                                {g.name}
                                            </LinkChip>
                                        ))}
                                    </DetailRow>
                                )}

                                {duration && (
                                    <DetailRow label={t.duration} icon={<Clock size={12} />}>
                                        <span>{duration}</span>
                                    </DetailRow>
                                )}

                                {country && (
                                    <DetailRow label={t.production} icon={<Flag size={12} />}>
                                        <LinkChip
                                            onClick={() => goFilter({ country: country.iso_3166_1, countryName: country.name })}
                                        >
                                            {country.name}
                                        </LinkChip>
                                    </DetailRow>
                                )}

                                {spoken && (
                                    <DetailRow label={t.language} icon={<Globe size={12} />}>
                                        <LinkChip onClick={() => goFilter({ language: spoken.iso_639_1 })}>
                                            {spoken.name || spoken.english_name}
                                        </LinkChip>
                                    </DetailRow>
                                )}
                            </dl>
                        </div>

                        {/* Актёры */}
                        {cast.length > 0 && (
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                                <h2 className="mb-4 text-base font-bold tracking-tight sm:text-lg">{t.cast}</h2>
                                <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {cast.map(c => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => goFilter({
                                                cast: String(c.id),
                                                castName: c.name,
                                                ...(c.profile_path ? { castPhoto: c.profile_path } : {}),
                                            })}
                                            className="group flex w-20 shrink-0 snap-start flex-col items-center gap-2 text-center sm:w-24"
                                        >
                                            <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-transparent bg-[var(--surface-2)] ring-1 ring-[var(--border)] transition-all group-hover:border-[var(--accent)] group-hover:ring-0 sm:h-20 sm:w-20">
                                                {c.profile_path ? (
                                                    <img
                                                        src={`https://image.tmdb.org/t/p/w185${c.profile_path}`}
                                                        alt={c.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[var(--fg-muted)]">
                                                        {c.name.charAt(0)}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="line-clamp-2 text-[11px] font-semibold leading-tight text-[var(--fg)] transition-colors group-hover:text-[var(--accent)] sm:text-xs">
                                                    {c.name}
                                                </p>
                                                {c.character && (
                                                    <p className="mt-0.5 line-clamp-1 text-[10px] text-[var(--fg-subtle)]">
                                                        {c.character}
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Расписание: на телефоне над описанием, на lg справа */}
                    <aside id="schedule" className="order-first scroll-mt-24 lg:order-none lg:sticky lg:top-24">
                        <ScheduleBlock
                            t={t} locale={locale}
                            allCityKeys={allCityKeys} tCity={tCity}
                            userCity={userCity} setUserCity={setUserCity}
                            dateTabs={dateTabs} scheduleDate={scheduleDate} setScheduleDate={setScheduleDate}
                            cinemaSchedule={cinemaSchedule} navigate={navigate}
                        />
                    </aside>
                </div>

                {/* ── Рекомендации ── */}
                <div className="mt-10 space-y-10 pb-10">
                    {similar.length > 0 && (
                        <Section title={t.similar}>
                            <MovieRail movies={similar} />
                        </Section>
                    )}

                    {sameGenre.length > 0 && firstGenre && (
                        <Section
                            title={`${t.sameGenre}: ${firstGenre.name}`}
                            action={
                                <button
                                    type="button"
                                    onClick={() => goFilter({ genre: String(firstGenre.id) })}
                                    className="text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                                >
                                    {t.allInGenre} →
                                </button>
                            }
                        >
                            <MovieRail movies={sameGenre} />
                        </Section>
                    )}

                    {comingSoon.length > 0 && (
                        <Section
                            title={t.comingSoon}
                            action={
                                <button
                                    type="button"
                                    onClick={() => navigate('/movies?tab=soon')}
                                    className="text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                                >
                                    →
                                </button>
                            }
                        >
                            <MovieRail movies={comingSoon} />
                        </Section>
                    )}
                </div>
            </div>
        </div>
    )
}

// ─── ScheduleBlock ────────────────────────────────────────────────────────────

function ScheduleBlock({
                           t, locale, allCityKeys, tCity, userCity, setUserCity,
                           dateTabs, scheduleDate, setScheduleDate, cinemaSchedule, navigate,
                       }: {
    t: Record<string, string>
    locale: string
    allCityKeys: string[]
    tCity: (key: string) => string
    userCity: string | null
    setUserCity: (c: string) => void
    dateTabs: { key: string; day: number; dayName: string; isToday: boolean }[]
    scheduleDate: string
    setScheduleDate: (d: string) => void
    cinemaSchedule: ScheduleCinema[]
    navigate: (path: string) => void
}) {
    return (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-lg shadow-black/10 sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
                <Ticket size={16} className="text-[var(--accent)]" />
                {t.schedule}
            </h2>

            {allCityKeys.length > 1 && (
                <div>
                    <p className="mb-1.5 text-[10px] uppercase tracking-widest text-[var(--fg-subtle)]">{t.city}</p>
                    <select
                        value={userCity ?? ''}
                        onChange={e => setUserCity(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                    >
                        {allCityKeys.map(cityKey => (
                            <option key={cityKey} value={cityKey}>{tCity(cityKey)}</option>
                        ))}
                    </select>
                </div>
            )}

            <div>
                <p className="mb-2 text-[10px] uppercase tracking-widest text-[var(--fg-subtle)]">{t.date}</p>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {dateTabs.map(tab => {
                        const active = scheduleDate === tab.key
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setScheduleDate(tab.key)}
                                className={`flex min-w-[2.9rem] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 transition-all duration-200 ${
                                    active
                                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-md'
                                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg-muted)] hover:border-[var(--accent)]'
                                }`}
                            >
                                <span className="text-[9px] font-medium uppercase opacity-75">
                                    {tab.isToday ? t.today : tab.dayName}
                                </span>
                                <span className="mt-0.5 text-base font-bold leading-none">{tab.day}</span>
                            </button>
                        )
                    })}
                </div>
            </div>

            {userCity && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
                    <MapPin size={12} />
                    {tCity(userCity)} ·{' '}
                    {new Date(scheduleDate + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' })}
                </p>
            )}

            {cinemaSchedule.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <Film size={32} className="text-[var(--fg-subtle)]" />
                    <p className="text-sm text-[var(--fg-muted)]">{t.noSessions}</p>
                    <p className="text-xs text-[var(--fg-subtle)]">{t.tryOther}</p>
                </div>
            ) : (
                <div className="space-y-5">
                    {cinemaSchedule.map(cinema => (
                        <div key={cinema.id}>
                            <Link
                                to={`/cinema/${cinema.id}`}
                                className="group mb-2 flex items-center justify-between"
                            >
                                <span className="text-sm font-semibold text-[var(--fg)] transition-colors group-hover:text-[var(--accent)]">
                                    {cinema.name}
                                </span>
                                <ChevronRight size={15} className="text-[var(--fg-subtle)] transition-transform group-hover:translate-x-0.5" />
                            </Link>
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
                                {cinema.sessions.map((s, i) => {
                                    const color = fmtColor(s.format)
                                    return (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => navigate(`/cart/${cinema.id}_${s.sessionId}/seatplan`)}
                                            className="flex flex-col items-center rounded-xl border px-1 py-2.5 transition-all hover:scale-[1.04] active:scale-95"
                                            style={{ borderColor: `${color}44`, background: `${color}14` }}
                                            onMouseEnter={e => {
                                                e.currentTarget.style.background = `${color}2b`
                                                e.currentTarget.style.borderColor = `${color}99`
                                            }}
                                            onMouseLeave={e => {
                                                e.currentTarget.style.background = `${color}14`
                                                e.currentTarget.style.borderColor = `${color}44`
                                            }}
                                        >
                                            <span className="text-sm font-bold leading-none text-[var(--fg)]">{s.time}</span>
                                            {s.format && (
                                                <span
                                                    className="mt-1 w-full truncate px-1 text-center text-[10px] font-semibold"
                                                    style={{ color }}
                                                >
                                                    {s.format}
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}