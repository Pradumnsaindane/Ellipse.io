import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

/**
 * Counts smoothly from 0 on mount (or from the previous value on updates)
 * while respecting reduced-motion preferences and avoiding synchronous
 * setState inside effects.
 */
export function AnimatedNumber({
  value,
  format = (next) => String(Math.round(next)),
  duration = 850,
  startFromZero = true,
  className,
}: {
  value: number
  format?: (value: number) => string
  duration?: number
  startFromZero?: boolean
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  const initialValue = reducedMotion || !startFromZero ? value : 0
  const [display, setDisplay] = useState(initialValue)
  const displayRef = useRef(initialValue)
  const frameRef = useRef(0)

  useEffect(() => {
    if (reducedMotion) {
      displayRef.current = value
      return
    }
    const from = displayRef.current
    const delta = value - from
    if (delta === 0) return

    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
      const next = progress === 1 ? value : from + delta * eased
      displayRef.current = next
      setDisplay(next)
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick)
      }
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [value, duration, reducedMotion])

  const shown = reducedMotion ? value : display

  return (
    <span className={cn('tabular-nums', className)} aria-label={format(value)}>
      {format(shown)}
    </span>
  )
}
