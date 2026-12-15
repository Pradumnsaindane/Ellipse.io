const fallback = '/dashboard'

/**
 * `next` comes from the URL, so it must stay on this origin. Auth routes are
 * rejected as targets to avoid a login/signup redirect loop.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !/^\/(?!\/|\\)/.test(value)) return fallback

  const pathname = value.split(/[?#]/)[0] ?? ''
  if (pathname === '/login' || pathname === '/signup') return fallback

  return value
}
