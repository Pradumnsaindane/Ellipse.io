import type { CSSProperties, ReactNode } from 'react'

/** The small line icons the uploader needs, drawn inline (24-unit grid, round caps), so no icon package is required. */
interface IconProps {
  size?: number
  strokeWidth?: number
  /** Stroke colour; defaults to the text colour. */
  color?: string
  /** Fill for the closed shapes (play, cloud); none by default. */
  fill?: string
  style?: CSSProperties
}

function Icon({ size = 24, strokeWidth = 2, color = 'currentColor', fill = 'none', style, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden
    >
      {children}
    </svg>
  )
}

export const PlayIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7.5 5.2v13.6a1 1 0 0 0 1.53.85l10.88-6.8a1 1 0 0 0 0-1.7L9.03 4.35A1 1 0 0 0 7.5 5.2z" />
  </Icon>
)

export const RetryIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20.5 12a8.5 8.5 0 1 1-2.49-6.01L20.5 8.5" />
    <path d="M20.5 3.5v5h-5" />
  </Icon>
)

export const CrossIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Icon>
)

export const AlertIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 7.5v5" />
    <path d="M12 16.5h.01" />
  </Icon>
)

export const FolderUpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 7.5A2.5 2.5 0 0 1 4.5 5h3.88a2 2 0 0 1 1.6.8l1.04 1.4a2 2 0 0 0 1.6.8h6.88A2.5 2.5 0 0 1 22 10.5v7a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5z" />
    <path d="M12 17v-6" />
    <path d="M9.25 13.5 12 10.75l2.75 2.75" />
  </Icon>
)

export const FolderOpenIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 19.5h13.4a2 2 0 0 0 1.9-1.4l2-6.1a1.5 1.5 0 0 0-1.4-2H8.2a2 2 0 0 0-1.9 1.4L4 19.5" />
    <path d="M4 19.5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.66.9l.88 1.3a2 2 0 0 0 1.66.9H17a2 2 0 0 1 2 2V10" />
  </Icon>
)

export const ShieldCheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 2.5 4.5 5.5v5.6c0 4.7 3.2 8.6 7.5 10.4 4.3-1.8 7.5-5.7 7.5-10.4V5.5z" />
    <path d="m8.75 12 2.25 2.25 4.5-4.5" />
  </Icon>
)

export const CloudIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 19a5 5 0 0 1-.6-9.96A6.5 6.5 0 0 1 18.9 9.6 4.75 4.75 0 0 1 17.5 19z" />
  </Icon>
)

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20.5 20.5-4.55-4.55" />
  </Icon>
)

export const BellIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10 20.75a2.25 2.25 0 0 0 4 0" />
  </Icon>
)

export const ChevronRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
)

export const UserPlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="7.5" r="3.75" />
    <path d="M2.5 20.5v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" />
    <path d="M19.5 8v6" />
    <path d="M16.5 11h6" />
  </Icon>
)
