import { randomUUID } from 'node:crypto'
import { hashPassword } from './auth.ts'
import { config } from './config.ts'
import { getOne, nowIso, run, transaction } from './db.ts'
import { checkDestructiveAllowed } from './destructive-guard.ts'

interface SeedUser {
  id: string
  name: string
  email: string
  bio: string
  role: string
}

const users: SeedUser[] = [
  {
    id: 'usr_maya',
    name: 'Maya Chen',
    email: 'maya@ellipse.dev',
    bio: 'Second-time founder building the control plane for AI infrastructure. Previously infra at Stripe.',
    role: 'founder',
  },
  {
    id: 'usr_arjun',
    name: 'Arjun Patel',
    email: 'arjun@ellipse.dev',
    bio: 'Climate operator and angel investor. Building software for the energy transition.',
    role: 'founder',
  },
  {
    id: 'usr_lena',
    name: 'Lena Ortiz',
    email: 'lena@ellipse.dev',
    bio: 'Product leader turned founder. Health tech, hardware, and human-centered design.',
    role: 'founder',
  },
  {
    id: 'usr_sam',
    name: 'Sam Rivera',
    email: 'sam@ellipse.dev',
    bio: 'Robotics engineer. Spent a decade automating warehouses and supply chains.',
    role: 'founder',
  },
  {
    id: 'usr_noor',
    name: 'Noor Haddad',
    email: 'noor@ellipse.dev',
    bio: 'Marketplace builder and community operator. Investing early in bold consumer ideas.',
    role: 'investor',
  },
]

interface SeedStartup {
  id: string
  owner: string
  name: string
  tagline: string
  description: string
  category: string
  stage: string
  location: string
  website: string
  cover: string
  founded: number
  team: number
  goal: number
  problem: string
  solution: string
  market: string
  businessModel: string
  traction: string
  daysAgo: number
}

const startups: SeedStartup[] = [
  {
    id: 'stp_nimbus',
    owner: 'usr_maya',
    name: 'Nimbus Labs',
    tagline: 'The AI control plane for cloud costs.',
    description:
      'Nimbus gives platform teams one place to understand, allocate, and reduce AI compute spend across clouds and model providers.',
    category: 'AI & ML',
    stage: 'Seed',
    location: 'San Francisco, US',
    website: 'https://nimbuslabs.example.com',
    cover:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1600&q=80',
    founded: 2024,
    team: 14,
    goal: 2_500_000,
    problem:
      'AI teams burn through cloud budget without a shared source of truth. Finance sees one number, engineering sees another, and nobody can attribute spend to a product or customer.',
    solution:
      'A real-time control plane that connects cloud billing, model usage, and product telemetry. Teams get budgets, forecasts, and automated guardrails before the invoice arrives.',
    market:
      'Cloud cost management is a $8B market today and AI workloads are growing faster than any previous compute category. Mid-market and enterprise platform teams are the first wedge.',
    businessModel:
      'Usage-based SaaS priced at 1.5% of managed spend, with an annual platform minimum for enterprise customers.',
    traction:
      '$310K ARR, 26 paying teams, 118% net revenue retention, and 3 design partners in the Fortune 500.',
    daysAgo: 58,
  },
  {
    id: 'stp_verdant',
    owner: 'usr_arjun',
    name: 'Verdant Grid',
    tagline: 'Software that turns buildings into climate assets.',
    description:
      'Verdant helps commercial real estate owners model, finance, and operate building retrofits that cut emissions and increase asset value.',
    category: 'Climate',
    stage: 'Series A',
    location: 'Berlin, DE',
    website: 'https://verdantgrid.example.com',
    cover:
      'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1600&q=80',
    founded: 2022,
    team: 38,
    goal: 4_000_000,
    problem:
      'Building owners know they need to decarbonize, but retrofit decisions are fragmented across consultants, contractors, and spreadsheets. Most projects never get financed.',
    solution:
      'A single workspace for energy modeling, retrofit scenarios, incentive matching, and lender-ready reporting. Verdant turns a vague sustainability goal into a funded project plan.',
    market:
      'Commercial buildings account for 30% of global emissions. The retrofit software and project origination market is estimated at $12B by 2030.',
    businessModel:
      'Annual SaaS per building portfolio plus a success fee on financed retrofit projects.',
    traction:
      '2.1M square meters under management, 42 enterprise customers, and $18M in retrofit projects originated in the last 12 months.',
    daysAgo: 46,
  },
  {
    id: 'stp_pulsecare',
    owner: 'usr_lena',
    name: 'PulseCare',
    tagline: 'Remote cardiac monitoring that patients actually wear.',
    description:
      'A clinical-grade wearable and care platform that helps cardiology teams catch problems between visits without adding operational burden.',
    category: 'Health',
    stage: 'Seed',
    location: 'London, UK',
    website: 'https://pulsecare.example.com',
    cover:
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=80',
    founded: 2023,
    team: 21,
    goal: 1_800_000,
    problem:
      'Cardiac events often happen between appointments. Existing monitors are uncomfortable, hard to fit, and generate alerts that clinicians do not have time to triage.',
    solution:
      'A soft wearable with 14-day battery life, plus a triage layer that turns raw signals into a prioritized, clinically explainable worklist.',
    market:
      'Ambulatory cardiac monitoring is a $6.4B market. PulseCare starts with post-discharge monitoring for cardiology practices and health systems.',
    businessModel:
      'Per-patient monthly fee reimbursed through existing remote monitoring codes, with a hardware margin on the wearable.',
    traction:
      '9 clinic partners, 1,400 patients monitored, 31% reduction in unplanned readmissions in a pilot cohort.',
    daysAgo: 39,
  },
  {
    id: 'stp_ledgerloop',
    owner: 'usr_arjun',
    name: 'LedgerLoop',
    tagline: 'Embedded finance rails for the next billion businesses.',
    description:
      'LedgerLoop lets vertical SaaS platforms offer working capital, cards, and payments without becoming a bank.',
    category: 'Fintech',
    stage: 'Series A',
    location: 'Bengaluru, IN',
    website: 'https://ledgerloop.example.com',
    cover:
      'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1600&q=80',
    founded: 2021,
    team: 52,
    goal: 3_000_000,
    problem:
      'Small businesses are underserved by traditional lenders, and vertical SaaS platforms lack the compliance and infrastructure to offer financial products themselves.',
    solution:
      'API-first embedded finance infrastructure with underwriting, ledgering, compliance, and capital partners in one stack.',
    market:
      'Embedded finance in India and Southeast Asia is projected to reach $100B in transaction volume by 2030.',
    businessModel:
      'Interchange and platform fees on financial products, plus a per-active-business SaaS fee.',
    traction:
      '$42M in annualized payment volume, 14 platform partners, and 180K registered businesses.',
    daysAgo: 33,
  },
  {
    id: 'stp_craftly',
    owner: 'usr_noor',
    name: 'Craftly',
    tagline: 'A marketplace for independent makers to sell IRL.',
    description:
      'Craftly helps independent makers find, book, and sell at local markets, pop-ups, and brand collaborations.',
    category: 'Commerce',
    stage: 'Pre-seed',
    location: 'Lisbon, PT',
    website: 'https://craftly.example.com',
    cover:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80',
    founded: 2025,
    team: 7,
    goal: 750_000,
    problem:
      'Independent makers spend hours hunting for markets on Instagram and spreadsheets. Organizers struggle to curate vendors and fill stalls.',
    solution:
      'A two-sided marketplace with discovery, applications, payments, and attendee insights for local creative commerce.',
    market:
      'There are more than 2M independent makers in Europe and 60K recurring local markets. Craftly monetizes the transaction layer between them.',
    businessModel:
      '8% booking fee on vendor stalls, plus a subscription for organizers who run multiple events.',
    traction:
      '3,200 makers, 460 events booked, and $410K in GMV in the first six months.',
    daysAgo: 27,
  },
  {
    id: 'stp_orbit',
    owner: 'usr_sam',
    name: 'Orbit Robotics',
    tagline: 'Autonomous inventory robots for mid-size warehouses.',
    description:
      'Orbit deploys affordable autonomous robots that count, move, and reconcile inventory without retrofitting the warehouse.',
    category: 'Robotics',
    stage: 'Seed',
    location: 'Austin, US',
    website: 'https://orbitrobotics.example.com',
    cover:
      'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1600&q=80',
    founded: 2023,
    team: 18,
    goal: 2_200_000,
    problem:
      'Mid-size warehouses cannot justify six-figure automation systems, so inventory accuracy stays poor and labor costs keep rising.',
    solution:
      'A subscription robot fleet that works alongside people, with computer vision for cycle counting and a no-code operations dashboard.',
    market:
      'There are 110K mid-size warehouses in North America alone, a $9B automation opportunity that incumbents ignore.',
    businessModel:
      'Robots-as-a-service at $2,900 per robot per month, with a three-year minimum.',
    traction:
      '7 warehouse customers, 99.2% inventory accuracy, and $1.1M in contracted ARR.',
    daysAgo: 21,
  },
  {
    id: 'stp_mesa',
    owner: 'usr_maya',
    name: 'Mesa Foods',
    tagline: 'Plant-based proteins built for South Asian kitchens.',
    description:
      'Mesa makes familiar dals, kebabs, and curries with clean-label plant protein, designed for the way people actually cook and eat.',
    category: 'Food & Beverage',
    stage: 'Seed',
    location: 'Mumbai, IN',
    website: 'https://mesafoods.example.com',
    cover:
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80',
    founded: 2024,
    team: 16,
    goal: 1_200_000,
    problem:
      'Plant-based meat in India is expensive, unfamiliar, and designed for Western plates. Adoption stays trapped in metro early adopters.',
    solution:
      'A portfolio of regionally familiar products at price parity with chicken, sold through quick commerce and neighborhood retail.',
    market:
      'India consumes more pulses than any country, and packaged protein is a $2.3B category growing 18% annually.',
    businessModel:
      'Retail and quick-commerce distribution with a 42% gross margin at scale.',
    traction:
      '38,000 units sold monthly, 640 retail doors, and repeat purchase rates 2.4x category average.',
    daysAgo: 15,
  },
  {
    id: 'stp_skillspring',
    owner: 'usr_lena',
    name: 'SkillSpring',
    tagline: 'Micro-apprenticeships for high-growth tech roles.',
    description:
      'SkillSpring connects ambitious career switchers with paid, project-based apprenticeships at startups that need real work done.',
    category: 'Education',
    stage: 'Pre-seed',
    location: 'Toronto, CA',
    website: 'https://skillspring.example.com',
    cover:
      'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1600&q=80',
    founded: 2025,
    team: 9,
    goal: 600_000,
    problem:
      'Bootcamps teach skills but not judgment. Employers want proof of work, and career switchers cannot get experience without a first job.',
    solution:
      'Eight-week paid apprenticeships built around real company projects, with mentor review and a verified portfolio at the end.',
    market:
      'The global reskilling market is $30B, and startups spend $14K on average to fill a specialized role.',
    businessModel:
      'Employer-paid placement fee plus a monthly subscription for learners who continue into the alumni network.',
    traction:
      '420 apprentices placed, 71% converted to full-time roles, and 34 partner startups.',
    daysAgo: 11,
  },
  {
    id: 'stp_quanta',
    owner: 'usr_arjun',
    name: 'Quanta Compute',
    tagline: 'Photonic chips for the post-GPU era.',
    description:
      'Quanta is building energy-efficient photonic accelerators for inference workloads that are too expensive to run on today’s hardware.',
    category: 'AI & ML',
    stage: 'Seed',
    location: 'Zurich, CH',
    website: 'https://quantacompute.example.com',
    cover:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
    founded: 2023,
    team: 24,
    goal: 5_000_000,
    problem:
      'AI inference demand is doubling every six months, but GPU supply, power, and cost cannot keep up. Data centers are hitting energy ceilings.',
    solution:
      'A photonic inference chip and compiler stack that delivers 4x better performance per watt for transformer workloads.',
    market:
      'AI inference infrastructure is expected to exceed $150B by 2030, with power efficiency as the binding constraint.',
    businessModel:
      'Chip sales plus a per-token inference cloud for customers who do not want to own hardware.',
    traction:
      'Two working silicon prototypes, 3 LOIs from cloud providers, and a 14-person chip design team from ETH and NVIDIA.',
    daysAgo: 7,
  },
  {
    id: 'stp_atlas',
    owner: 'usr_sam',
    name: 'Atlas Freight',
    tagline: 'Carbon-aware routing for regional fleets.',
    description:
      'Atlas helps regional logistics operators plan routes that cut fuel, emissions, and empty miles without hurting delivery promises.',
    category: 'Logistics',
    stage: 'Series A',
    location: 'Rotterdam, NL',
    website: 'https://atlasfreight.example.com',
    cover:
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=80',
    founded: 2021,
    team: 31,
    goal: 3_500_000,
    problem:
      'Fleet managers are under pressure to report and reduce emissions, but routing tools optimize for time only and ignore real-world constraints.',
    solution:
      'A routing engine that combines traffic, load, weather, charging, and emissions data, with audit-ready reporting for customers and regulators.',
    market:
      'Regional freight is a $400B market in Europe, and new CSRD reporting rules make emissions data mandatory for large shippers.',
    businessModel:
      'Per-vehicle monthly SaaS plus a reporting add-on for enterprise shippers.',
    traction:
      '4,800 vehicles routed daily, 11% average fuel reduction, and €2.4M ARR.',
    daysAgo: 3,
  },
]

interface SeedFunding {
  startup: string
  investor: string
  amount: number
  message: string
  daysAgo: number
}

const fundings: SeedFunding[] = [
  { startup: 'stp_nimbus', investor: 'usr_arjun', amount: 450_000, message: 'Backing the infrastructure layer for the AI era.', daysAgo: 41 },
  { startup: 'stp_nimbus', investor: 'usr_lena', amount: 275_000, message: 'Maya’s team is shipping faster than anyone in the category.', daysAgo: 30 },
  { startup: 'stp_nimbus', investor: 'usr_sam', amount: 120_000, message: 'Excited to support the next phase.', daysAgo: 12 },
  { startup: 'stp_verdant', investor: 'usr_maya', amount: 50_000, message: 'Climate software needs more operators. Go build.', daysAgo: 35 },
  { startup: 'stp_verdant', investor: 'usr_noor', amount: 300_000, message: 'The retrofit financing gap is enormous.', daysAgo: 28 },
  { startup: 'stp_verdant', investor: 'usr_sam', amount: 250_000, message: '', daysAgo: 20 },
  { startup: 'stp_pulsecare', investor: 'usr_maya', amount: 20_000, message: 'Patient-first hardware is the right wedge.', daysAgo: 25 },
  { startup: 'stp_pulsecare', investor: 'usr_arjun', amount: 200_000, message: 'Strong clinical results.', daysAgo: 18 },
  { startup: 'stp_ledgerloop', investor: 'usr_maya', amount: 35_000, message: 'Embedded finance is a long game. Keep going.', daysAgo: 22 },
  { startup: 'stp_ledgerloop', investor: 'usr_noor', amount: 400_000, message: '', daysAgo: 16 },
  { startup: 'stp_craftly', investor: 'usr_maya', amount: 15_000, message: 'Love the local-first approach.', daysAgo: 14 },
  { startup: 'stp_craftly', investor: 'usr_lena', amount: 90_000, message: 'The maker economy deserves better tools.', daysAgo: 9 },
  { startup: 'stp_orbit', investor: 'usr_maya', amount: 30_000, message: 'Robots that pay for themselves are the unlock.', daysAgo: 13 },
  { startup: 'stp_orbit', investor: 'usr_arjun', amount: 350_000, message: '', daysAgo: 8 },
  { startup: 'stp_mesa', investor: 'usr_noor', amount: 180_000, message: 'This is the food company India needs.', daysAgo: 10 },
  { startup: 'stp_mesa', investor: 'usr_arjun', amount: 95_000, message: 'Strong repeat purchase data.', daysAgo: 4 },
  { startup: 'stp_skillspring', investor: 'usr_noor', amount: 60_000, message: 'Talent is the bottleneck. Fix it.', daysAgo: 6 },
  { startup: 'stp_quanta', investor: 'usr_sam', amount: 500_000, message: 'Photonic inference is a generational opportunity.', daysAgo: 5 },
  { startup: 'stp_quanta', investor: 'usr_maya', amount: 25_000, message: 'Would love to see the next silicon revision.', daysAgo: 2 },
  { startup: 'stp_atlas', investor: 'usr_lena', amount: 300_000, message: '', daysAgo: 2 },
]

interface SeedHelp {
  startup: string
  requester: string
  kind: string
  message: string
  daysAgo: number
}

const helpRequests: SeedHelp[] = [
  {
    startup: 'stp_nimbus',
    requester: 'usr_sam',
    kind: 'partnership',
    message:
      'We run 4,800 vehicles and our cloud spend is growing fast. Would love to explore a pilot with our platform team.',
    daysAgo: 9,
  },
  {
    startup: 'stp_nimbus',
    requester: 'usr_lena',
    kind: 'mentorship',
    message:
      'I am building PulseCare and would love 30 minutes on pricing enterprise infrastructure. Maya’s experience would be invaluable.',
    daysAgo: 6,
  },
  {
    startup: 'stp_nimbus',
    requester: 'usr_noor',
    kind: 'customers',
    message:
      'Three of my portfolio companies need better AI cost visibility. Happy to make introductions if you are open to it.',
    daysAgo: 3,
  },
  {
    startup: 'stp_verdant',
    requester: 'usr_maya',
    kind: 'mentorship',
    message:
      'We are evaluating a partnership with a large real estate owner and would love Arjun’s perspective on the financing model.',
    daysAgo: 7,
  },
  {
    startup: 'stp_pulsecare',
    requester: 'usr_maya',
    kind: 'partnership',
    message:
      'Our platform team could help PulseCare build a usage-based billing layer. Open to a short call next week?',
    daysAgo: 4,
  },
  {
    startup: 'stp_orbit',
    requester: 'usr_maya',
    kind: 'other',
    message:
      'We have a customer with a 200K sq ft warehouse asking about inventory automation. Happy to connect you.',
    daysAgo: 2,
  },
  {
    startup: 'stp_quanta',
    requester: 'usr_lena',
    kind: 'hiring',
    message:
      'I know two excellent compiler engineers from my time at Arm. Want an introduction?',
    daysAgo: 1,
  },
]

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export async function seedIfEmpty(): Promise<boolean> {
  const count = Number(
    (await getOne<{ total: number }>('SELECT COUNT(*) AS total FROM users'))?.total ?? 0,
  )
  if (count > 0) return false
  await seedDatabase()
  return true
}

export async function seedDatabase(): Promise<void> {
  const passwordHash = await hashPassword('Password123!')

  await transaction(async () => {
    await run('DELETE FROM help_requests')
    await run('DELETE FROM funding')
    await run('DELETE FROM startups')
    await run('DELETE FROM sessions')
    await run('DELETE FROM users')

    for (const user of users) {
      await run(
        `INSERT INTO users
           (id, name, email, password_hash, avatar_url, bio, role, created_at, email_verified_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
        [
          user.id,
          user.name,
          user.email,
          passwordHash,
          user.bio,
          user.role,
          daysAgo(90),
          daysAgo(90),
        ],
      )
    }

    for (const startup of startups) {
      await run(
        `INSERT INTO startups (
          id, owner_id, name, slug, tagline, description, category, stage,
          location, website, logo_url, cover_url, pitch_deck_url, founded_year, team_size,
          problem, solution, market, business_model, traction,
          funding_goal_cents, funded_cents, currency, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'USD', 'published', ?, ?)`,
        [
          startup.id,
          startup.owner,
          startup.name,
          startup.id.replace('stp_', ''),
          startup.tagline,
          startup.description,
          startup.category,
          startup.stage,
          startup.location,
          startup.website,
          startup.cover,
          startup.founded,
          startup.team,
          startup.problem,
          startup.solution,
          startup.market,
          startup.businessModel,
          startup.traction,
          Math.round(startup.goal * 100),
          daysAgo(startup.daysAgo),
          daysAgo(startup.daysAgo),
        ],
      )
    }

    for (const funding of fundings) {
      await run(
        `INSERT INTO funding (id, startup_id, investor_id, amount_cents, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'committed', ?)`,
        [
          `fnd_${randomUUID()}`,
          funding.startup,
          funding.investor,
          Math.round(funding.amount * 100),
          funding.message || null,
          daysAgo(funding.daysAgo),
        ],
      )
    }

    for (const startup of startups) {
      const raised = fundings
        .filter((item) => item.startup === startup.id)
        .reduce((sum, item) => sum + Math.round(item.amount * 100), 0)
      await run('UPDATE startups SET funded_cents = ? WHERE id = ?', [raised, startup.id])
    }

    for (const request of helpRequests) {
      await run(
        `INSERT INTO help_requests (id, startup_id, requester_id, kind, message, contact_email, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
        [
          `hlp_${randomUUID()}`,
          request.startup,
          request.requester,
          request.kind,
          request.message,
          `${users.find((user) => user.id === request.requester)?.email ?? 'hello@ellipse.dev'}`,
          daysAgo(request.daysAgo),
        ],
      )
    }
  })

  console.log(`Seeded ${users.length} users and ${startups.length} startups.`)
}

/**
 * CLI entry invoked by `scripts/seed.mjs` (`npm run db:seed[:force]`). The
 * wrapper performs the production destructive-operation guard before this
 * module is imported (and the database opened); the check here is
 * defense-in-depth for any other caller. Running this file directly is no
 * longer a supported CLI — use the npm scripts.
 */
export async function runSeedCli(args: string[]): Promise<void> {
  const force = args.includes('--force')
  if (force) {
    const verdict = checkDestructiveAllowed('seed-force')
    if (!verdict.allowed) {
      console.error(verdict.reason)
      process.exit(1)
    }
  }

  const { initDb } = await import('./db.ts')
  await initDb()

  if (force) {
    await seedDatabase()
  } else if (!config.seedDemoData) {
    console.log(
      'Skipping demo seeding (production): database initialized, no demo data written.',
    )
    return
  } else {
    const seeded = await seedIfEmpty()
    if (!seeded) {
      console.log('Database already has users; nothing was seeded. Use --force to wipe and reseed.')
    }
  }
  console.log(nowIso())
}
