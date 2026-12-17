import {
  ArrowRight,
  BarChart3,
  CircleDollarSign,
  Compass,
  LineChart,
  Sparkles,
  Target,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

const tools = [
  {
    icon: LineChart,
    title: 'Growth signals',
    copy: 'Which lever is actually moving retention, activation, or revenue.',
  },
  {
    icon: CircleDollarSign,
    title: 'Funding readiness',
    copy: 'What to fix before the next investor conversation.',
  },
  {
    icon: Compass,
    title: 'Market context',
    copy: 'The category, the competition, and the story that differentiates you.',
  },
  {
    icon: Target,
    title: 'Next best action',
    copy: 'A short list of moves grounded in your workspace, not generic advice.',
  },
]

const prompts: Array<{ question: string; answer: string[] }> = [
  {
    question: 'Where should we focus this month?',
    answer: [
      'PulseCare is 12% to goal. A traction update is the highest-leverage next step.',
      'Three backers came from founder intros. Ask for two more warm paths.',
      'Help requests answered within 48h get 2.3× more repeat offers.',
    ],
  },
  {
    question: 'Are we ready for the next round?',
    answer: [
      'Your profile covers the problem, model, and traction. Add one customer proof point.',
      'Funding progress is the weakest signal at 35%. A milestone update would strengthen it.',
      'Investor interest is concentrated in climate and AI. Lead with the category fit.',
    ],
  },
  {
    question: 'What is our biggest growth risk?',
    answer: [
      'Acquisition depends on founder intros (42%). One repeatable channel would reduce risk.',
      'Activation is trending up, but week-two retention is flat.',
      'The next experiment should test onboarding, not another top-of-funnel channel.',
    ],
  },
]

export function AiToolsSection() {
  const [activePrompt, setActivePrompt] = useState(0)
  const reduced = useReducedMotion()
  const prompt = prompts[activePrompt]

  return (
    <section id="copilot" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <div className="grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Sparkles className="size-3 text-brand" />
            Business copilot
          </span>
          <h2 className="mt-4 max-w-[460px] text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
            An operator&rsquo;s copilot, grounded in your workspace.
          </h2>
          <p className="mt-4 max-w-[480px] text-[14px] leading-[1.8] text-muted sm:text-[15px]">
            Ellipse turns the signals you already have — funding momentum, backer activity, help
            requests, and growth — into a short list of moves worth considering.
          </p>

          <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
            {tools.map((tool) => (
              <div
                key={tool.title}
                className="rounded-[16px] border border-line bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_16px_40px_-30px_rgba(9,9,11,0.35)]"
              >
                <tool.icon className="size-4 text-brand" strokeWidth={1.8} />
                <h3 className="mt-3 text-[12px] font-semibold">{tool.title}</h3>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{tool.copy}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/copilot" className={buttonStyles({ size: 'sm', className: 'h-10' })}>
              Open Copilot analyzer <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/dashboard"
              className="text-[10px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              See live workspace signals
            </Link>
            <span className="w-full text-[10px] leading-relaxed text-subtle">
              Deterministic workspace diagnostics run locally; connect an AI provider for generative chat.
            </span>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_30px_70px_-50px_rgba(9,9,11,0.35)]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-[9px] bg-ink text-white">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold">Ellipse Copilot</p>
                  <p className="text-[9px] text-subtle">Workspace-aware · illustrative preview</p>
                </div>
              </div>
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[8px] font-semibold text-brand">
                Preview
              </span>
            </div>

            <div className="space-y-3 bg-[#fafafa] p-4 sm:p-5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={prompt.question}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-3"
                >
                  <div className="ml-auto max-w-[85%] rounded-[14px] rounded-br-[4px] bg-ink px-3.5 py-2.5 text-[11px] leading-relaxed text-white">
                    {prompt.question}
                  </div>
                  <div className="max-w-[92%] rounded-[14px] rounded-bl-[4px] border border-line bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-subtle">
                      <BarChart3 className="size-3 text-brand" />
                      From your workspace
                    </div>
                    <div className="mt-2.5 space-y-2">
                      {prompt.answer.map((line, index) => (
                        <div key={line} className="flex gap-2">
                          <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-brand-soft text-[8px] font-bold text-brand">
                            {index + 1}
                          </span>
                          <p className="text-[10.5px] leading-[1.65] text-muted">{line}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {prompts.map((item, index) => (
                  <button
                    key={item.question}
                    type="button"
                    onClick={() => setActivePrompt(index)}
                    className={cn(
                      'rounded-full border px-2.5 py-1.5 text-[9px] font-medium transition-colors',
                      index === activePrompt
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-muted hover:border-zinc-300 hover:text-ink',
                    )}
                  >
                    {item.question}
                  </button>
                ))}
              </div>

              <p className="text-[8.5px] leading-relaxed text-subtle">
                Sample answers illustrate a seeded workspace. Open Copilot to run real diagnostics on
                your own startup records.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
