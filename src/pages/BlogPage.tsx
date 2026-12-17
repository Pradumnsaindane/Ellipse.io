import { ArrowUpRight, CalendarDays, Clock, Mail, Newspaper } from 'lucide-react'
import { useState } from 'react'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { usePageTitle } from '@/hooks/usePageTitle'
import { toast } from 'sonner'

interface Article {
  title: string
  date: string
  readTime: string
  category: string
  excerpt: string
  body: string[]
}

const articles: Article[] = [
  {
    title: 'Starting and Growing a Career in Web Design',
    date: 'January 8, 2026',
    readTime: '6 min read',
    category: 'Craft',
    excerpt:
      'The path into design is rarely linear. Here is how to build a body of work that compounds, even while you are still learning.',
    body: [
      'The most common mistake early-career designers make is waiting for permission. They wait for a course to end, a portfolio to feel perfect, or someone to call them a designer. The people who grow fastest start shipping small things in public and asking for specific feedback.',
      'Build three kinds of projects: one that shows taste, one that shows systems thinking, and one that shows you can ship under constraints. Together they tell a fuller story than ten dribbble shots ever will.',
      'Finally, treat your career like a product. Talk to people who are one or two steps ahead of you, write down what you learn, and revisit your positioning every six months. Growth is a loop, not a ladder.',
    ],
  },
  {
    title: 'Create a Landing Page That Performs Great',
    date: 'January 6, 2026',
    readTime: '8 min read',
    category: 'Growth',
    excerpt:
      'A landing page has one job: help the right person take the next step. Everything else is decoration. Here is the framework we use at Ellipse.',
    body: [
      'Start with the promise. A visitor should understand what you do, who it is for, and why it matters within five seconds. If the headline needs a paragraph of explanation, it is not a headline yet.',
      'Then earn the scroll. Use the next screen to show the product, the outcome, or a customer story. Specificity beats adjectives: “cut onboarding from three weeks to four days” is stronger than “built for modern teams.”',
      'Finally, remove friction. One primary action, a short form, and a clear next step. Measure the drop-off at each stage, and fix the biggest leak before you redesign the page.',
    ],
  },
  {
    title: 'How Can Designers Prepare for the Future?',
    date: 'October 28, 2025',
    readTime: '5 min read',
    category: 'Perspective',
    excerpt:
      'Tools will change. Taste, judgment, and the ability to frame a problem will not. The designers who thrive will be the ones who stay curious.',
    body: [
      'Every new tool creates a temporary advantage. The durable advantage is knowing what to make and why. As generation gets cheaper, editing, prioritization, and product judgment become more valuable, not less.',
      'Learn to work with messy inputs. The best design work starts before the brief exists, when someone notices a pattern in support tickets or a workaround in a spreadsheet.',
      'Keep a small practice outside of client work. A side project, a writing habit, or a weekly critique group keeps your eye sharp and your references broad. The future belongs to designers who are still learning on purpose.',
    ],
  },
]

export default function BlogPage() {
  usePageTitle('Latest updates')
  const [active, setActive] = useState<Article | null>(null)
  const [email, setEmail] = useState('')

  const subscribe = (event: React.FormEvent) => {
    event.preventDefault()
    toast.info('Newsletter signup is not connected yet.', {
      description: 'No email address was saved or sent to a mailing provider.',
    })
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main>
        <section className="border-b border-line">
          <div className="container-page py-14 sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold">
              <Newspaper className="size-3.5" />
              The Ellipse journal
            </span>
            <h1 className="mt-5 max-w-2xl text-[38px] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[54px]">
              Notes on building, design, and the work between
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
              Short, practical essays from the Ellipse team and the founders in our network.
            </p>
          </div>
        </section>

        <section className="container-page py-10 sm:py-14">
          <div className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="space-y-4">
              {articles.map((article) => (
                <article
                  key={article.title}
                  className="group rounded-[22px] border border-line bg-white p-6 transition-colors hover:border-zinc-300 sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="panel" className="text-[9px]">
                      {article.category}
                    </Badge>
                    <span className="flex items-center gap-1 text-[10px] text-subtle">
                      <CalendarDays className="size-3" />
                      {article.date}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-subtle">
                      <Clock className="size-3" />
                      {article.readTime}
                    </span>
                  </div>
                  <h2 className="mt-3 max-w-xl text-[24px] font-semibold tracking-[-0.03em] sm:text-[28px]">
                    {article.title}
                  </h2>
                  <p className="mt-2 max-w-2xl text-[13px] leading-[1.8] text-muted">
                    {article.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActive(article)}
                    className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:underline"
                  >
                    Read the essay <ArrowUpRight className="size-3.5" />
                  </button>
                </article>
              ))}
            </div>

            <aside className="space-y-4">
              <div className="rounded-[22px] bg-[#f4f4f5] p-6">
                <Mail className="size-5" />
                <h2 className="mt-4 text-xl font-semibold">One thoughtful email a month</h2>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  Product notes, founder stories, and the occasional strong opinion. Mailing signup
                  is awaiting a provider connection.
                </p>
                <form onSubmit={subscribe} className="mt-4 space-y-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    aria-label="Email address"
                    required
                    className="bg-white"
                  />
                  <Button type="submit" className="w-full" size="sm">
                    Subscribe
                  </Button>
                </form>
              </div>

              <div className="rounded-[22px] border border-line p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle">
                  From the community
                </p>
                <h2 className="mt-3 text-lg font-semibold">Read what founders are building</h2>
                <p className="mt-1.5 text-[12px] text-muted">
                  Every profile on Ellipse is a working story in progress.
                </p>
                <a
                  href="/explore"
                  className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'mt-4' })}
                >
                  Explore startups
                </a>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter ticker={false} />

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.title ?? ''}
        description={active ? `${active.category} · ${active.date} · ${active.readTime}` : undefined}
        size="lg"
      >
        <div className="space-y-4">
          {active?.body.map((paragraph) => (
            <p key={paragraph} className="text-[13px] leading-[1.9] text-muted">
              {paragraph}
            </p>
          ))}
          <div className="border-t border-line pt-4 text-[10px] text-subtle">
            Written by the Ellipse editorial team.
          </div>
        </div>
      </Modal>
    </div>
  )
}
