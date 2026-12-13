import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  Mail,
  PanelsTopLeft,
  Settings2,
  Sparkles,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'

const tools: Array<{
  icon: LucideIcon
  title: string
  copy: string
  badge?: string
}> = [
  {
    icon: Mail,
    title: 'Product Developers',
    copy: 'Each feature is built to help your product succeed and grow with ease.',
  },
  {
    icon: PanelsTopLeft,
    title: 'Flexible Solutions',
    copy: 'Designed to support evolving teams with scalable and smart features.',
    badge: 'Popular',
  },
  {
    icon: FileText,
    title: 'Scalable Apps',
    copy: 'Infrastructure tailored to grow with your team and business goals.',
    badge: 'New',
  },
]

export function SmartToolsSection() {
  return (
    <section className="container-page pt-28 sm:pt-36">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <Sparkles className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 max-w-2xl text-[34px] font-semibold leading-[1.1] sm:text-[44px] lg:text-[50px]">
          Simplify Your Workflow with Smart Tools
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Manage tasks, projects, and goals seamlessly — wherever you are, whenever you need.
        </p>
      </Reveal>

      <div className="mt-11 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool, index) => (
          <Reveal key={tool.title} delay={index * 70}>
            <div className="relative h-full min-h-[260px] rounded-[25px] bg-[#f4f4f5] p-7 sm:p-8">
              {tool.badge ? (
                <span
                  className={`absolute right-6 top-6 rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                    tool.badge === 'Popular'
                      ? 'bg-ink text-white'
                      : 'border border-line bg-white text-ink'
                  }`}
                >
                  {tool.badge}
                </span>
              ) : null}
              <span className="grid size-12 place-items-center rounded-[14px] border border-line bg-white shadow-[0_2px_10px_-6px_rgba(9,9,11,0.25)]">
                <tool.icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3 className="mt-16 text-lg font-semibold">{tool.title}</h3>
              <p className="mt-2 max-w-[280px] text-[13px] leading-relaxed text-muted">
                {tool.copy}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={120}>
        <div className="mt-5 flex flex-col gap-4 rounded-[20px] border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-[13px] border border-line bg-white">
              <Settings2 className="size-4" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold">New Insights</h3>
              <p className="mt-0.5 text-[13px] text-muted">
                From launch to scale, we provide tools that drive real performance.
              </p>
            </div>
          </div>
          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-panel px-4 py-2.5 text-[11px] font-semibold text-ink transition-colors hover:bg-panel-2 sm:self-auto"
          >
            Try for Free
            <ChevronRight className="size-3" />
          </Link>
        </div>
      </Reveal>

      <Reveal delay={150}>
        <div className="mt-10 flex justify-center">
          <Link
            to="/explore"
            className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-subtle transition-colors hover:text-ink"
          >
            See how founders use Ellipse
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
