import { ArrowRight, LockKeyhole, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { LegalModal, type LegalDocument } from '@/components/ui/LegalModal'
import { PageSpinner } from '@/components/ui/Skeleton'
import { TurnstileWidget, turnstileEnabled } from '@/components/ui/Turnstile'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuth } from '@/lib/auth-context'
import { safeNextPath } from '@/lib/redirect'

export default function LoginPage() {
  usePageTitle('Log in')
  const { login, user, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const notice =
    params.get('reset') === '1'
      ? 'Password updated. Sign in with your new password.'
      : params.get('verified') === '1'
        ? 'Email verified. Sign in to continue.'
        : null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [legalDoc, setLegalDoc] = useState<LegalDocument>(null)

  const resetCaptcha = () => {
    setCaptchaToken(null)
    setCaptchaKey((value) => value + 1)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const user = await login(email, password, captchaToken ?? undefined)
      toast.success(`Welcome back, ${user.name.split(' ')[0]}.`)
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
      resetCaptcha()
    } finally {
      setSubmitting(false)
    }
  }

  const useDemo = () => {
    setEmail('maya@ellipse.dev')
    setPassword('Password123!')
    setError(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <PageSpinner />
      </div>
    )
  }

  // In demo mode the API already returns a user, so this route is a no-op.
  if (user) {
    return <Navigate to={next} replace />
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your startups, follow progress, and keep building."
      footer={
        <p className="text-center text-[12px] text-muted">
          New to Ellipse?{' '}
          <Link
            to={`/signup${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-ink hover:underline"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {notice ? (
          <p
            className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12px] text-emerald-800"
            role="status"
          >
            {notice}
          </p>
        ) : null}
        <Field label="Email" htmlFor="email" required>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              className="pl-10"
              required
            />
          </div>
        </Field>
        <Field label="Password" htmlFor="password" required>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              maxLength={128}
              className="pl-10"
              required
            />
          </div>
        </Field>

        <div className="-mt-1 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-[11px] font-medium text-muted hover:text-ink hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <TurnstileWidget key={captchaKey} onToken={setCaptchaToken} />

        {error ? (
          <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12px] text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          className="w-full"
          loading={submitting}
          disabled={turnstileEnabled && !captchaToken}
        >
          Sign in
          <ArrowRight className="size-4" />
        </Button>
      </form>

      {/* Local convenience only. Production builds remove this shared-password
          prefill, so every deployment must use real per-user credentials. */}
      {import.meta.env.DEV ? (
        <button
          type="button"
          onClick={useDemo}
          className="mt-4 w-full rounded-xl border border-dashed border-line bg-panel/60 px-3.5 py-3 text-left text-[11px] leading-relaxed text-muted transition-colors hover:border-zinc-300 hover:text-ink"
        >
          <span className="font-semibold text-ink">Use the seeded local account</span>
          <br />
          maya@ellipse.dev · Password123!
        </button>
      ) : null}

      <p className="mt-6 text-center text-[10px] leading-relaxed text-subtle">
        By continuing, you agree to the Ellipse{' '}
        <button
          type="button"
          onClick={() => setLegalDoc('terms')}
          className="font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Terms
        </button>{' '}
        and{' '}
        <button
          type="button"
          onClick={() => setLegalDoc('privacy')}
          className="font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Privacy Policy
        </button>
        .
      </p>
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </AuthLayout>
  )
}
