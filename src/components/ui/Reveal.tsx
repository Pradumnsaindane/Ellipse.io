import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

gsap.registerPlugin(ScrollTrigger)

export function Reveal({
  children,
  className,
  delay = 0,
  y = 20,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const reduced = useReducedMotion()
  const scopeRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = scopeRef.current
    if (!element || reduced) return

    const context = gsap.context(() => {
      gsap.fromTo(
        element,
        { autoAlpha: 0, y: y + 6 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.72,
          delay: delay / 1000,
          ease: 'power3.out',
          clearProps: 'transform,visibility',
          scrollTrigger: {
            trigger: element,
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        },
      )

      element.querySelectorAll<HTMLElement>('[data-gsap-media]').forEach((item) => {
        gsap.fromTo(
          item,
          { scale: 1.06, yPercent: 2 },
          {
            scale: 1,
            yPercent: -2,
            ease: 'none',
            scrollTrigger: {
              trigger: element,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        )
      })

      element.querySelectorAll<HTMLElement>('[data-gsap-stagger]').forEach((group) => {
        const items = Array.from(group.children)
        if (items.length === 0) return
        gsap.fromTo(
          items,
          { autoAlpha: 0, y: 10, scale: 0.94 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            stagger: 0.035,
            delay: delay / 1000 + 0.12,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: group,
              start: 'top 82%',
              once: true,
            },
          },
        )
      })
    }, element)

    return () => context.revert()
  }, [delay, reduced, y])

  return (
    <div ref={scopeRef} className={cn(className)}>
      {children}
    </div>
  )
}
