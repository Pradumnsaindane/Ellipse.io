import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Page not found')

  return (
    <div className="grid min-h-screen place-items-center bg-white px-6">
      <div className="max-w-md text-center">
        <Logo className="justify-center" />
        <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.2em] text-subtle">
          Error 404
        </p>
        <h1 className="mt-3 text-[38px] font-semibold leading-[1.05] tracking-[-0.045em]">
          This page hasn&rsquo;t been built yet
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          The link may be broken, or the page may have moved. Let&rsquo;s get you back to something
          useful.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="size-4" />
              Home
            </Button>
          </Link>
          <Link to="/explore">
            <Button>
              <Compass className="size-4" />
              Explore startups
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
