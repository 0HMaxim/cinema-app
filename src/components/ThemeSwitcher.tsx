import { useState, useRef, useEffect } from 'react'
import { RotateCcw, Sun, Moon, Palette } from 'lucide-react'
import { useApp, type Theme, THEME_PRESETS } from '../context/AppContext'
import SizeSlider from "./SizeSlider.tsx";


const GRADIENT_PRESETS: Record<Theme, Array<{ label: string; from: string; to: string }>> = {
    light: [
        { label: 'Лаванда', from: '#f0f4ff', to: '#fdf0ff' },
        { label: 'Мята',    from: '#f0fff8', to: '#f0f9ff' },
        { label: 'Персик',  from: '#fff7f0', to: '#fff0f5' },
        { label: 'Серый',   from: '#f5f5f7', to: '#ececf0' },
        { label: 'Золото',  from: '#fffbea', to: '#fff5e0' },
    ],
    dark: [
        { label: 'Космос', from: '#0d0f14', to: '#12101a' },
        { label: 'Бездна', from: '#080c14', to: '#100818' },
        { label: 'Лес',    from: '#091210', to: '#0c1510' },
        { label: 'Кино',   from: '#100808', to: '#180a14' },
        { label: 'Сталь',  from: '#0a0c10', to: '#0e1018' },
    ],
}

const UI_GRADIENT_PRESETS = [
    { label: 'Закат',  value: 'linear-gradient(135deg, #f97316, #ec4899)' },
    { label: 'Океан',  value: 'linear-gradient(135deg, #06b6d4, #3b82f6)' },
    { label: 'Лес',    value: 'linear-gradient(135deg, #10b981, #06b6d4)' },
    { label: 'Аврора', value: 'linear-gradient(135deg, #a855f7, #3b82f6)' },
    { label: 'Золото', value: 'linear-gradient(135deg, #facc15, #f97316)' },
    { label: 'Роза',   value: 'linear-gradient(135deg, #ec4899, #a855f7)' },
    { label: 'Огонь',  value: 'linear-gradient(135deg, #ef4444, #f97316)' },
    { label: 'Мята',   value: 'linear-gradient(135deg, #10b981, #a855f7)' },
]

const GRADIENT_DIRS = [
    { label: '→', value: 'to right' },
    { label: '↘', value: 'to bottom right' },
    { label: '↓', value: 'to bottom' },
    { label: '↙', value: 'to bottom left' },
    { label: '←', value: 'to left' },
    { label: '↖', value: 'to top left' },
    { label: '↑', value: 'to top' },
    { label: '↗', value: 'to top right' },
]

type GradientTarget = 'accent' | 'surface' | 'surface2' | 'bg' | 'text' | 'navbar' | 'custom'
type Tab = 'presets' | 'bg' | 'accent' | 'ui-gradient'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function luminance(hex: string): number {
    const h = hex.replace('#', '')
    const r = parseInt(h.slice(0, 2), 16)
    const g = parseInt(h.slice(2, 4), 16)
    const b = parseInt(h.slice(4, 6), 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

function firstColorFromGradient(css: string): string {
    const m = css.match(/#[0-9a-fA-F]{3,6}/)
    return m ? m[0] : '#facc15'
}

function parseGradient2(css: string): { dir: string; from: string; to: string } {
    const m = css.match(/linear-gradient\(([^,]+),\s*(#[0-9a-fA-F]+)[^,]*,\s*(#[0-9a-fA-F]+)/)
    if (m) return { dir: m[1].trim(), from: m[2], to: m[3] }
    return { dir: '135deg', from: '#facc15', to: '#f97316' }
}

function buildGradient(dir: string, from: string, to: string): string {
    return `linear-gradient(${dir}, ${from}, ${to})`
}

function normalizeGradientCss(raw: string): string {
    const matches = raw.match(/linear-gradient\([^)]+\)/g)
    if (matches && matches.length > 0) return matches[matches.length - 1]
    return raw.trim()
}

// ─── Ключевые функции применения ──────────────────────────────────────────────
function applyGradientVar(target: Exclude<GradientTarget, 'custom'>, gradient: string) {
    const root = document.documentElement

    switch (target) {
        case 'accent': {
            const fromAccent = firstColorFromGradient(gradient)
            root.style.setProperty('--accent', fromAccent)
            root.style.setProperty('--accent-fg', luminance(fromAccent) > 0.5 ? '#000' : '#fff')
            root.style.setProperty('--accent-bg-value', gradient)
            document.querySelectorAll<HTMLElement>('[data-accent-bg]').forEach(el => {
                el.style.background = gradient
            })
            break
        }
        case 'surface': {
            root.style.setProperty('--surface', firstColorFromGradient(gradient))
            document.querySelectorAll<HTMLElement>(
                '[style*="var(--surface)"], .movie-card, .cinema-card'
            ).forEach(el => {
                if (el.style.background?.includes('var(--surface)') ||
                    getComputedStyle(el).background.includes('rgb(22, 24, 31)') ||
                    getComputedStyle(el).background.includes('rgb(255, 255, 255)')) {
                    el.style.background = gradient
                }
            })
            upsertStyleTag('surface-gradient', `
                :root { --surface-override: ${gradient}; }
                [style*="background: var(--surface)"],
                [style*="background:var(--surface)"] {
                    background: ${gradient} !important;
                }
            `)
            break
        }
        case 'surface2': {
            root.style.setProperty('--surface-2', firstColorFromGradient(gradient))
            upsertStyleTag('surface2-gradient', `
                :root { --surface-2-override: ${gradient}; }
                [style*="background: var(--surface-2)"],
                [style*="background:var(--surface-2)"] {
                    background: ${gradient} !important;
                }
            `)
            break
        }
        case 'bg': {
            root.style.setProperty('--bg-gradient', gradient)
            const parsed = parseGradient2(gradient)
            root.style.setProperty('--bg-from', parsed.from)
            root.style.setProperty('--bg-to', parsed.to)
            break
        }
        case 'navbar': {
            upsertStyleTag('navbar-gradient', `
                nav, header, [class*="navbar"], [class*="Navbar"] {
                    background: ${gradient} !important;
                }
            `)
            break
        }
        case 'text': {
            upsertStyleTag('text-gradient', `
                 .text-gradient-target {
                     background: ${gradient};
                     -webkit-background-clip: text;
                     -webkit-text-fill-color: transparent;
                     background-clip: text;
                 }
             `)
            document.querySelectorAll<HTMLElement>(
                'main p, main h1, main h2, main h3, main h4, main h5, main h6, main li, main a, ' +
                'main span:not([style]), main label, ' +
                '[class*="text-"], [class*="font-"], ' +
                'p:not([style]), h1:not([style]), h2:not([style]), h3:not([style])'
            ).forEach(el => {
                if (el.closest('[data-no-text-gradient]')) return
                if (el.tagName === 'BUTTON' || el.closest('button')) return
                if (el.style.background || el.style.backgroundColor) return
                el.classList.add('text-gradient-target')
            })
        }
    }
}

function upsertStyleTag(id: string, css: string) {
    let el = document.getElementById(`theme-override-${id}`) as HTMLStyleElement | null
    if (!el) {
        el = document.createElement('style')
        el.id = `theme-override-${id}`
        document.head.appendChild(el)
    }
    el.textContent = css
}

function removeStyleTag(id: string) {
    document.getElementById(`theme-override-${id}`)?.remove()
}

const customApplied: Array<{ el: HTMLElement; prevBg: string }> = []

function applyGradientToSelector(selector: string, gradient: string): number {
    for (const { el, prevBg } of customApplied) el.style.background = prevBg
    customApplied.length = 0
    try {
        const elements = document.querySelectorAll<HTMLElement>(selector)
        elements.forEach(el => {
            customApplied.push({ el, prevBg: el.style.background })
            el.style.background = gradient
        })
        return elements.length
    } catch { return 0 }
}

function resetGradientFromSelector() {
    for (const { el, prevBg } of customApplied) el.style.background = prevBg
    customApplied.length = 0
}

// ─── Компонент ────────────────────────────────────────────────────────────────
export default function ThemeSwitcher() {
    const { theme, toggleTheme, gradients, setGradient, colors, setColor, resetColors, applyPreset, t } = useApp()


    const [open, setOpen] = useState(false)
    const [tab,  setTab]  = useState<Tab>('presets')
    const [pos,  setPos]  = useState({ top: 0, right: 0 })

    const [gradTarget,     setGradTarget]     = useState<GradientTarget>('bg')
    const [gradDir,        setGradDir]        = useState('135deg')
    const [gradFrom,       setGradFrom]       = useState('#facc15')
    const [gradTo,         setGradTo]         = useState('#f97316')
    const [gradCss,        setGradCss]        = useState('')
    const [customSelector, setCustomSelector] = useState('')
    const [selectorCount,  setSelectorCount]  = useState(0)
    const [selectorError,  setSelectorError]  = useState('')

    const ref    = useRef<HTMLDivElement>(null)
    const btnRef = useRef<HTMLButtonElement>(null)

    const [borderWidth, setBorderWidth] = useState(1)

    const applyBorderWidth = (rem: number) => {
        setBorderWidth(rem)
        document.documentElement.style.setProperty('--border-width', `${rem}rem`)
    }

    const isDark          = theme === 'dark'
    const currentGradient = gradients[theme]
    const currentColors   = colors[theme]

    // ── Локализованные массивы (внутри компонента, т.к. используют t()) ──────
    const TAB_LABELS: Record<Tab, string> = {
        presets:       t('themeTabPresets'),
        bg:            t('themeTabBg'),
        accent:        t('themeTabAccent'),
        'ui-gradient': t('themeTabGradient'),
    }

    const GRADIENT_TARGETS: { value: GradientTarget; label: string }[] = [
        { value: 'bg',       label: t('themeGradBg')      },
        { value: 'surface',  label: t('themeGradSurface')  },
        { value: 'surface2', label: t('themeGradCards')    },
        { value: 'accent',   label: t('themeGradButtons')  },
        { value: 'navbar',   label: t('themeGradNavbar')   },
        { value: 'text',     label: t('themeGradText')     },
        { value: 'custom',   label: t('themeGradCustom')   },
    ]

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    useEffect(() => {
        if (gradTarget !== 'custom' || !customSelector.trim()) {
            setSelectorCount(0); setSelectorError(''); return
        }
        try {
            const count = document.querySelectorAll(customSelector).length
            setSelectorCount(count)
            setSelectorError(count === 0 ? t('themeGradNotFound') : '')
        } catch { setSelectorCount(0); setSelectorError(t('themeGradInvalid')) }
    }, [customSelector, gradTarget, open])

    const openPicker = () => {
        if (btnRef.current) {
            const r = btnRef.current.getBoundingClientRect()
            setPos({ top: r.bottom + 8, right: window.innerWidth - r.right })
        }
        setOpen(v => !v)
    }

    const previewCss = gradCss.trim()
        ? normalizeGradientCss(gradCss)
        : buildGradient(gradDir, gradFrom, gradTo)

    const applyUiGradient = () => {
        const css = gradCss.trim() ? normalizeGradientCss(gradCss) : buildGradient(gradDir, gradFrom, gradTo)
        if (gradTarget === 'custom') {
            if (!customSelector.trim()) return
            setSelectorCount(applyGradientToSelector(customSelector, css))
        } else {
            applyGradientVar(gradTarget, css)
            // Синхронизируем цвет текста в стейт
            if (gradTarget === 'text') {
                setColor(theme, { fg: firstColorFromGradient(css) })
            }
            if (gradTarget === 'accent') {
                setColor(theme, { accent: firstColorFromGradient(css) })
            }
        }
    }

    const resetUiGradient = () => {
        const root = document.documentElement
        if (gradTarget === 'custom') { resetGradientFromSelector(); return }
        switch (gradTarget) {
            case 'accent':
                root.style.setProperty('--accent', currentColors.accent)
                break
            case 'surface':
                removeStyleTag('surface-gradient')
                root.style.setProperty('--surface', currentColors.surface)
                break
            case 'surface2':
                removeStyleTag('surface2-gradient')
                root.style.setProperty('--surface-2', currentColors.surface2)
                break
            case 'bg':
                root.style.removeProperty('--bg-gradient')
                root.style.setProperty('--bg-from', currentGradient.from)
                root.style.setProperty('--bg-to', currentGradient.to)
                break
            case 'navbar':
                removeStyleTag('navbar-gradient')
                break
            case 'text':
                removeStyleTag('text-gradient')
                document.querySelectorAll('.text-gradient-target').forEach(el =>
                    el.classList.remove('text-gradient-target')
                )
                break
        }
    }

    return (
        <div ref={ref} className="relative flex items-center gap-1" data-no-text-gradient>


            <SizeSlider initial={1} min={0.75} max={10} onChange={() => {}}>
                {({ size, ref, onMouseEnter, onMouseLeave }) => (
                    <button
                        ref={(el) => {
                            (ref as React.MutableRefObject<HTMLButtonElement | null>).current = el
                        }}
                        onClick={toggleTheme}
                        onMouseEnter={onMouseEnter}
                        onMouseLeave={onMouseLeave}
                        className="ripple rounded-[3rem] flex items-center justify-center
               hover:scale-105 active:scale-95 transition-all duration-500"
                        style={{
                            width: `${size * 1.8}rem`,
                            height: `${size * 1.8}rem`,
                            border: '1px solid var(--border-strong)',
                            background: 'var(--surface-2)',
                            color: isDark ? 'var(--accent)' : 'var(--fg-muted)',
                        }}
                        title={isDark ? t('themeLight') : t('themeDark')}
                    >
                        <div
                            className="transition-transform duration-300 ease-out pointer-events-none"
                            style={{ transform: isDark ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                        >
                            {isDark
                                ? <Sun size={`${size}rem`} strokeWidth={2} />
                                : <Moon size={`${size}rem`} strokeWidth={2} />
                            }
                        </div>
                    </button>
                )}
            </SizeSlider>


            <SizeSlider initial={1} min={0.75} max={10} onChange={() => {}}>
                {({ size, ref, onMouseEnter, onMouseLeave }) => (
                    <button
                        ref={(el) => {
                            (ref as React.MutableRefObject<HTMLButtonElement | null>).current = el
                            btnRef.current = el
                        }}
                        onClick={openPicker}
                        onMouseEnter={onMouseEnter}
                        onMouseLeave={onMouseLeave}
                        className="ripple rounded-[3rem] flex items-center justify-center
               hover:scale-105 active:scale-95 transition-all duration-200"
                        style={{
                            width: `${size* 1.8}rem`,
                            height: `${size* 1.8}rem`,
                            background: `linear-gradient(135deg, ${currentGradient.from}, ${currentGradient.to})`,
                            borderColor: open ? 'var(--accent)' : 'var(--border-strong)',
                            boxShadow: open ? '0 0 0 2px var(--accent)' : 'none',
                        }}
                    >
                        <Moon size={`${size}rem`} strokeWidth={2} />
                    </button>
                )}
            </SizeSlider>

            {open && (
                <div
                    className="fixed z-[999] rounded-2xl border overflow-hidden"
                    style={{
                        top: pos.top, right: pos.right, width: 300,
                        background: 'var(--surface)',
                        borderColor: 'var(--border-strong)',
                        boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
                    }}
                >
                    {/* Шапка */}
                    <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex items-center gap-2">
                            <Palette size={13} style={{ color: 'var(--accent)' }} />
                            <span className="text-xs font-semibold" style={{ color: 'var(--fg)' }}>
                                {isDark ? `🌙 ${t('themeDark')}` : `☀️ ${t('themeLight')}`}
                            </span>
                        </div>
                        <button
                            onClick={() => {
                                resetColors(theme)
                                ;['surface-gradient','surface2-gradient','navbar-gradient','text-gradient'].forEach(removeStyleTag)
                                document.querySelectorAll('.text-gradient-target').forEach(el =>  // ← добавь
                                    el.classList.remove('text-gradient-target')
                                )
                                document.documentElement.style.removeProperty('--bg-gradient')
                            }}
                            className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg hover:opacity-80"
                            style={{ color: 'var(--fg-muted)', background: 'var(--surface-2)' }}
                        >
                            <RotateCcw size={10} /> {t('themeReset')}
                        </button>
                    </div>

                    {/* Табы */}
                    <div className="flex border-b" style={{ borderColor: 'var(--border)' }}>
                        {(['presets', 'bg', 'accent', 'ui-gradient'] as Tab[]).map(tabKey => (
                            <button
                                key={tabKey}
                                onClick={() => setTab(tabKey)}
                                className="flex-1 py-2 text-[10px] font-semibold uppercase tracking-wider transition-colors"
                                style={{
                                    color: tab === tabKey ? 'var(--accent)' : 'var(--fg-muted)',
                                    borderBottom: tab === tabKey ? '2px solid var(--accent)' : '2px solid transparent',
                                    background: 'transparent',
                                }}
                            >
                                {TAB_LABELS[tabKey]}
                            </button>
                        ))}
                    </div>

                    <div className="p-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">

                        {/* ── Таб: Пресеты тем ── */}
                        {tab === 'presets' && (
                            <>
                                {(['light', 'dark'] as Theme[]).map(themeGroup => (
                                    <div key={themeGroup}>
                                        <p className="text-[10px] uppercase tracking-widest mb-3"
                                           style={{ color: 'var(--fg-subtle)' }}>
                                            {themeGroup === 'light' ? `☀️ ${t('themeLight')}` : `🌙 ${t('themeDark')}`}
                                        </p>
                                        <div className="flex flex-col gap-2">
                                            {THEME_PRESETS.filter(p => p.theme === themeGroup).map(preset => {
                                                const isActive =
                                                    theme === preset.theme &&
                                                    gradients[theme].from === preset.gradient.from &&
                                                    colors[theme].accent === preset.colors.accent
                                                return (
                                                    <button
                                                        key={preset.id}
                                                        onClick={() => applyPreset(preset)}
                                                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all hover:scale-[1.01] active:scale-[0.99]"
                                                        style={{
                                                            borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                                                            background: isActive
                                                                ? 'color-mix(in srgb, var(--accent) 8%, transparent)'
                                                                : 'var(--surface-2)',
                                                        }}
                                                    >
                                                        <div className="w-10 h-10 rounded-lg shrink-0 border"
                                                             style={{
                                                                 background: `linear-gradient(135deg, ${preset.gradient.from}, ${preset.gradient.to})`,
                                                                 borderColor: 'var(--border-strong)',
                                                                 boxShadow: `inset 0 0 0 2px ${preset.colors.accent}55`,
                                                             }} />
                                                        <div className="flex flex-col items-start gap-1 flex-1 min-w-0">
                                                            <span className="text-xs font-semibold" style={{ color: 'var(--fg)' }}>
                                                                {preset.label}
                                                            </span>
                                                            <div className="flex items-center gap-1">
                                                                <div className="w-3 h-3 rounded-full" style={{ background: preset.colors.accent }} />
                                                                <span className="text-[9px] font-mono" style={{ color: 'var(--fg-subtle)' }}>
                                                                    {preset.colors.accent}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        {isActive && (
                                                            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                                                                 style={{ background: 'var(--accent)' }}>
                                                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                                                    <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.5"
                                                                          strokeLinecap="round" style={{ color: 'var(--accent-fg)' }} />
                                                                </svg>
                                                            </div>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}

                        {/* ── Таб: Фон ── */}
                        {tab === 'bg' && (
                            <>
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeBgPresets')}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {GRADIENT_PRESETS[theme].map(p => {
                                            const active = p.from === currentGradient.from && p.to === currentGradient.to
                                            return (
                                                <button
                                                    key={p.label}
                                                    onClick={() => setGradient(theme, { from: p.from, to: p.to })}
                                                    title={p.label}
                                                    className="w-8 h-8 rounded-lg transition-all hover:scale-110 relative group"
                                                    style={{
                                                        background: `linear-gradient(135deg, ${p.from}, ${p.to})`,
                                                        border: active ? '2px solid var(--accent)' : '2px solid var(--border-strong)',
                                                    }}
                                                >
                                                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap"
                                                          style={{ color: 'var(--fg-subtle)' }}>{p.label}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2.5 pt-2">
                                    <ColorRow label={t('themeBgFrom')} value={currentGradient.from}
                                              onChange={v => setGradient(theme, { ...currentGradient, from: v })} />
                                    <ColorRow label={t('themeBgTo')}   value={currentGradient.to}
                                              onChange={v => setGradient(theme, { ...currentGradient, to: v })} />
                                </div>
                            </>
                        )}

                        {/* ── Таб: Цвета ── */}
                        {tab === 'accent' && (
                            <div className="flex flex-col gap-4">

                                {/* Акцент */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeAccentTitle')}
                                    </p>
                                    <ColorRow label={t('themeTabAccent')} value={currentColors.accent}
                                              onChange={v => setColor(theme, { accent: v })} />
                                </div>

                                {/* Строки деталей (MoviePage) */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        Строки деталей
                                    </p>
                                    <ColorRow
                                        label="Label / Icon"
                                        value={currentColors.detailLabel ?? currentColors.fgMuted}
                                        onChange={v => {
                                            setColor(theme, { detailLabel: v })
                                            document.documentElement.style.setProperty('--detail-label-color', v)
                                            document.documentElement.style.setProperty('--detail-icon-color', v)
                                        }}
                                    />
                                    <ColorRow
                                        label="Значение"
                                        value={currentColors.detailValue ?? currentColors.fg}
                                        onChange={v => {
                                            setColor(theme, { detailValue: v })
                                            document.documentElement.style.setProperty('--detail-value-color', v)
                                        }}
                                    />
                                </div>

                                {/* Фоны */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeSurface')}
                                    </p>
                                    <ColorRow label={t('themePanel')} value={currentColors.surface}
                                              onChange={v => setColor(theme, { surface: v })} />
                                    <ColorRow label={t('themePanels')} value={currentColors.surface2}
                                              onChange={v => setColor(theme, { surface2: v })} />
                                    <ColorRow label="Surface 3"         value={currentColors.surface3}   // ← добавь
                                              onChange={v => setColor(theme, { surface3: v })} />
                                </div>

                                {/* Текст */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeText')}
                                    </p>
                                    <ColorRow label={t('themeTextMain')} value={currentColors.fg}
                                              onChange={v => setColor(theme, { fg: v })} />
                                    <ColorRow label={t('themeTextMuted')} value={currentColors.fgMuted}
                                              onChange={v => setColor(theme, { fgMuted: v })} />
                                    <ColorRow label="Subtle"              value={currentColors.fgSubtle}  // ← добавь
                                              onChange={v => setColor(theme, { fgSubtle: v })} />
                                    <ColorRow label="Placeholder" value={currentColors.placeholder}
                                              onChange={v => setColor(theme, { placeholder: v })} />
                                </div>



                                {/* Бордеры */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeBorders')}
                                    </p>
                                    <ColorRow label={t('themeBorder')} value={currentColors.border}
                                              onChange={v => setColor(theme, { border: v })} />
                                    <ColorRow label={t('themeBorderStrong')} value={currentColors.borderStrong}
                                              onChange={v => setColor(theme, { borderStrong: v })} />

                                    {/* Ширина бордера */}
                                        <div className="flex items-center gap-2.5 mt-1">
                                            <span className="text-xs w-20 shrink-0" style={{ color: 'var(--fg-muted)' }}>
                                                Ширина
                                            </span>
                                        <div className="flex gap-1">
                                            {[0.125, 0.3, 0.5, 0.75].map(rem => (
                                                <button
                                                    key={rem}
                                                    onClick={() => applyBorderWidth(rem)}
                                                    className="w-8 h-8 rounded-lg text-[11px] font-semibold border transition-all hover:scale-105 active:scale-95"
                                                    style={{
                                                        background:    borderWidth === rem ? 'var(--accent-bg)' : 'var(--surface-2)',
                                                        borderColor:   borderWidth === rem ? 'var(--accent)' : 'var(--border)',
                                                        color:         borderWidth === rem ? 'var(--accent)' : 'var(--fg-muted)',
                                                        outline:       borderWidth === rem ? '2px solid var(--accent)' : 'none',
                                                        outlineOffset: 1,
                                                    }}
                                                >
                                                    {rem}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                            </div>
                        )}

                        {/* ── Таб: UI Градиент ── */}
                        {tab === 'ui-gradient' && (
                            <>
                                {/* Куда применить */}
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeGradTarget')}
                                    </p>
                                    <div className="grid grid-cols-4 gap-1">
                                        {GRADIENT_TARGETS.map(tgt => (
                                            <button
                                                key={tgt.value}
                                                onClick={() => setGradTarget(tgt.value)}
                                                className="py-1.5 px-1 rounded-lg text-[10px] font-semibold border transition-all"
                                                style={{
                                                    background:  gradTarget === tgt.value ? 'var(--accent-bg)' : 'var(--surface-2)',
                                                    borderColor: gradTarget === tgt.value ? 'var(--accent-border)' : 'var(--border)',
                                                    color:       gradTarget === tgt.value ? 'var(--accent)' : 'var(--fg-muted)',
                                                }}
                                            >
                                                {tgt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Произвольный селектор */}
                                {gradTarget === 'custom' && (
                                    <div>
                                        <p className="text-[10px] uppercase tracking-widest mb-1.5" style={{ color: 'var(--fg-subtle)' }}>
                                            {t('themeGradSelector')}
                                        </p>
                                        <input
                                            type="text"
                                            value={customSelector}
                                            onChange={e => setCustomSelector(e.target.value)}
                                            placeholder=".movie-card, button, #hero"
                                            className="w-full rounded-lg px-3 py-1.5 text-[11px] font-mono outline-none"
                                            style={{
                                                background: 'var(--surface-2)',
                                                border: `1px solid ${selectorError ? '#ef4444' : 'var(--border)'}`,
                                                color: 'var(--fg)',
                                            }}
                                        />
                                        <p className="text-[9px] mt-1" style={{ color: selectorError ? '#ef4444' : 'var(--fg-subtle)' }}>
                                            {selectorError || (customSelector ? `${t('themeGradFound')}: ${selectorCount}` : t('themeGradSelector'))}
                                        </p>
                                    </div>
                                )}

                                {/* Пресеты */}
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeGradPresets')}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {UI_GRADIENT_PRESETS.map(p => {
                                            const parsed = parseGradient2(p.value)
                                            return (
                                                <button
                                                    key={p.label}
                                                    onClick={() => { setGradFrom(parsed.from); setGradTo(parsed.to); setGradDir('135deg'); setGradCss('') }}
                                                    title={p.label}
                                                    className="flex flex-col items-center gap-0.5 group"
                                                >
                                                    <div className="w-8 h-8 rounded-lg transition-all hover:scale-110 border"
                                                         style={{ background: p.value, borderColor: 'var(--border)' }} />
                                                    <span className="text-[8px] opacity-0 group-hover:opacity-100 transition-opacity"
                                                          style={{ color: 'var(--fg-subtle)' }}>{p.label}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>

                                {/* Конструктор */}
                                <div className="flex flex-col gap-2.5">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeGradBuilder')}
                                    </p>
                                    <div>
                                        <p className="text-[9px] mb-1.5" style={{ color: 'var(--fg-subtle)' }}>
                                            {t('themeGradDir')}
                                        </p>
                                        <div className="flex gap-1 flex-wrap">
                                            {GRADIENT_DIRS.map(d => (
                                                <button
                                                    key={d.value}
                                                    onClick={() => { setGradDir(d.value); setGradCss('') }}
                                                    className="w-7 h-7 rounded-lg text-xs border transition-all hover:scale-105"
                                                    style={{
                                                        background:  gradDir === d.value ? 'var(--accent-bg)' : 'var(--surface-2)',
                                                        borderColor: gradDir === d.value ? 'var(--accent)' : 'var(--border)',
                                                        color:       gradDir === d.value ? 'var(--accent)' : 'var(--fg-muted)',
                                                    }}
                                                >
                                                    {d.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <ColorRow label={t('themeGradFrom')} value={gradFrom} onChange={v => { setGradFrom(v); setGradCss('') }} />
                                    <ColorRow label={t('themeGradTo')}   value={gradTo}   onChange={v => { setGradTo(v);   setGradCss('') }} />
                                </div>

                                {/* Свой CSS */}
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest mb-1.5" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeGradCustomCss')} <span style={{ fontWeight: 400 }}>(3+ стопа, webkit тоже)</span>
                                    </p>
                                    <textarea
                                        value={gradCss}
                                        onChange={e => setGradCss(e.target.value)}
                                        placeholder="linear-gradient(90deg, #4a98f7, #2564b4, #04080c)"
                                        rows={3}
                                        className="w-full rounded-lg px-3 py-1.5 text-[11px] font-mono outline-none resize-none"
                                        style={{
                                            background: 'var(--surface-2)',
                                            border: '1px solid var(--border)',
                                            color: 'var(--fg)',
                                        }}
                                    />
                                    {gradCss.trim() && (
                                        <p className="text-[9px] mt-1 font-mono truncate" style={{ color: 'var(--fg-subtle)' }}>
                                            → {normalizeGradientCss(gradCss)}
                                        </p>
                                    )}
                                </div>

                                {/* Превью + Apply */}
                                <div className="flex flex-col gap-2">
                                    <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-subtle)' }}>
                                        {t('themeGradPreview')}
                                    </p>
                                    <div className="w-full h-10 rounded-xl border"
                                         style={{ background: previewCss, borderColor: 'var(--border)' }} />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={applyUiGradient}
                                            disabled={gradTarget === 'custom' && (!customSelector.trim() || !!selectorError)}
                                            className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 active:scale-95 disabled:opacity-40"
                                            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                                        >
                                            {t('themeGradApply')}{gradTarget === 'custom' && selectorCount > 0 ? ` (${selectorCount})` : ''}
                                        </button>
                                        <button
                                            onClick={resetUiGradient}
                                            className="py-1.5 px-3 rounded-lg text-xs border transition-all hover:opacity-80"
                                            style={{ background: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--fg-muted)' }}
                                        >
                                            <RotateCcw size={11} />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

// ─── ColorRow ─────────────────────────────────────────────────────────────────
function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    const [local, setLocal] = useState(value)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => { setLocal(value) }, [value])

    const handleChange = (v: string) => {
        setLocal(v)
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => onChange(v), 80)
    }

    return (
        <div className="flex items-center gap-2.5">
            <span className="text-xs w-20 shrink-0" style={{ color: 'var(--fg-muted)' }}>{label}</span>
            <div className="relative w-7 h-7 rounded-lg overflow-hidden shrink-0 border" style={{ borderColor: 'var(--border-strong)' }}>
                <div className="w-full h-full" style={{ background: local }} />
                <input type="color" value={local} onChange={e => handleChange(e.target.value)}
                       className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
            </div>
            <code className="text-[11px] font-mono" style={{ color: 'var(--fg-subtle)' }}>{local}</code>
        </div>
    )
}