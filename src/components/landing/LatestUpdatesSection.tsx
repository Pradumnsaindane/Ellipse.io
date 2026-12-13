import { Calendar, ChevronRight, Newspaper } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'

const articles = [
  { title: 'Starting and Growing a Career in Web Design', date: 'January 8, 2026' },
  { title: 'Create a Landing Page That Performs Great', date: 'January 6, 2026' },
  { title: 'How Can Designers Prepare for the Future?', date: 'October 28, 2025' },
]

export function LatestUpdatesSection() {
  return (
    <section id="updates" className="container-page pt-28 sm:pt-36">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <Newspaper className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-[34px] font-semibold leading-[1.1] sm:text-[44px] lg:text-[50px]">
          Latest Updates
        </h2>
        <p className="mt-4 text-[14px] text-muted sm:text-[15px]">
          Work faster and smarter with an interface built for focus, speed, and flexibility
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
            <article className="group flex h-full min-h-[190px] flex-col justify-between rounded-[20px] border border-line bg-white p-6 transition-colors hover:border-zinc-300">
              <h3 className="max-w-[260px] text-[19px] font-semibold leading-[1.25] tracking-[-0.03em]">
                {article.title}
              </h3>
              <div className="mt-8 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[11px] text-muted">
                  <Calendar className="size-3.5" strokeWidth={1.7} />
                  {article.date}
                </span>
                <Link
                  to="/blog"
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
