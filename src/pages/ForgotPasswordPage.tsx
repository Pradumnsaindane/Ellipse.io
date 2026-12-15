import { ArrowLeft, ArrowRight, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { TurnstileWidget, turnstileEnabled } from '@/components/ui/Turnstile'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'

export default function ForgotPasswordPage() {
  usePageTitle('Reset your password')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)

  const resetCaptcha = () => {
    setCaptchaToken(null)
    setCaptchaKey((value) => value + 1)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await api.forgotPassword(email, captchaToken ?? undefined)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reset email.')
      resetCaptcha()
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="If an Ellipse account exists for that address, a password reset link is on its way."
        footer={
          <p className="text-center text-[12px] text-muted">
            <Link to="/login" className="font-semibold text-ink hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        <div className="rounded-2xl border border-line bg-panel/60 p-5 text-[13px] leading-relaxed text-muted">
          The link expires in 30 minutes and can be used once. Check spam if it does not arrive
          within a few minutes.
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email on your account and we&rsquo;ll send a single-use reset link."
      footer={
        <p className="text-center text-[12px] text-muted">
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-ink hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
          Send reset link
          <ArrowRight className="size-4" />
        </Button>
      </form>

      <Link
        to="/login"
        className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        Back to sign in
      </Link>
    </AuthLayout>
  )
}
