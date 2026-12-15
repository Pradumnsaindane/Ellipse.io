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
  reset: (widgetId: string) => void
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
  const [attempt, setAttempt] = useState(0)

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
          'expired-callback': () => {
            callbackRef.current(null)
            // Without a reset the expired widget never issues another token.
            if (widgetRef.current && window.turnstile) {
              try {
                window.turnstile.reset(widgetRef.current)
              } catch {
                // The widget may already be gone.
              }
            }
          },
          'error-callback': () => {
            setFailed(true)
            callbackRef.current(null)
          },
        }) ?? null
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-ellipse-turnstile]')
    if (window.turnstile) {
      render()
    } else if (existing && existing.dataset.ellipseFailed !== 'true') {
      existing.addEventListener('load', render)
    } else {
      // A script that failed once stays failed; remove it and try a fresh one.
      existing?.remove()
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.dataset.ellipseTurnstile = 'true'
      script.addEventListener('load', render)
      script.addEventListener('error', () => {
        script.dataset.ellipseFailed = 'true'
        if (!cancelled) setFailed(true)
      })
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
  }, [attempt])

  if (!SITE_KEY) return null

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-[65px]" />
      {failed ? (
        <div className="flex items-center gap-2" role="alert">
          <p className="text-[11px] text-red-600">Verification could not load.</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false)
              setAttempt((value) => value + 1)
            }}
            className="text-[11px] font-semibold text-ink underline"
          >
            Try again
          </button>
        </div>
      ) : null}
    </div>
  )
}
