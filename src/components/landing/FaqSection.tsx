import { BadgeCheck, CreditCard, Minus, Plus, Quote } from 'lucide-react'
import { useState } from 'react'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/lib/cn'

const faqs = [
  {
    question: 'How to create a beautiful website?',
    answer:
      'With Ellipse’s offerings, it’s effortless to build impactful, beautiful pages. Our top-notch digital solutions aim to simplify the process of designing, publishing, and growing your startup’s home on the web.',
  },
  {
    question: 'What type of services do you provide?',
    answer:
      'Ellipse combines startup discovery, company profiles, funding pledges, and help requests in one workspace. You can publish your business, share your story, and connect with the people who can move it forward.',
  },
  {
    question: 'Can I use all the available components?',
    answer:
      'Yes. Every plan includes the core profile, publishing, and discovery components. Premium adds advanced analytics, priority placement, and support for larger teams.',
  },
  {
    question: 'What’s included in my purchase?',
    answer:
      'You get a published startup profile, rich business details, funding progress, access to the Ellipse network, and the tools needed to manage investor and help requests.',
  },
  {
    question: 'Can I request custom solutions?',
    answer:
      'Absolutely. Tell us what your team needs through the contact form or a help request on your profile, and we will put together a custom plan.',
  },
]

export function FaqSection() {
  const [open, setOpen] = useState(0)

  return (
    <section className="container-page pt-28 sm:pt-36">
      <Reveal>
        <div className="rounded-[25px] bg-[#f4f4f5] p-7 sm:p-12 lg:p-16">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <span className="grid size-14 place-items-center rounded-[17px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
                <Quote className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h2 className="mt-7 max-w-[360px] text-[32px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[40px]">
                Check Frequently Asked Questions
              </h2>
              <p className="mt-5 max-w-[360px] text-[13px] leading-[1.8] text-muted sm:text-[14px]">
                Find quick answers to the most common questions about our theme, its features, and
                how it can help you create a stunning website effortlessly.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-medium">
                  <BadgeCheck className="size-4" strokeWidth={1.8} />
                  7 Days free trial
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-medium">
                  <CreditCard className="size-4" strokeWidth={1.8} />
                  No credit card
                </span>
              </div>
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
                      <span className="text-[14px] font-semibold sm:text-[15px]">
                        {faq.question}
                      </span>
                      <span className="grid size-7 shrink-0 place-items-center rounded-full text-muted">
                        {isOpen ? (
                          <Minus className="size-4" strokeWidth={1.7} />
                        ) : (
                          <Plus className="size-4" strokeWidth={1.7} />
                        )}
                      </span>
                    </button>
                    <div
                      className={cn(
                        'grid transition-[grid-template-rows] duration-300 ease-out',
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-[520px] pb-5 pr-8 text-[13px] leading-[1.8] text-muted">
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
