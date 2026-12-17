import { titleCase } from '@/lib/format'
import type { Funding, HelpRequest, DashboardStartup } from '@/lib/types'

export type DateRange = '30d' | '90d' | '1y' | 'all'

export const RANGE_OPTIONS: Array<{ id: DateRange; label: string; days: number | null }> = [
  { id: '30d', label: '30 days', days: 30 },
  { id: '90d', label: '90 days', days: 90 },
  { id: '1y', label: '1 year', days: 365 },
  { id: 'all', label: 'All time', days: null },
]

export interface SeriesPoint {
  label: string
  value: number
  /** Amount added inside this bucket, used by the tooltip. */
  amount: number
  /** ISO date at the end of the bucket. */
  date: string
}

export interface FundingSeries {
  points: SeriesPoint[]
  total: number
  inRange: number
  count: number
  hasAny: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function bucketLabel(date: Date, range: DateRange): string {
  if (range === '30d' || range === '90d') {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
  }
  return new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date)
}

function fullLabel(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

/**
 * Builds a cumulative funding curve from real commitment rows.
 *
 * The baseline includes commitments that happened before the selected window,
 * so the line always represents the total raised — not just the portion inside
 * the window. Each point also carries the amount added in that bucket, which
 * the tooltip uses to separate "total" from "new this period".
 */
export function buildFundingSeries(
  funding: Funding[],
  range: DateRange,
  now = new Date(),
): FundingSeries {
  const rows = funding
    .map((row) => ({ ...row, timestamp: new Date(row.createdAt).getTime() }))
    .filter((row) => Number.isFinite(row.timestamp))
    .sort((left, right) => left.timestamp - right.timestamp)

  if (rows.length === 0) {
    return { points: [], total: 0, inRange: 0, count: 0, hasAny: false }
  }

  const option = RANGE_OPTIONS.find((item) => item.id === range) ?? RANGE_OPTIONS[1]
  const end = now.getTime()
  const windowStart =
    option.days === null
      ? startOfDay(new Date(rows[0].timestamp)).getTime()
      : startOfDay(new Date(end - option.days * DAY_MS)).getTime()
  const baseline = rows
    .filter((row) => row.timestamp < windowStart)
    .reduce((sum, row) => sum + row.amount, 0)
  const inRangeRows = rows.filter((row) => row.timestamp >= windowStart && row.timestamp <= end)
  const inRange = inRangeRows.reduce((sum, row) => sum + row.amount, 0)

  if (inRangeRows.length === 0) {
    // A quiet window still gets a truthful flat line at the current total.
    if (baseline > 0) {
      return {
        points: [
          {
            label: bucketLabel(new Date(windowStart), range),
            value: baseline,
            amount: 0,
            date: new Date(windowStart).toISOString(),
          },
          {
            label: bucketLabel(new Date(end), range),
            value: baseline,
            amount: 0,
            date: new Date(end).toISOString(),
          },
        ],
        total: baseline,
        inRange: 0,
        count: 0,
        hasAny: true,
      }
    }
    return {
      points: [],
      total: baseline,
      inRange: 0,
      count: 0,
      hasAny: true,
    }
  }

  // Keep the curve readable: at most 13 buckets regardless of the window.
  const span = Math.max(end - windowStart, DAY_MS)
  const bucketCount = option.days === null ? 12 : option.days <= 30 ? 10 : option.days <= 90 ? 13 : 12
  const step = span / bucketCount

  const points: SeriesPoint[] = []
  let running = baseline
  for (let index = 0; index < bucketCount; index += 1) {
    const bucketStart = windowStart + index * step
    const bucketEnd = index === bucketCount - 1 ? end : windowStart + (index + 1) * step
    const added = inRangeRows
      .filter((row) => row.timestamp >= bucketStart && row.timestamp < bucketEnd)
      .reduce((sum, row) => sum + row.amount, 0)
    if (index === bucketCount - 1) {
      // The final bucket always closes at "now", including same-instant rows.
      const remainder = inRangeRows
        .filter((row) => row.timestamp >= bucketStart && row.timestamp <= end)
        .reduce((sum, row) => sum + row.amount, 0)
      running = baseline + inRangeRows
        .filter((row) => row.timestamp < bucketStart)
        .reduce((sum, row) => sum + row.amount, 0)
      running += remainder
      points.push({
        label: bucketLabel(new Date(bucketEnd), range),
        value: running,
        amount: remainder,
        date: new Date(bucketEnd).toISOString(),
      })
      break
    }
    running += added
    points.push({
      label: bucketLabel(new Date(bucketEnd), range),
      value: running,
      amount: added,
      date: new Date(bucketEnd).toISOString(),
    })
  }

  return {
    points,
    total: baseline + inRange,
    inRange,
    count: inRangeRows.length,
    hasAny: true,
  }
}

/** Funding totals grouped by startup, for the allocation donut. */
export function buildFundingAllocation(items: Funding[]): Array<{ label: string; value: number }> {
  const totals = new Map<string, number>()
  for (const item of items) {
    totals.set(item.startupName, (totals.get(item.startupName) ?? 0) + item.amount)
  }
  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value)
}

/** Help request counts grouped by kind, for the activity bars. */
export function buildHelpMix(items: HelpRequest[]): Array<{ label: string; value: number }> {
  const totals = new Map<string, number>()
  for (const item of items) {
    const label = titleCase(item.kind)
    totals.set(label, (totals.get(label) ?? 0) + 1)
  }
  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value)
}

export function filterHelpRequests(
  items: HelpRequest[],
  range: DateRange,
  now = new Date(),
): HelpRequest[] {
  const option = RANGE_OPTIONS.find((item) => item.id === range) ?? RANGE_OPTIONS[1]
  if (option.days === null) return items
  const start = now.getTime() - option.days * DAY_MS
  return items.filter((item) => new Date(item.createdAt).getTime() >= start)
}

export function buildStartupPerformance(startups: DashboardStartup[]) {
  return startups.map((startup) => ({
    id: startup.id,
    name: startup.name,
    slug: startup.slug,
    status: startup.status,
    funded: startup.funded,
    goal: startup.fundingGoal,
    progress: startup.progress,
    backers: startup.investorCount,
    help: startup.helpCount,
    currency: startup.currency,
    stage: startup.stage,
  }))
}

/** Number of commitments inside the selected window, used in chart captions. */
export function countInRange(funding: Funding[], range: DateRange, now = new Date()): number {
  const option = RANGE_OPTIONS.find((item) => item.id === range) ?? RANGE_OPTIONS[1]
  if (option.days === null) return funding.length
  const start = now.getTime() - option.days * DAY_MS
  return funding.filter((row) => new Date(row.createdAt).getTime() >= start).length
}

export function formatDateLabel(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return iso
  return fullLabel(date)
}
