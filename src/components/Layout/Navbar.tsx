import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext.tsx'
import { Clapperboard,  LogIn } from 'lucide-react'
import CinemaPickerPanel from "./CinemaPickerPanel.tsx"
import BurgerMenu from "./BurgerMenu.tsx"
import SearchBar from "./SearchBar.tsx"
import AdminButton from "../admin/AdminButton.tsx"
import ThemeSwitcher from '../ThemeSwitcher.tsx'
import SeedDataButton from './SeedDataButton.tsx'
import CinemaPickerButton from "./CinemaPickerButton.tsx";
import { Button } from "@nextui-org/react";

export default function Navbar() {
    const { lang, setLang, t, selectedCinemaId, setSelectedCinemaId,
        cinemas, cinemasLoading } = useApp()

    const [cinemaPanel, setCinemaPanel] = useState(false)
    const [selectedCity, setSelectedCity] = useState<string | null>(null)
    const [menuOpen, setMenuOpen] = useState(false)

    return (
        <>
            <nav
                className="sticky top-0 inset-x-0 z-30 backdrop-blur-xl border-b "
                style={{
                    backgroundColor: 'color-mix(in srgb, var(--surface) 85%, transparent)',
                    borderColor: 'var(--border)',
                    borderBottomWidth: 'var(--border-width, 1px)'
                }}
            >
                <div className="flex justify-between items-center gap-2 px-3 py-2 overflow-x-auto [&::-webkit-scrollbar]:hidden"
                     style={{ minWidth: 0 }}>

                    <BurgerMenu open={menuOpen} onToggle={() => setMenuOpen(p => !p)} />

                    <Link
                        to="/"
                        className="shrink-0 flex items-center gap-2 font-black tracking-widest uppercase text-[15px] transition-colors"
                        style={{ color: 'var(--accent)' }}
                    >
                        <Clapperboard size={20} strokeWidth={2.5} />
                        CineMax
                    </Link>

                    <div className="h-6 shrink-0" style={{
                        width: 'var(--border-width, 1px)',
                        backgroundColor: 'var(--border-strong)'
                    }} />


                    <CinemaPickerButton onClick={() => setCinemaPanel(true)} />


                    {/* Search */}
                    <div className="relative" style={{ flex: '1 1 140px', minWidth: 140, maxWidth: 400 }}>
                        <SearchBar />
                    </div>

                    {/* Right controls */}
                    <div className="shrink-0 flex items-center gap-1 sm:gap-1.5">
                        <AdminButton />

                        <div className="hidden sm:block">
                            <SeedDataButton />
                        </div>

                        <div className="flex rounded-xl overflow-hidden border shrink-0" style={{ borderColor: 'var(--border)' }}>
                            {(['uk', 'en', 'ru'] as const).map(l => (
                                <button
                                    key={l}
                                    onClick={() => setLang(l)}
                                    className="px-1.5 sm:px-2.5 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-wide transition-all duration-150"
                                    style={lang === l
                                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                                        : { backgroundColor: 'transparent', color: 'var(--fg-muted)' }}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>

                        <ThemeSwitcher />



                        <Button
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                            className="h-9 rounded-xl min-w-0"
                        >
                            <LogIn size={14} className="shrink-0" />
                            <span className="hidden sm:inline">{t('login')}</span>
                        </Button>
                    </div>
                </div>
            </nav>

            <CinemaPickerPanel
                open={cinemaPanel}
                onClose={() => setCinemaPanel(false)}
                cinemas={cinemas}
                cinemasLoading={cinemasLoading}
                selectedCinemaId={selectedCinemaId}
                setSelectedCinemaId={setSelectedCinemaId}
                selectedCity={selectedCity}
                setSelectedCity={setSelectedCity}
            />
        </>
    )
}