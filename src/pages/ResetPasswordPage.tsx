import { ArrowRight, LockKeyhole } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'

export default function ResetPasswordPage() {
  usePageTitle('Choose a new password')
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!token) {
      setError('This reset link is missing its token. Request a new one.')
      return
    }
    if (password !== confirm) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await api.resetPassword(token, password)
      // The server revoked every session, so clear the local auth state too.
      await refresh()
      toast.success('Password updated. Sign in with your new password.')
      navigate('/login?reset=1', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset your password.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <AuthLayout
        title="Link not valid"
        subtitle="This password reset link is incomplete or malformed."
        footer={
          <p className="text-center text-[12px] text-muted">
            <Link to="/forgot-password" className="font-semibold text-ink hover:underline">
              Request a new reset link
            </Link>
          </p>
        }
      >
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-[13px] leading-relaxed text-red-700">
          Reset links are single-use and expire after 30 minutes.
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="This will sign out every other session on your account."
      footer={
        <p className="text-center text-[12px] text-muted">
          <Link to="/login" className="font-semibold text-ink hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="New password" htmlFor="password" hint="At least 12 characters." required>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a new password"
              className="pl-10"
              minLength={12}
              maxLength={128}
              required
            />
          </div>
        </Field>
        <Field label="Confirm password" htmlFor="confirm" required>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              placeholder="Repeat the new password"
              className="pl-10"
              minLength={12}
              maxLength={128}
              required
            />
          </div>
        </Field>

        {error ? (
          <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12px] text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="w-full" loading={submitting}>
          Update password
          <ArrowRight className="size-4" />
        </Button>
      </form>
    </AuthLayout>
  )
}
