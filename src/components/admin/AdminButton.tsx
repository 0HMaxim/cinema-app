// src/components/navbar/AdminButton.tsx
import { Link } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { useApp } from '../../context/AppContext.tsx'

export default function AdminButton() {
    const { t } = useApp()
    const isAdmin = false // TODO: заменить на реальную проверку роли

    return (
        <Link
            to={isAdmin ? '/' : '/admin/cinemas'}
            className="h-9 w-9 sm:w-auto sm:px-3 rounded-xl border text-[0.8125rem] font-medium flex items-center justify-center gap-1.5 shrink-0"
            style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--fg-muted)',
            }}
        >
            <Settings size={14} className="shrink-0" />
            <span className="hidden sm:inline">{isAdmin ? t('home') : t('admin')}</span>
        </Link>
    )
}