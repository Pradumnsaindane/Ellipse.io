import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { PageSpinner } from '@/components/ui/Skeleton'
import { TurnstileWidget, turnstileEnabled } from '@/components/ui/Turnstile'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuth } from '@/lib/auth-context'
import { safeNextPath } from '@/lib/redirect'

export default function SignupPage() {
  usePageTitle('Create an account')
  const { register, user, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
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
    if (!accepted) {
      setError('Please accept the terms to create an account.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const user = await register(name, email, password, captchaToken ?? undefined)
      toast.success(
        `Welcome to Ellipse, ${user.name.split(' ')[0]}. Check your inbox to verify your email.`,
      )
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.')
      resetCaptcha()
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <PageSpinner />
      </div>
    )
  }

  // Accounts are unnecessary in demo mode; the API already signed the visitor in.
  if (user) {
    return <Navigate to={next} replace />
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Publish your startup, share your story, and meet the people who can help you grow."
      footer={
        <p className="text-center text-[12px] text-muted">
          Already have an account?{' '}
          <Link
            to={`/login${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-ink hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" htmlFor="name" required>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className="pl-10"
              required
            />
          </div>
        </Field>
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
        <Field label="Password" htmlFor="password" hint="At least 12 characters." required>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a password"
              className="pl-10"
              minLength={12}
              maxLength={128}
              required
            />
          </div>
        </Field>

        <label className="flex items-start gap-2.5 text-[11px] leading-relaxed text-muted">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            className="mt-0.5 size-3.5 rounded border-line accent-ink"
          />
          <span>
            I agree to the <span className="font-semibold text-ink">Terms</span> and{' '}
            <span className="font-semibold text-ink">Privacy Policy</span>, and I&rsquo;m ready to
            build in public.
          </span>
        </label>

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
          Create account
          <ArrowRight className="size-4" />
        </Button>
        <p className="text-center text-[10px] leading-relaxed text-subtle">
          We&rsquo;ll email you a verification link. You can explore immediately; publishing,
          funding, and help requests unlock after verification.
        </p>
      </form>
    </AuthLayout>
  )
}
