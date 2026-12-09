// src/components/navbar/CinemaPickerButton.tsx
import { MapPin, ChevronDown } from 'lucide-react'
import { useApp } from '../../context/AppContext.tsx'

interface Props {
    onClick: () => void
}

export default function CinemaPickerButton({ onClick }: Props) {
    const { t, selectedCinemaId, cinemas } = useApp()
    const selectedCinema = cinemas.find(c => c.id === selectedCinemaId)

    return (
        <button
            onClick={onClick}
            className="shrink-0 h-9 px-2 sm:px-3 rounded-xl flex items-center gap-1.5 text-[0.8125rem] font-medium transition-all duration-200"
            style={{
                borderStyle: 'solid',
                borderWidth: 'var(--border-width, 1px)',
                ...(selectedCinema
                    ? { borderColor: 'var(--accent)', backgroundColor: 'color-mix(in srgb, var(--accent) 12%, transparent)', color: 'var(--accent)' }
                    : { borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface-2)', color: 'var(--placeholder)' })
            }}
        >
            <MapPin size={14} className="shrink-0" />
            <span className="hidden sm:block truncate max-w-[7.5rem]">
                {selectedCinema ? selectedCinema.name : t('chooseCinema')}
            </span>
            <ChevronDown size={13} className="shrink-0 opacity-50" />
        </button>
    )
}