import { useEffect, useRef, useState } from 'react'

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? ''

/** Server verification is also enabled by its own secret; this is the UI gate. */
export const turnstileEnabled = SITE_KEY.length > 0

interface TurnstileOptions {
  sitekey: string
  theme?: 'light' | 'dark' | 'auto'
  size?: 'normal' | 'compact' | 'flexible'
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: () => void
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileOptions) => string | undefined
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

/**
 * Renders Cloudflare Turnstile explicitly so the token can be attached to the
 * API call. Remounting with a new `key` resets a consumed or expired token.
 */
export function TurnstileWidget({ onToken }: { onToken: (token: string | null) => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<string | null>(null)
  const callbackRef = useRef(onToken)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    callbackRef.current = onToken
  }, [onToken])

  useEffect(() => {
    if (!SITE_KEY) return

    let cancelled = false
    const render = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return
      widgetRef.current =
        window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme: 'light',
          size: 'flexible',
          callback: (token) => callbackRef.current(token),
          'expired-callback': () => callbackRef.current(null),
          'error-callback': () => {
            setFailed(true)
            callbackRef.current(null)
          },
        }) ?? null
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-ellipse-turnstile]')
    if (window.turnstile) {
      render()
    } else if (existing) {
      existing.addEventListener('load', render)
    } else {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.dataset.ellipseTurnstile = 'true'
      script.addEventListener('load', render)
      script.addEventListener('error', () => setFailed(true))
      document.head.appendChild(script)
    }

    return () => {
      cancelled = true
      if (widgetRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetRef.current)
        } catch {
          // The widget may already have been removed by a remount.
        }
      }
      widgetRef.current = null
      existing?.removeEventListener('load', render)
    }
  }, [])

  if (!SITE_KEY) return null

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-[65px]" />
      {failed ? (
        <p className="text-[11px] text-red-600" role="alert">
          Verification could not load. Refresh the page and try again.
        </p>
      ) : null}
    </div>
  )
}
