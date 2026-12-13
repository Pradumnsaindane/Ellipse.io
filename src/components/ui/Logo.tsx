import { Link } from 'react-router-dom'
import logo from '@/assets/ellipse-logo.png'
import { cn } from '@/lib/cn'

export function Logo({
  className,
  textClassName,
  onClick,
}: {
  className?: string
  textClassName?: string
  onClick?: () => void
}) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="Ellipse home"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        className="size-8 shrink-0 object-contain"
      />
      <span
        className={cn(
          'font-display text-[22px] font-bold leading-none tracking-[-0.04em] text-ink',
          textClassName,
        )}
      >
        Ellipse
      </span>
    </Link>
  )
}
