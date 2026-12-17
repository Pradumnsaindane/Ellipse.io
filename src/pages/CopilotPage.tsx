import {
  ArrowRight,
  BarChart3,
  Check,
  CircleDollarSign,
  HeartHandshake,
  LockKeyhole,
  MessageSquare,
  PlugZap,
  Send,
  Sparkles,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'
import { usePageTitle } from '@/hooks/usePageTitle'

const prompts = [
  'Where should we focus this month?',
  'Are we ready for the next investor conversation?',
  'What is our biggest growth risk?',
  'Which backers should we follow up with?',
]

const contextSources = [
  {
    icon: CircleDollarSign,
    title: 'Funding and backers',
    copy: 'Commitments, momentum, and the investors already in your corner.',
  },
  {
    icon: HeartHandshake,
    title: 'Help requests',
    copy: 'Offers of mentorship, introductions, hiring, and customer access.',
  },
  {
    icon: BarChart3,
    title: 'Workspace analytics',
    copy: 'The funding, profile, and activity signals already visible in your dashboard.',
  },
]

const boundaries = [
  'No model provider is connected on this deployment.',
  'Prompts stay in your browser and are never sent to a server.',
  'No answers are generated, cached, or presented as real analysis.',
]

export default function CopilotPage() {
  usePageTitle('Copilot preview')
  const reduced = useReducedMotion()
  const [draft, setDraft] = useState('')

  const choosePrompt = (prompt: string) => setDraft(prompt)

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page py-10 sm:py-14">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Sparkles className="size-3 text-brand" />
            Copilot preview
          </span>
          <h1 className="mt-5 text-balance text-[40px] font-semibold leading-[1.03] tracking-[-0.05em] sm:text-[56px]">
            Your workspace, with a second brain.
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-[14px] leading-[1.8] text-muted sm:text-[15px]">
            Ellipse Copilot is designed to turn your funding, backer, help, and profile signals into
            a short list of moves worth considering. The interface is ready; the model integration
            is not.
          </p>
          <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-[10px] font-semibold text-amber-900">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Preview only · no model connected
          </div>
        </motion.div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-[10px] bg-amber-50 text-amber-700">
                  <PlugZap className="size-4" strokeWidth={1.8} />
                </span>
                <h2 className="text-[13px] font-semibold">Integration status</h2>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-muted">
                The Copilot surface is built as a frontend preview. A production deployment needs a
                server-side provider connection, a workspace snapshot, and an audit trail before any
                prompt can be answered.
              </p>
              <div className="mt-4 space-y-2">
                {boundaries.map((item) => (
                  <p key={item} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
                    {item}
                  </p>
                ))}
              </div>
              <div className="mt-4 flex items-start gap-2 rounded-[12px] bg-panel px-3 py-2.5">
                <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-subtle" />
                <p className="text-[10px] leading-relaxed text-subtle">
                  The intended boundary is a server route that reads a signed-in workspace, applies
                  provider rate limits, and logs every request. No such route exists yet.
                </p>
              </div>
            </div>

            <div className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
              <h2 className="text-[13px] font-semibold">What Copilot will read</h2>
              <div className="mt-4 space-y-3">
                {contextSources.map((source) => (
                  <div key={source.title} className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-panel">
                      <source.icon className="size-3.5 text-brand" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold">{source.title}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{source.copy}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                to="/dashboard"
                className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:underline"
              >
                See the live workspace signals <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_30px_80px_-55px_rgba(9,9,11,0.45)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-[9px] bg-ink text-white">
                    <Sparkles className="size-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold">Ellipse Copilot</p>
                    <p className="text-[9px] text-subtle">Workspace-aware · interface preview</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[8px] font-semibold text-amber-900">
                  <span className="size-1.5 rounded-full bg-amber-500" /> Not connected
                </span>
              </div>

              <div className="min-h-[360px] bg-[#fafafa] p-4 sm:p-5">
                <div className="flex items-start gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-white">
                    <Sparkles className="size-3.5" />
                  </span>
                  <div className="max-w-[92%] rounded-[14px] rounded-tl-[4px] border border-line bg-white px-3.5 py-3">
                    <p className="text-[11px] font-semibold text-ink">Copilot isn&rsquo;t live yet.</p>
                    <p className="mt-1.5 text-[11px] leading-[1.7] text-muted">
                      This is the conversation surface, not a simulated answer. Choose a suggested
                      prompt to see how the composer behaves. Sending is disabled until a model
                      provider is connected.
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-subtle">
                    Suggested prompts
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => choosePrompt(prompt)}
                        className="rounded-full border border-line bg-white px-2.5 py-1.5 text-left text-[9px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-[14px] border border-dashed border-line bg-white/70 p-3.5">
                  <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    <MessageSquare className="size-3 text-brand" />
                    Draft
                  </div>
                  <p className="mt-2 min-h-[38px] whitespace-pre-wrap text-[11px] leading-relaxed text-muted">
                    {draft || 'Your prompt will appear here before anything is sent.'}
                  </p>
                </div>
              </div>

              <div className="border-t border-line p-4 sm:p-5">
                <label htmlFor="copilot-draft" className="sr-only">
                  Draft a Copilot prompt
                </label>
                <div className="flex items-end gap-2">
                  <textarea
                    id="copilot-draft"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    rows={2}
                    placeholder="Ask about funding, growth, backers, or the next move…"
                    aria-describedby="copilot-boundary"
                    className="min-h-[46px] flex-1 resize-none rounded-[12px] border border-line bg-white px-3 py-2.5 text-[11px] leading-relaxed text-ink outline-none transition-colors placeholder:text-subtle focus:border-zinc-300"
                  />
                  <Button type="button" size="sm" className="h-[46px]" disabled>
                    <Send className="size-3.5" />
                    Send
                  </Button>
                </div>
                <p id="copilot-boundary" className="mt-2.5 text-[9px] leading-relaxed text-subtle">
                  Sending is disabled. This preview never contacts a model provider and never
                  presents generated text as a real answer.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line bg-panel/50 px-4 py-3">
              <p className="text-[10px] leading-relaxed text-muted">
                Advanced plan positioning includes AI tools when the integration ships.
              </p>
              <Link
                to="/#pricing"
                className={cn(buttonStyles({ variant: 'ghost', size: 'sm' }), 'h-8')}
              >
                View plans <ArrowRight className="size-3" />
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
      <SiteFooter ticker={false} />
    </div>
  )
}
