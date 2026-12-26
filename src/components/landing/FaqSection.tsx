import { ArrowRight, BadgeCheck, Plus, Quote, ShieldCheck, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'

const faqs = [
  {
    question: 'What is Ellipse?',
    answer:
      'Ellipse is a startup ecosystem and operating workspace. Founders publish a credible company profile, investors discover teams with context, and operators offer the specific help a startup needs to reach its next milestone.',
  },
  {
    question: 'How do I publish my startup?',
    answer:
      'Create an account, add your business details, traction, funding goal, and story, then publish. You can start in draft mode and share the profile only when it feels ready. Publishing, funding, and help requests require a verified email.',
  },
  {
    question: 'Who can fund a startup or offer help?',
    answer:
      'Any signed-in member of the ecosystem can record a commitment or send a help request. Commitments are recorded with the founder and appear on the startup profile. Offering help includes mentorship, introductions, hiring, and customer access.',
  },
  {
    question: 'How do the annual plans work?',
    answer:
      'Starter is $199 per year and covers the core profile, discovery, and basic analytics. Advanced is $999 per year and adds deeper analytics, AI business diagnostics, custom domain support, and premium placement. Online subscription checkout is not connected on this deployment yet, so selecting a plan saves your workspace preference without charging you.',
  },
  {
    question: 'Can I connect a custom domain?',
    answer:
      'Custom domain management is designed for the Advanced plan. You can configure and preview DNS instructions for your published startups in the Domains workspace; live DNS verification requires an active domain registrar worker.',
  },
  {
    question: 'How is my data handled?',
    answer:
      'Your account is protected by scrypt-hashed passwords, HttpOnly sessions, CSRF and origin checks, rate limits, and ownership checks. Draft startups remain private until you explicitly publish them.',
  },
]

export function FaqSection() {
  const [open, setOpen] = useState(0)
  const reduced = useReducedMotion()

  return (
    <section id="faq" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal>
        <div className="rounded-[26px] border border-line bg-[#f7f7f8] p-6 sm:p-10 lg:p-14">
          <div className="grid gap-9 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
            <div>
              <span className="grid size-12 place-items-center rounded-[15px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
                <Quote className="size-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <h2 className="mt-6 max-w-[360px] text-[30px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[38px]">
                Check Frequently Asked Questions
              </h2>
              <p className="mt-4 max-w-[360px] text-[13px] leading-[1.8] text-muted">
                Find quick answers to the most common questions about Ellipse, publishing your
                startup, annual plans, and how the workspace operates.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10px] font-semibold text-ink">
                  <BadgeCheck className="size-3.5 text-brand" />
                  $199/yr Starter
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10px] font-semibold text-ink">
                  <ShieldCheck className="size-3.5 text-emerald-600" />
                  No card to join
                </span>
              </div>
              <Link
                to="/explore"
                className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:underline"
              >
                Explore live startups <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="border-t border-line/80">
              {faqs.map((faq, index) => {
                const isOpen = open === index
                return (
                  <div key={faq.question} className="border-b border-line/80">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? -1 : index)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left"
                    >
                      <span className="text-[13.5px] font-semibold sm:text-[14.5px]">
                        {faq.question}
                      </span>
                      <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-white text-muted">
                        {isOpen ? (
                          <X className="size-3.5" strokeWidth={1.8} />
                        ) : (
                          <Plus className="size-3.5" strokeWidth={1.8} />
                        )}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          key="content"
                          initial={reduced ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={reduced ? undefined : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="max-w-[560px] pb-5 pr-8 text-[12.5px] leading-[1.8] text-muted">
                            {faq.answer}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
