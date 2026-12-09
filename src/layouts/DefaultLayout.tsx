// DefaultLayout.tsx
import Navbar from "../components/Layout/Navbar.tsx";
import { Outlet } from "react-router-dom";
import CinemaPickerPanel from "../components/Layout/CinemaPickerPanel.tsx";
import { useApp } from "../context/AppContext.tsx";
import { useState } from "react";
import PageTransition from "../components/Layout/PageTransition.tsx";

export default function DefaultLayout() {
    const { showWelcome, setShowWelcome,
        selectedCinemaId, setSelectedCinemaId,
        cinemas, cinemasLoading } = useApp()

    const [selectedCity, setSelectedCity] = useState<string | null>(null)

    return (
        <div className="min-h-screen flex flex-col"
             style={{ background: 'linear-gradient(135deg, var(--bg-from), var(--bg-to))' }}
        >
            <Navbar />
            <main className="flex-1">
                <PageTransition>
                    <Outlet />
                </PageTransition>
            </main>



            <CinemaPickerPanel
                mode="modal"
                open={showWelcome}
                onClose={() => setShowWelcome(false)}
                cinemas={cinemas}
                cinemasLoading={cinemasLoading}
                selectedCinemaId={selectedCinemaId}
                setSelectedCinemaId={(id) => {
                    setSelectedCinemaId(id)
                    setShowWelcome(false)
                }}
                selectedCity={selectedCity}
                setSelectedCity={setSelectedCity}
            />
        </div>
    )
}