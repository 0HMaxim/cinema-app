// src/layouts/CartLayout.tsx
import { Outlet } from 'react-router-dom'
import Navbar from '../components/Layout/Navbar.tsx'

export default function CartLayout() {
    return (
        <div className="min-h-screen"
             style={{ background: 'linear-gradient(135deg, var(--bg-from), var(--bg-to))' }}>
            <Navbar />
            <main className="pt-16">
                <Outlet />
            </main>
        </div>
    )
}