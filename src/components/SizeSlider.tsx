import {useRef, useState} from "react";

interface Props {
    initial?: number
    min?: number
    max?: number
    step?: number
    label?: string
    onChange: (size: number) => void
    children: (props: {
        size: number
        ref: React.RefObject<HTMLButtonElement | null>
        onMouseEnter: () => void
        onMouseLeave: () => void
    }) => React.ReactNode
}

export default function SizeSlider({
                                       initial = 1.5, min = 0.75, max = 10, step = 0.05, label = 'rem', onChange, children
                                   }: Props) {
    const [size, setSize] = useState(initial)
    const [maxVal, setMaxVal] = useState(max)
    const [show, setShow] = useState(false)
    const [pos, setPos] = useState({ top: 0, left: 0 })
    const targetRef = useRef<HTMLButtonElement | null>(null)
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    const onMouseEnter = () => {
        if (hideTimer.current) clearTimeout(hideTimer.current)
        if (targetRef.current) {
            const r = targetRef.current.getBoundingClientRect()
            setPos({ top: r.bottom + 4, left: r.left + r.width / 2 })
        }
        setShow(true)

        hideTimer.current = setTimeout(() => setShow(false), 1000)
    }

    const onMouseLeave = () => {
        hideTimer.current = setTimeout(() => setShow(false), 100)
    }

    const handleChange = (v: number) => {
        setSize(v)
        onChange(v)
    }

    const handleMaxChange = (v: number) => {
        const newMax = Math.max(v, min + 0.1)
        setMaxVal(newMax)
        // если текущий размер больше нового макс — обрезаем
        if (size > newMax) handleChange(newMax)
    }

    return (
        <>
            {children({ size, ref: targetRef, onMouseEnter, onMouseLeave })}

            {show && (
                <div
                    onMouseEnter={onMouseEnter}
                    onMouseLeave={onMouseLeave}
                    className="fixed z-[9999] w-44 px-3 py-2 rounded-xl border -translate-x-1/2"
                    style={{
                        top: pos.top,
                        left: pos.left,
                        background: 'var(--surface)',
                        borderColor: 'var(--border-strong)',
                        boxShadow: 'var(--shadow)',
                    }}
                >
                    <p className="text-[10px] text-center mb-1.5" style={{ color: 'var(--fg-muted)' }}>
                        {size.toFixed(2)}{label}
                    </p>
                    <input
                        type="range"
                        min={min} max={maxVal} step={step} value={size}
                        onChange={e => handleChange(Number(e.target.value))}
                        className="w-full"
                        style={{ accentColor: 'var(--accent)' }}
                    />
                    <div className="flex items-center gap-1.5 mt-2">
                        <span className="text-[9px] shrink-0" style={{ color: 'var(--fg-subtle)' }}>
                            max
                        </span>
                        <input
                            type="number"
                            value={maxVal}
                            min={min + 0.1}
                            step={0.5}
                            onChange={e => handleMaxChange(Number(e.target.value))}
                            className="w-full rounded px-1.5 py-0.5 text-[10px] font-mono outline-none"
                            style={{
                                background: 'var(--surface-2)',
                                border: '1px solid var(--border)',
                                color: 'var(--fg)',
                            }}
                        />
                        <span className="text-[9px] shrink-0" style={{ color: 'var(--fg-subtle)' }}>
                            {label}
                        </span>
                    </div>
                </div>
            )}
        </>
    )
}