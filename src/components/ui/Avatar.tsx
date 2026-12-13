import { avatarGradient, initials } from '@/lib/format'
import { cn } from '@/lib/cn'

const sizeClasses = {
  xs: 'size-7 text-[10px]',
  sm: 'size-9 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-16 text-lg',
  xl: 'size-24 text-2xl',
}

export function Avatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string
  src?: string | null
  size?: keyof typeof sizeClasses
  className?: string
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover', sizeClasses[size], className)}
      />
    )
  }

  return (
    <span
      aria-label={name}
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full bg-linear-to-br font-semibold text-white',
        avatarGradient(name),
        sizeClasses[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
