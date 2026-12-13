import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

function AppleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M17.05 12.54c-.02-2.3 1.87-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.89 1.15 9.14.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74s1.78.74 3 .72c1.24-.02 2.02-1.12 2.78-2.22.87-1.28 1.23-2.52 1.25-2.59-.03-.01-2.4-.92-2.42-3.67ZM14.79 5.8c.63-.77 1.06-1.84.94-2.9-.91.04-2.01.61-2.67 1.37-.59.68-1.1 1.77-.96 2.81 1.01.08 2.05-.51 2.69-1.28Z" />
    </svg>
  )
}

function PlayGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4.2 2.9c-.3.3-.5.8-.5 1.4v15.4c0 .6.2 1.1.5 1.4l.1.1 8.6-8.6v-.2L4.3 2.8l-.1.1Z" fill="#00C3FF" />
      <path d="m15.7 13.4-2.8-2.8v-.2l2.8-2.8.1.1 3.4 1.9c1 .5 1 1.4 0 2l-3.4 1.9-.1-.1Z" fill="#FFD400" />
      <path d="M15.8 13.3 12.9 10.4 4.2 19.1c.3.4.9.4 1.5.1l10.1-5.9Z" fill="#FF3A44" />
      <path d="M15.8 7.5 5.7 1.6c-.6-.3-1.2-.3-1.5.1l8.7 8.7 2.9-2.9Z" fill="#00D06A" />
    </svg>
  )
}

export function StoreButtons({
  className,
  inverse = false,
  size = 'md',
}: {
  className?: string
  inverse?: boolean
  size?: 'sm' | 'md'
}) {
  const button = cn(
    'inline-flex items-center justify-center gap-2 rounded-full border font-medium transition-colors',
    size === 'md' ? 'h-12 px-5 text-[13px]' : 'h-10 px-4 text-xs',
  )

  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <a
        href="#download"
        className={cn(
          button,
          inverse
            ? 'border-white/20 bg-white text-ink hover:bg-white/90'
            : 'border-ink bg-ink text-white hover:bg-ink/90',
        )}
        aria-label="Get Ellipse on the App Store"
      >
        <AppleGlyph className="size-4" />
        <span className="whitespace-nowrap">Get it on App Store</span>
      </a>
      <a
        href="#download"
        className={cn(
          button,
          inverse
            ? 'border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20'
            : 'border-line bg-white text-ink hover:bg-panel',
        )}
        aria-label="Get Ellipse on Google Play"
      >
        <PlayGlyph className="size-4" />
        <span className="whitespace-nowrap">Get it on Google Play</span>
      </a>
    </div>
  )
}

export function StoreButtonsCompact({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <a
        href="#download"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white px-4 text-xs font-semibold text-ink transition-colors hover:bg-white/90"
      >
        <AppleGlyph className="size-4" />
        App Store
      </a>
      <a
        href="#download"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
      >
        <PlayGlyph className="size-4" />
        Google Play
        <ChevronRight className="size-3.5 opacity-70" />
      </a>
    </div>
  )
}
