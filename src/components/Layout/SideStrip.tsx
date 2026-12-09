// components/Layout/SideStrip.tsx
import { useEffect, useRef } from 'react'

interface SideStripProps {
    image?: string
    color?: string
    width?: number
    right?: number
}

export default function SideStrip({
                                      image,
                                      color = '#ff0000',
                                      width = 10,
                                      right = 10,
                                  }: SideStripProps) {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return

        const onWheel = (e: WheelEvent) => {
            // Проверяем — есть ли под курсором PosterRow (горизонтальный скролл)
            // Если элемент под курсором скроллится горизонтально — не трогаем
            const target = document.elementFromPoint(e.clientX - (el.offsetWidth / 2 + right * 16), e.clientY)
            const posterRow = target?.closest('.poster-row-scroll')
            if (posterRow) return // пусть PosterRow сам обрабатывает

            e.preventDefault()
            window.scrollBy({ top: e.deltaY, behavior: 'auto' })
        }

        el.addEventListener('wheel', onWheel, { passive: false })
        return () => el.removeEventListener('wheel', onWheel)
    }, [right])

    return (
        <div
            ref={ref}
            style={{
                position: 'fixed',
                top: 0,
                right: `${right}rem`,
                width: `${width}rem`,
                height: '100vh',
                zIndex: 9999,
                overflow: 'hidden',
                background: image
                    ? `url(${image}) center/cover no-repeat`
                    : color,
                // Скрываем на маленьких экранах через медиа
                display: 'var(--side-strip-display, block)',
            }}
            className="side-strip"
        />
    )
}