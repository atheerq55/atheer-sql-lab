import { safeStorage } from '../lib/storage'
import { useCallback, useEffect, useState } from 'react'

/**
 * A pane size the user can drag, remembered across visits.
 *
 * The unit is deliberately left to the caller — the side column is sized in
 * pixels (it holds fixed-width content) while the editor is sized as a
 * percentage of its column (it should keep its share when the window resizes).
 */
export function useSplit(key: string, initial: number) {
  const [size, setSize] = useState(() => {
    const raw = Number(safeStorage.getItem(key))
    return Number.isFinite(raw) && raw > 0 ? raw : initial
  })

  const save = useCallback(
    (value: number) => {
      // Rounded before it hits state, not just storage, so a reload restores
      // exactly the layout that was on screen.
      const next = Math.round(value)
      setSize(next)
      safeStorage.setItem(key, String(next))
    },
    [key],
  )

  const reset = useCallback(() => {
    setSize(initial)
    safeStorage.removeItem(key)
  }, [key, initial])

  return { size, save, reset }
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

type Props = {
  /** 'col' sits between columns and drags left/right; 'row' between rows. */
  orientation: 'col' | 'row'
  onMove: (point: { clientX: number; clientY: number }) => void
  /** Arrow keys nudge by this many units per press. */
  onNudge: (delta: number) => void
  onReset: () => void
  label: string
  value?: number
  min?: number
  max?: number
}

export function Splitter({ orientation, onMove, onNudge, onReset, label, value, min, max }: Props) {
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!dragging) return
    const move = (e: PointerEvent) => {
      e.preventDefault()
      onMove(e)
    }
    const stop = () => setDragging(false)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    // Without this the pointer selects text across the page while dragging, and
    // the cursor flickers back to a caret over every element it crosses.
    document.body.classList.add(orientation === 'col' ? 'dragging-col' : 'dragging-row')
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      document.body.classList.remove('dragging-col', 'dragging-row')
    }
  }, [dragging, onMove, orientation])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys = orientation === 'col' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    if (keys.includes(e.key)) {
      e.preventDefault()
      onNudge(e.key === keys[0] ? -1 : 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onReset()
    }
  }

  return (
    <div
      className={`splitter ${orientation}${dragging ? ' active' : ''}`}
      role="separator"
      aria-label={label}
      aria-orientation={orientation === 'col' ? 'vertical' : 'horizontal'}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={`${label} — drag to resize, double-click to reset`}
      onPointerDown={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
    >
      <span className="splitter-grip" />
    </div>
  )
}
