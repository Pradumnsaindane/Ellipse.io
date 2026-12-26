import bannerPeople from '@/assets/landing/banner-people.jpg'
import carouselMain from '@/assets/landing/carousel-main.jpg'
import featureChart from '@/assets/landing/feature-chart.jpg'
import featureTransactions from '@/assets/landing/feature-transactions.jpg'

export interface MediaReelChapter {
  id: string
  timecode: string
  eyebrow: string
  title: string
  summary: string
  metricLabel: string
  metricValue: string
  image: string
  alt: string
  ctaLabel: string
  ctaTo: string
}

export const mediaReelChapters: MediaReelChapter[] = [
  {
    id: 'launch',
    timecode: '00:00 — 00:15',
    eyebrow: 'Chapter 01 · Founder launch',
    title: 'Publish a credible startup story in minutes.',
    summary:
      'Turn your pitch deck, traction notes, and funding target into a structured profile built for serious conversations.',
    metricLabel: 'Profile readiness',
    metricValue: '5 guided steps',
    image: carouselMain,
    alt: 'Founders collaborating around the Ellipse product workspace',
    ctaLabel: 'Publish your startup',
    ctaTo: '/publish',
  },
  {
    id: 'telemetry',
    timecode: '00:15 — 00:30',
    eyebrow: 'Chapter 02 · Growth telemetry',
    title: 'See funding momentum and backer trends cleanly.',
    summary:
      'Cumulative commitment curves, per-period deltas, and startup allocation breakdowns calculated directly from your records.',
    metricLabel: 'Analytics views',
    metricValue: '30d · 90d · 1y · All',
    image: featureChart,
    alt: 'Ellipse performance chart and currency analytics view',
    ctaLabel: 'Open dashboard',
    ctaTo: '/dashboard',
  },
  {
    id: 'transactions',
    timecode: '00:30 — 00:45',
    eyebrow: 'Chapter 03 · Capital & help flow',
    title: 'Track every investor commitment and help offer.',
    summary:
      'Structured offers of mentorship, partnerships, and customer introductions land alongside your round activity.',
    metricLabel: 'Transaction ledger',
    metricValue: 'Atomic & audited',
    image: featureTransactions,
    alt: 'Ellipse transactions and funding ledger presentation',
    ctaLabel: 'Explore startups',
    ctaTo: '/explore',
  },
  {
    id: 'network',
    timecode: '00:45 — 01:00',
    eyebrow: 'Chapter 04 · Ecosystem scale',
    title: 'Move faster with AI signals and custom domains.',
    summary:
      'Inspect workspace recommendations in Copilot and prepare custom domains under the Advanced plan.',
    metricLabel: 'Annual plans',
    metricValue: '$199 & $999 / yr',
    image: bannerPeople,
    alt: 'Founders reviewing their startup profile on Ellipse',
    ctaLabel: 'Explore Copilot',
    ctaTo: '/copilot',
  },
]
