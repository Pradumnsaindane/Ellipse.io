import { cn } from '@/lib/cn'

function Branch({ className, flip = false }: { className?: string; flip?: boolean }) {
  const leaves = [
    { cx: 15, cy: 46, rotate: 45 },
    { cx: 19, cy: 43, rotate: -35 },
    { cx: 13, cy: 38, rotate: 5 },
    { cx: 18, cy: 34, rotate: -30 },
    { cx: 11, cy: 29, rotate: 15 },
    { cx: 16, cy: 25, rotate: -25 },
    { cx: 10, cy: 19, rotate: 25 },
    { cx: 14, cy: 14, rotate: -20 },
    { cx: 9, cy: 9, rotate: 35 },
  ]
  return (
    <svg
      viewBox="0 0 28 56"
      aria-hidden="true"
      className={cn('h-12 w-auto text-zinc-400 sm:h-14', flip && '-scale-x-100', className)}
    >
      <path
        d="M22 53C16 45 12 36 11 27 10 18 12 10 15 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <g fill="currentColor" opacity="0.9">
        {leaves.map((leaf) => (
          <ellipse
            key={`${leaf.cx}-${leaf.cy}`}
            cx={leaf.cx}
            cy={leaf.cy}
            rx="4.6"
            ry="2.1"
            transform={`rotate(${leaf.rotate} ${leaf.cx} ${leaf.cy})`}
          />
        ))}
      </g>
    </svg>
  )
}

export function AwardLaurel({ label }: { label: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      <Branch />
      <span className="max-w-[160px] text-center text-[13px] font-semibold leading-snug text-ink sm:text-sm">
        {label}
      </span>
      <Branch flip />
    </div>
  )
}
