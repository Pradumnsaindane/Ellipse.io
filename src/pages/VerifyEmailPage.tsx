import { BadgeCheck, Loader2, MailWarning, ShieldCheck, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

type State = 'ready' | 'verifying' | 'success' | 'error'

export default function VerifyEmailPage() {
  usePageTitle('Verify your email')
  const [params] = useSearchParams()
  const token = params.get('token')
  const { user, refresh, resendVerification, emailVerificationRequired } = useAuth()
  // Verification is a deliberate POST, never an effect. Corporate mail
  // scanners prefetch links and can execute page scripts; a scanner must not
  // be able to consume this single-use token before the person clicks.
  const [state, setState] = useState<State>(token ? 'ready' : 'error')
  const [error, setError] = useState<string | null>(
    token ? null : 'This verification link is missing its token. Open the link from your inbox again.',
  )
  const [resending, setResending] = useState(false)

  const handleVerify = async () => {
    if (!token) return
    setState('verifying')
    setError(null)
    try {
      await api.verifyEmail(token)
      await refresh()
      setState('success')
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'Could not verify this link.')
    }
  }

  const handleResend = async () => {
    setResending(true)
    try {
      await resendVerification()
      toast.success('Verification email sent. Check your inbox.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send the email.')
    } finally {
      setResending(false)
    }
  }

  if (state === 'success') {
    return (
      <AuthLayout
        title="Email verified"
        subtitle="Your account can now publish startups, record funding commitments, and request help."
      >
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <BadgeCheck className="size-7 text-emerald-700" />
          <p className="mt-3 text-[13px] leading-relaxed text-emerald-900">
            You&rsquo;re all set{user ? `, ${user.name.split(' ')[0]}` : ''}. Every session on your
            account reflects the verified status.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={user ? '/dashboard' : '/login?verified=1'}
              className={buttonStyles({ size: 'sm' })}
            >
              {user ? 'Open dashboard' : 'Sign in'}
            </Link>
            <Link to="/explore" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
              Explore startups
            </Link>
          </div>
        </div>
      </AuthLayout>
    )
  }

  if (state === 'verifying') {
    return (
      <AuthLayout
        title="Verifying your email"
        subtitle="This takes a second. The link can only be used once."
      >
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel/60 p-5 text-[13px] text-muted">
          <Loader2 className="size-5 animate-spin text-ink" />
          Checking your verification link…
        </div>
      </AuthLayout>
    )
  }

  if (state === 'error') {
    return (
      <AuthLayout
        title="This link did not work"
        subtitle="Verification links expire after 24 hours and stop working after the first use."
        footer={
          <p className="text-center text-[12px] text-muted">
            <Link to="/login" className="font-semibold text-ink hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <XCircle className="size-6 text-red-700" />
          <p className="mt-3 text-[13px] leading-relaxed text-red-700">
            {error ?? 'This verification link is invalid or has expired.'}
          </p>
        </div>

        {user && !user.emailVerified ? (
          <div className="mt-4 rounded-2xl border border-line bg-white p-4">
            <p className="flex items-center gap-2 text-[12px] font-medium text-ink">
              <MailWarning className="size-4 text-amber-600" />
              Need a new link?
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-3 w-full"
              loading={resending}
              onClick={handleResend}
            >
              Resend verification email
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-center text-[11px] leading-relaxed text-subtle">
            <Link to="/login" className="font-medium text-ink hover:underline">
              Sign in
            </Link>{' '}
            and use the banner at the top of the page to resend the verification email.
          </p>
        )}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Confirm your email"
      subtitle={
        emailVerificationRequired
          ? 'One click confirms this address and unlocks publishing, funding, and help requests.'
          : 'One click confirms this address. You can already use Ellipse without verifying.'
      }
      footer={
        <p className="text-center text-[12px] text-muted">
          Wrong account?{' '}
          <Link to="/login" className="font-semibold text-ink hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <div className="rounded-2xl border border-line bg-panel/60 p-5">
        <ShieldCheck className="size-6 text-ink" />
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          This link is single-use and expires 24 hours after it was sent. If it has already expired,
          sign in and resend it from the banner at the top of the page.
        </p>
      </div>
      <Button type="button" className="mt-4 w-full" onClick={handleVerify}>
        Confirm email
        <BadgeCheck className="size-4" />
      </Button>
    </AuthLayout>
  )
}
