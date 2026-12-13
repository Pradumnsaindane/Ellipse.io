import { ArrowUpRight, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { categoryGradient } from '@/lib/categoryGradient'
import { formatCompactMoney } from '@/lib/format'
import type { StartupSummary } from '@/lib/types'

export function StartupCard({ startup }: { startup: StartupSummary }) {
  const [imageBroken, setImageBroken] = useState(false)
  const href = `/startups/${startup.slug}`

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_24px_50px_-34px_rgba(9,9,11,0.35)]">
      <Link to={href} className="absolute inset-0 z-10" aria-label={`View ${startup.name}`} />
      <div className="relative aspect-[1.9] overflow-hidden">
        <div className={`absolute inset-0 bg-linear-to-br ${categoryGradient(startup.category)}`} />
        {startup.coverUrl && !imageBroken ? (
          <img
            src={startup.coverUrl}
            alt={`${startup.name} cover`}
            loading="lazy"
            onError={() => setImageBroken(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}
        <div className="absolute inset-0 bg-linear-to-t from-black/45 via-black/0 to-black/5" />
        <div className="absolute bottom-3 left-4 flex items-center gap-2.5">
          <span className="grid size-10 place-items-center overflow-hidden rounded-[12px] border border-white/30 bg-white/95 font-display text-sm font-bold tracking-tight text-ink shadow-lg backdrop-blur">
            {startup.logoUrl ? (
              <img src={startup.logoUrl} alt="" className="size-full object-cover" loading="lazy" />
            ) : (
              startup.name.slice(0, 1)
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{startup.name}</p>
            <p className="truncate text-[10px] font-medium text-white/70">{startup.category}</p>
          </div>
        </div>
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-ink backdrop-blur">
          {startup.stage}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="line-clamp-2 min-h-[40px] text-[13px] leading-[1.55] text-muted">
          {startup.tagline}
        </p>

        <div className="mt-4 flex items-center gap-3 text-[11px] text-subtle">
          <Badge variant="panel" className="text-[10px]">
            {startup.category}
          </Badge>
          {startup.location ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{startup.location}</span>
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3">
            <p className="text-[13px] font-semibold">
              {formatCompactMoney(startup.funded, startup.currency)}
              <span className="ml-1 text-[10px] font-normal text-subtle">
                of {formatCompactMoney(startup.fundingGoal, startup.currency)}
              </span>
            </p>
            <p className="text-[10px] font-semibold text-muted">{startup.progress}%</p>
          </div>
          <Progress value={startup.progress} className="mt-2" />
          <div className="mt-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] text-subtle">
              {startup.owner ? (
                <>
                  <Avatar name={startup.owner.name} src={startup.owner.avatarUrl} size="xs" />
                  {startup.owner.name}
                </>
              ) : null}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink opacity-0 transition-opacity group-hover:opacity-100">
              View <ArrowUpRight className="size-3" />
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
