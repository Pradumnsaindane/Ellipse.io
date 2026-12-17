import { useCallback, useEffect, useState } from 'react'

export type PlanId = 'starter' | 'advanced'

export interface PlanDefinition {
  id: PlanId
  name: string
  annualPrice: number
  monthlyEquivalent: string
  badge: string
  description: string
  cta: string
  highlighted: boolean
  features: string[]
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'starter',
    name: 'Starter',
    annualPrice: 199,
    monthlyEquivalent: '$16.58',
    badge: 'For new teams',
    description:
      'Everything you need to publish a credible startup profile and start meeting the ecosystem.',
    cta: 'Start with Starter',
    highlighted: false,
    features: [
      'Startup registration and public profile',
      'Basic analytics workspace',
      'Standard discovery visibility',
      'Funding progress and help requests',
      'One founder workspace',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced',
    annualPrice: 999,
    monthlyEquivalent: '$83.25',
    badge: 'Most popular',
    description:
      'For teams ready to compound: deeper analytics, AI-powered tools, and premium visibility.',
    cta: 'Choose Advanced',
    highlighted: true,
    features: [
      'Everything in Starter',
      'Advanced analytics and funding signals',
      'AI/ML business assistant & workspace audit',
      'Enhanced profile customization',
      'Custom domain management (DNS preview)',
      'Advanced business management',
      'Premium discovery placement',
    ],
  },
]

export const PLAN_COMPARISON: Array<{
  label: string
  starter: boolean | string
  advanced: boolean | string
}> = [
  { label: 'Startup profile & pitch deck', starter: true, advanced: true },
  { label: 'Funding commitments & help requests', starter: true, advanced: true },
  { label: 'Basic analytics', starter: true, advanced: true },
  { label: 'Advanced analytics & date breakdowns', starter: false, advanced: true },
  { label: 'AI/ML business assistant', starter: 'Workspace preview', advanced: true },
  { label: 'Custom domain management', starter: false, advanced: 'Included (DNS preview)' },
  { label: 'Premium discovery placement', starter: false, advanced: true },
]

export function parsePlanId(value: string | null | undefined): PlanId | null {
  if (value === 'starter' || value === 'advanced') return value
  return null
}

export function getPlan(id: PlanId): PlanDefinition {
  return PLANS.find((plan) => plan.id === id) ?? PLANS[0]
}

const STORAGE_PREFIX = 'ellipse:workspace-plan:'
const PLAN_EVENT = 'ellipse:plan-changed'

export interface WorkspacePlanState {
  planId: PlanId
  updatedAt: string
}

function readPlanState(userId: string): WorkspacePlanState {
  if (typeof window === 'undefined') {
    return { planId: 'starter', updatedAt: new Date(0).toISOString() }
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`)
    if (!raw) return { planId: 'starter', updatedAt: new Date(0).toISOString() }
    const parsed = JSON.parse(raw) as Partial<WorkspacePlanState>
    const planId = parsePlanId(parsed.planId) ?? 'starter'
    return {
      planId,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    }
  } catch {
    return { planId: 'starter', updatedAt: new Date(0).toISOString() }
  }
}

export function saveWorkspacePlan(userId: string, planId: PlanId): WorkspacePlanState {
  const next: WorkspacePlanState = {
    planId,
    updatedAt: new Date().toISOString(),
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next))
      window.dispatchEvent(new CustomEvent(PLAN_EVENT, { detail: { userId, ...next } }))
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }
  return next
}

export function useWorkspacePlan(userId: string | undefined) {
  const [state, setState] = useState<WorkspacePlanState>(() =>
    userId ? readPlanState(userId) : { planId: 'starter', updatedAt: new Date(0).toISOString() },
  )

  useEffect(() => {
    if (!userId) return
    const sync = () => setState(readPlanState(userId))
    const frame = window.requestAnimationFrame(sync)
    window.addEventListener(PLAN_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener(PLAN_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [userId])

  const selectPlan = useCallback(
    (planId: PlanId) => {
      if (!userId) return
      setState(saveWorkspacePlan(userId, planId))
    },
    [userId],
  )

  return {
    planId: state.planId,
    plan: getPlan(state.planId),
    updatedAt: state.updatedAt,
    selectPlan,
  }
}
