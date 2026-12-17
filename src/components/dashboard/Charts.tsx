import { motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { SeriesPoint } from '@/lib/chart-data'

const WIDTH = 640
const HEIGHT = 260
const PAD = { top: 16, right: 14, bottom: 30, left: 48 }
const PLOT_WIDTH = WIDTH - PAD.left - PAD.right
const PLOT_HEIGHT = HEIGHT - PAD.top - PAD.bottom

const PALETTE = [
  '#0b6b7a',
  '#f4b860',
  '#6366f1',
  '#10b981',
  '#ec4899',
  '#0ea5e9',
  '#f97316',
  '#71717a',
]

function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`
  let path = `M ${points[0].x},${points[0].y}`
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const before = points[index - 2] ?? previous
    const after = points[index + 1] ?? current
    const control1X = previous.x + (current.x - before.x) / 6
    const control1Y = previous.y + (current.y - before.y) / 6
    const control2X = current.x - (after.x - previous.x) / 6
    const control2Y = current.y - (after.y - previous.y) / 6
    path += ` C ${control1X},${control1Y} ${control2X},${control2Y} ${current.x},${current.y}`
  }
  return path
}

export function RangeTabs({
  value,
  onChange,
  options,
  label = 'Chart date range',
}: {
  value: string
  onChange: (value: string) => void
  options: Array<{ id: string; label: string }>
  label?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-full border border-line bg-white p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            'rounded-full px-2.5 py-1 text-[9.5px] font-semibold transition-colors',
            value === option.id
              ? 'bg-ink text-white'
              : 'text-subtle hover:bg-panel hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function FundingLineChart({
  points,
  formatValue,
  formatAxis,
  legend,
  ariaLabel,
  onActiveChange,
}: {
  points: SeriesPoint[]
  formatValue: (value: number) => string
  formatAxis?: (value: number) => string
  legend: string
  ariaLabel: string
  onActiveChange?: (index: number | null) => void
}) {
  const reduced = useReducedMotion()
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [active, setActive] = useState<number | null>(null)
  const axis = formatAxis ?? formatValue

  const chart = useMemo(() => {
    const values = points.map((point) => point.value)
    const max = Math.max(...values, 1)
    const min = 0
    const coords = points.map((point, index) => ({
      x: PAD.left + (points.length === 1 ? PLOT_WIDTH / 2 : (index / (points.length - 1)) * PLOT_WIDTH),
      y: PAD.top + PLOT_HEIGHT - ((point.value - min) / Math.max(1, max - min)) * PLOT_HEIGHT,
    }))
    const line = smoothPath(coords)
    const area =
      coords.length > 0
        ? `${line} L ${coords[coords.length - 1].x},${PAD.top + PLOT_HEIGHT} L ${coords[0].x},${PAD.top + PLOT_HEIGHT} Z`
        : ''
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      y: PAD.top + PLOT_HEIGHT * ratio,
      value: max - (max - min) * ratio,
    }))
    return { coords, line, area, ticks, max }
  }, [points])

  const setActiveIndex = (index: number | null) => {
    setActive(index)
    onActiveChange?.(index)
  }

  const activePoint = active !== null ? points[active] : null
  const activeCoord = active !== null ? chart.coords[active] : null
  const tooltipLeft = activeCoord !== null ? (activeCoord.x / WIDTH) * 100 : 50

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const plotLeft = rect.left + (PAD.left / WIDTH) * rect.width
    const plotWidth = rect.width * (PLOT_WIDTH / WIDTH)
    const ratio = Math.min(1, Math.max(0, (event.clientX - plotLeft) / plotWidth))
    setActiveIndex(Math.round(ratio * (points.length - 1)))
  }

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      const next = active === null ? points.length - 1 : Math.min(points.length - 1, Math.max(0, active + step))
      setActiveIndex(next)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(points.length - 1)
    } else if (event.key === 'Escape') {
      setActiveIndex(null)
    }
  }

  return (
    <div>
      <div
        className="relative rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ink/15"
        tabIndex={0}
        role="group"
        aria-label={`${ariaLabel}. Use left and right arrow keys to inspect values.`}
        onKeyDown={handleKey}
        onFocus={() => {
          if (active === null) setActiveIndex(points.length - 1)
        }}
        onBlur={() => setActiveIndex(null)}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setActiveIndex(null)}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full select-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`line-fill-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b6b7a" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0b6b7a" stopOpacity="0" />
            </linearGradient>
          </defs>

          {chart.ticks.map((tick) => (
            <g key={tick.y}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={tick.y}
                y2={tick.y}
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeDasharray="3 5"
              />
              <text
                x={PAD.left - 8}
                y={tick.y + 3}
                textAnchor="end"
                className="fill-zinc-400 text-[9px]"
              >
                {axis(tick.value)}
              </text>
            </g>
          ))}

          <motion.path
            d={chart.area}
            fill={`url(#line-fill-${gradientId})`}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />
          <motion.path
            d={chart.line}
            fill="none"
            stroke="#0b6b7a"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />

          {chart.coords.length > 0 ? (
            <circle
              cx={chart.coords[chart.coords.length - 1].x}
              cy={chart.coords[chart.coords.length - 1].y}
              r="3.4"
              fill="#ffffff"
              stroke="#0b6b7a"
              strokeWidth="2"
            />
          ) : null}

          {activeCoord ? (
            <g>
              <line
                x1={activeCoord.x}
                x2={activeCoord.x}
                y1={PAD.top}
                y2={PAD.top + PLOT_HEIGHT}
                stroke="#0b6b7a"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <circle cx={activeCoord.x} cy={activeCoord.y} r="4.4" fill="#0b6b7a" />
              <circle cx={activeCoord.x} cy={activeCoord.y} r="8" fill="#0b6b7a" fillOpacity="0.15" />
            </g>
          ) : null}

          {points.map((point, index) =>
            index === 0 || index === points.length - 1 || index === Math.floor(points.length / 2) ? (
              <text
                key={`${point.date}-axis`}
                x={chart.coords[index]?.x ?? 0}
                y={HEIGHT - 8}
                textAnchor={
                  index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'
                }
                className="fill-zinc-400 text-[9px]"
              >
                {point.label}
              </text>
            ) : null,
          )}
        </svg>

        {activePoint ? (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-[128px] -translate-x-1/2 rounded-[10px] border border-line bg-white/95 px-3 py-2 shadow-[0_16px_36px_-20px_rgba(9,9,11,0.4)] backdrop-blur"
            style={{ left: `clamp(64px, ${tooltipLeft}%, calc(100% - 64px))` }}
          >
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
              {activePoint.label}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-ink">
              {formatValue(activePoint.value)}
            </p>
            <p className="mt-0.5 text-[9px] text-muted">
              {activePoint.amount > 0
                ? `+${formatValue(activePoint.amount)} this period`
                : 'No new commitments this period'}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[9.5px] font-medium text-subtle">
          <span className="size-2 rounded-full bg-brand" />
          {legend}
        </span>
        <span className="text-[9px] text-subtle">
          Hover, tap, or use arrow keys to inspect
        </span>
      </div>

      <span className="sr-only" aria-live="polite">
        {activePoint
          ? `${activePoint.label}: ${formatValue(activePoint.value)}, ${
              activePoint.amount > 0 ? `added ${formatValue(activePoint.amount)}` : 'no new commitments'
            }`
          : ''}
      </span>
    </div>
  )
}

export function ActivityBarChart({
  data,
  formatValue = (value) => String(value),
  ariaLabel,
  orientation = 'vertical',
}: {
  data: Array<{ label: string; value: number }>
  formatValue?: (value: number) => string
  ariaLabel: string
  orientation?: 'vertical' | 'horizontal'
}) {
  const max = Math.max(...data.map((item) => item.value), 1)
  const [active, setActive] = useState<number | null>(null)
  const total = data.reduce((sum, item) => sum + item.value, 0)

  if (orientation === 'horizontal') {
    return (
      <div className="space-y-2.5" role="group" aria-label={ariaLabel}>
        {data.map((item, index) => {
          const width = Math.max(4, (item.value / max) * 100)
          return (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              aria-label={`${item.label}: ${formatValue(item.value)}, ${Math.round(
                (item.value / Math.max(1, total)) * 100,
              )}% of total`}
              className="group flex w-full items-center gap-3 text-left"
            >
              <span
                className={cn(
                  'w-[92px] shrink-0 truncate text-[10px] transition-colors',
                  active === index ? 'font-semibold text-ink' : 'text-muted',
                )}
              >
                {item.label}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel">
                <motion.span
                  className={cn(
                    'block h-full rounded-full transition-colors',
                    active === index ? 'bg-ink' : 'bg-brand/70 group-hover:bg-brand',
                  )}
                  initial={{ width: 0 }}
                  animate={{ width: `${width}%` }}
                  transition={{ duration: 0.55, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <span
                className={cn(
                  'w-6 shrink-0 text-right text-[10px] font-semibold tabular-nums transition-colors',
                  active === index ? 'text-ink' : 'text-subtle',
                )}
              >
                {formatValue(item.value)}
              </span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="relative" role="group" aria-label={ariaLabel}>
      {active !== null ? (
        <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-semibold text-ink shadow-sm">
          {data[active].label} · {formatValue(data[active].value)}
        </div>
      ) : null}
      <div className="flex h-[148px] items-end gap-1.5 pt-6">
        {data.map((item, index) => {
          const height = Math.max(4, (item.value / max) * 88)
          return (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              aria-label={`${item.label}: ${formatValue(item.value)} of ${total} total`}
              className="group relative flex h-full flex-1 items-end justify-center"
            >
              <span
                className={cn(
                  'absolute inset-x-0 text-center text-[9px] font-semibold tabular-nums transition-colors',
                  active === index ? 'text-ink' : 'text-subtle',
                )}
                style={{ bottom: `calc(${height}% + 4px)` }}
              >
                {formatValue(item.value)}
              </span>
              <motion.span
                className={cn(
                  'w-full rounded-t-[4px] transition-colors',
                  active === index ? 'bg-ink' : 'bg-brand/70 group-hover:bg-brand',
                )}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ duration: 0.55, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex gap-1.5 border-t border-line/70 pt-2">
        {data.map((item, index) => (
          <span
            key={item.label}
            className={cn(
              'flex-1 truncate text-center text-[8.5px] leading-tight transition-colors',
              active === index ? 'font-semibold text-ink' : 'text-subtle',
            )}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export function AllocationDonut({
  data,
  formatValue,
  centerLabel = 'Total',
  ariaLabel,
}: {
  data: Array<{ label: string; value: number }>
  formatValue: (value: number) => string
  centerLabel?: string
  ariaLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const segments = useMemo(() => {
    let offset = 0
    return data.map((item, index) => {
      const length = total > 0 ? (item.value / total) * circumference : 0
      const segment = {
        ...item,
        color: PALETTE[index % PALETTE.length],
        length,
        offset,
      }
      offset += length
      return segment
    })
  }, [data, circumference, total])

  if (data.length === 0 || total === 0) return null

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
      <div className="relative shrink-0">
        <svg viewBox="0 0 200 200" className="size-[152px] sm:size-[160px]" role="img" aria-label={ariaLabel}>
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#f4f4f5"
            strokeWidth="17"
          />
          {segments.map((segment, index) => (
            <motion.circle
              key={segment.label}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth={active === index ? 23 : 17}
              strokeLinecap="butt"
              strokeDasharray={`${Math.max(0, segment.length - 2)} ${circumference}`}
              strokeDashoffset={-segment.offset}
              transform="rotate(-90 100 100)"
              initial={{ opacity: 0 }}
              animate={{ opacity: active === null || active === index ? 1 : 0.35 }}
              transition={{ duration: 0.25 }}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              className="cursor-pointer transition-[stroke-width] duration-200"
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="max-w-[96px] truncate text-[8px] font-medium uppercase tracking-[0.12em] text-subtle">
            {active !== null ? segments[active].label : centerLabel}
          </p>
          <p className="mt-1 font-display text-[19px] font-semibold leading-none tracking-[-0.04em] text-ink">
            {formatValue(active !== null ? segments[active].value : total)}
          </p>
          {active !== null ? (
            <p className="mt-1 text-[8px] text-muted">
              {Math.round((segments[active].value / total) * 100)}% of total
            </p>
          ) : null}
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-1" role="group" aria-label={`${ariaLabel} legend`}>
        {segments.map((segment, index) => (
          <button
            key={segment.label}
            type="button"
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            className={cn(
              'flex w-full items-center gap-2 rounded-[7px] px-1.5 py-1 text-left transition-colors',
              active === index ? 'bg-panel' : 'hover:bg-panel/60',
            )}
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
              {segment.label}
            </span>
            <span className="text-[10px] font-semibold tabular-nums text-ink">
              {formatValue(segment.value)}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const step = 100 / (values.length - 1)
  const points = values
    .map((value, index) => `${index * step},${28 - ((value - min) / Math.max(1, max - min)) * 24}`)
    .join(' ')
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className="h-7 w-full"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function ChartEmpty({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-[12px] border border-dashed border-line bg-panel/30 px-4 py-6 text-center">
      <p className="text-[11px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}
