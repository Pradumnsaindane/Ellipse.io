import { ArrowRight, BadgeCheck, HelpCircle, Minus, Plus, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/lib/cn'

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
      'Any signed-in member of the ecosystem can record a commitment or send a help request. Commitments are recorded with the founder and appear on the startup profile. Offering help is just as valuable: mentorship, introductions, hiring, and customer intros all start the same way.',
  },
  {
    question: 'What changes when I verify my email?',
    answer:
      'Verification proves you own the address on your account. It unlocks publishing, funding, and help requests, and it protects password recovery. You can explore Ellipse before verifying; the reminder banner links to a fresh verification email.',
  },
  {
    question: 'How do the annual plans work?',
    answer:
      'Starter is $199 per year and covers the core profile, discovery, and basic analytics. Advanced is $999 per year and adds deeper analytics, AI-powered tools, customization, and premium placement. Prices are annual, never monthly. Online subscription checkout is not connected on this deployment yet, so selecting a plan starts your account without charging you.',
  },
  {
    question: 'Can I connect a custom domain?',
    answer:
      'Custom domain support is planned for the Advanced plan. The product is designed to show real DNS instructions and verification status; until the domain service is connected, Ellipse never reports a domain as verified.',
  },
  {
    question: 'How is my data handled?',
    answer:
      'Your account is protected by hashed passwords, server-side sessions, CSRF and origin checks, rate limits, and ownership checks. Public startup profiles only show the information you choose to publish; private founder details and confidential financials stay out of the public view.',
  },
]

export function FaqSection() {
  const [open, setOpen] = useState(0)

  return (
    <section id="faq" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal>
        <div className="rounded-[26px] border border-line bg-[#f7f7f8] p-6 sm:p-10 lg:p-12">
          <div className="grid gap-9 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
            <div>
              <span className="grid size-12 place-items-center rounded-[15px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
                <HelpCircle className="size-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <h2 className="mt-6 max-w-[360px] text-[30px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[38px]">
                Check Frequently Asked Questions
              </h2>
              <p className="mt-4 max-w-[360px] text-[13px] leading-[1.8] text-muted">
                Everything you need to know before publishing your startup, backing a team, or
                choosing a plan.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-medium text-muted">
                  <ShieldCheck className="size-3.5 text-emerald-600" />
                  Secure by default
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-medium text-muted">
                  <BadgeCheck className="size-3.5 text-brand" />
                  Verified founders
                </span>
              </div>
              <Link
                to="/explore"
                className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:underline"
              >
                See the ecosystem for yourself <ArrowRight className="size-3.5" />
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
                          <Minus className="size-3.5" strokeWidth={1.8} />
                        ) : (
                          <Plus className="size-3.5" strokeWidth={1.8} />
                        )}
                      </span>
                    </button>
                    <div
                      className={cn(
                        'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none',
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-[560px] pb-5 pr-8 text-[12.5px] leading-[1.8] text-muted">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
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
