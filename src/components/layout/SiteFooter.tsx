import { Camera, Globe2, Palette, Send, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

const COPYRIGHT_YEAR = new Date().getFullYear()

const footerLinks = [
  { label: 'Explore', to: '/explore' },
  { label: 'Blog', to: '/blog' },
  { label: 'Publish', to: '/publish' },
]

const socials = [
  { label: 'X', icon: Send },
  { label: 'Instagram', icon: Camera },
  { label: 'Dribbble', icon: Palette },
  { label: 'Website', icon: Globe2 },
]

export function SiteFooter({ ticker = true }: { ticker?: boolean }) {
  return (
    <footer className="pt-24 sm:pt-32">
      <div className="container-page">
        <div className="rounded-[22px] bg-[#f4f4f5] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <Logo />
              <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {footerLinks.map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="text-[12px] font-medium text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6 lg:flex-col lg:items-end lg:gap-2.5">
              <div className="flex items-center gap-1.5">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href="https://ellipse.example.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
                  >
                    <social.icon className="size-[15px]" strokeWidth={1.8} />
                  </a>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] text-subtle">
                <span>© {COPYRIGHT_YEAR} Ellipse. All rights reserved.</span>
                <Link to="/" className="hover:text-ink">
                  Privacy
                </Link>
                <Link to="/" className="hover:text-ink">
                  Terms
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {ticker ? (
        <div className="mt-9 overflow-hidden border-t border-line/70 pt-4">
          <div className="marquee-track flex w-max items-center" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, group) => (
              <div key={group} className="flex items-center gap-10 pr-10">
                <Smartphone className="size-[clamp(56px,7vw,92px)] text-zinc-200" strokeWidth={1} />
                <span className="font-display text-[clamp(64px,9.2vw,122px)] font-semibold leading-none tracking-[-0.06em] text-ink">
                  Create Apps
                </span>
                <Globe2
                  className="size-[clamp(56px,7vw,92px)] text-zinc-300"
                  strokeWidth={1.1}
                />
                <span className="ticker-stroke font-display text-[clamp(64px,9.2vw,122px)] font-semibold leading-none tracking-[-0.06em]">
                  Wow
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </footer>
  )
}
