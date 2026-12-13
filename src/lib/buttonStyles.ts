import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] motion-reduce:active:scale-100'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-ink/90 shadow-[0_8px_24px_-12px_rgba(9,9,11,0.6)]',
  secondary: 'border border-line bg-white text-ink hover:bg-panel',
  subtle: 'bg-panel text-ink hover:bg-panel-2',
  ghost: 'text-ink hover:bg-panel',
  danger: 'bg-red-600 text-white hover:bg-red-700',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
}

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} = {}): string {
  return cn(base, variants[variant], sizes[size], className)
}
