import { Calendar, ChevronRight, Megaphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'

const articles = [
  {
    slug: 'starting-career-in-web-design',
    title: 'Why Context Beats Cold Outreach in Seed Rounds',
    date: 'January 8, 2026',
  },
  {
    slug: 'landing-page-that-performs',
    title: 'Designing a Startup Profile Investors Actually Read',
    date: 'January 6, 2026',
  },
  {
    slug: 'designers-prepare-for-future',
    title: 'From First Commitment to Repeatable Momentum',
    date: 'October 28, 2025',
  },
]

export function LatestUpdatesSection() {
  return (
    <section id="updates" className="container-page pt-24 sm:pt-32">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <Megaphone className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-[34px] font-semibold leading-[1.1] tracking-[-0.045em] sm:text-[44px] lg:text-[50px]">
          Latest Updates
        </h2>
        <p className="mt-4 max-w-xl text-[14px] text-muted sm:text-[15px]">
          Practical notes from founders, backers, and the Ellipse team on building in public
        </p>
        <Link to="/blog" className="mt-5">
          <Button size="sm" className="h-10 pl-4 pr-3">
            Check Blog
            <ChevronRight className="size-3.5" />
          </Button>
        </Link>
      </Reveal>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        {articles.map((article, index) => (
          <Reveal key={article.title} delay={index * 70}>
            <article className="card-interactive group flex h-full min-h-[190px] flex-col justify-between rounded-[20px] border border-line bg-white p-6">
              <h3 className="max-w-[260px] text-[19px] font-semibold leading-[1.25] tracking-[-0.03em]">
                {article.title}
              </h3>
              <div className="mt-8 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[11px] text-muted">
                  <Calendar className="size-3.5" strokeWidth={1.7} />
                  {article.date}
                </span>
                <Link
                  to={`/blog?article=${encodeURIComponent(article.slug)}`}
                  className="inline-flex items-center gap-1 rounded-full bg-panel px-3 py-1.5 text-[10px] font-semibold text-ink transition-colors group-hover:bg-panel-2"
                >
                  Read more
                  <ChevronRight className="size-3" />
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
