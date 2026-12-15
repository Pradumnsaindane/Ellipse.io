import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileUp,
  Globe2,
  ImagePlus,
  Loader2,
  Sparkles,
  UploadCloud,
} from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { categoryGradient } from '@/lib/categoryGradient'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { formatCompactMoney } from '@/lib/format'
import type { StartupInput } from '@/lib/types'

const categories = [
  'AI & ML',
  'SaaS',
  'Fintech',
  'Health',
  'Climate',
  'Commerce',
  'Education',
  'Robotics',
  'Food & Beverage',
  'Space',
  'Logistics',
  'Other',
]

const stages = ['Idea', 'Pre-seed', 'Seed', 'Series A', 'Series B+', 'Revenue']

interface FormState {
  name: string
  tagline: string
  description: string
  category: string
  stage: string
  location: string
  website: string
  logoUrl: string
  coverUrl: string
  pitchDeckUrl: string
  foundedYear: string
  teamSize: string
  problem: string
  solution: string
  market: string
  businessModel: string
  traction: string
  fundingGoal: string
  currency: string
  status: 'draft' | 'published'
}

function toFormState(initial?: Partial<StartupInput>): FormState {
  return {
    name: initial?.name ?? '',
    tagline: initial?.tagline ?? '',
    description: initial?.description ?? '',
    category: initial?.category ?? 'AI & ML',
    stage: initial?.stage ?? 'Pre-seed',
    location: initial?.location ?? '',
    website: initial?.website ?? '',
    logoUrl: initial?.logoUrl ?? '',
    coverUrl: initial?.coverUrl ?? '',
    pitchDeckUrl: initial?.pitchDeckUrl ?? '',
    foundedYear: initial?.foundedYear ? String(initial.foundedYear) : '',
    teamSize: initial?.teamSize ? String(initial.teamSize) : '',
    problem: initial?.problem ?? '',
    solution: initial?.solution ?? '',
    market: initial?.market ?? '',
    businessModel: initial?.businessModel ?? '',
    traction: initial?.traction ?? '',
    fundingGoal: initial?.fundingGoal ? String(initial.fundingGoal) : '',
    currency: initial?.currency ?? 'USD',
    status: initial?.status ?? 'draft',
  }
}

function Section({
  step,
  title,
  description,
  children,
}: {
  step: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">
          {step}
        </span>
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function ImageUpload({
  label,
  value,
  onChange,
  onUploadingChange,
  hint,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  onUploadingChange: (uploading: boolean) => void
  hint: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    onUploadingChange(true)
    try {
      const result = await api.upload(file)
      onChange(result.url)
      toast.success('Image uploaded.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not upload image.')
    } finally {
      setUploading(false)
      onUploadingChange(false)
    }
  }

  return (
    <div>
      <p className="text-[13px] font-medium">{label}</p>
      <div className="mt-2 flex items-center gap-3">
        <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-dashed border-line bg-panel">
          {value ? (
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-5 text-subtle" />
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2 className="size-4 animate-spin" />
            </span>
          ) : null}
        </div>
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold hover:bg-panel"
            disabled={uploading}
          >
            <UploadCloud className="size-3.5" />
            {value ? 'Replace' : 'Upload'}
          </button>
          <p className="mt-1 text-[10px] text-subtle">{hint}</p>
          {value ? (
            <button
              type="button"
              onClick={() => onChange('')}
              className="mt-1 text-[10px] font-medium text-red-600 hover:underline"
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </div>
  )
}

function FileUpload({
  value,
  onChange,
  onUploadingChange,
}: {
  value: string
  onChange: (url: string) => void
  onUploadingChange: (uploading: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    onUploadingChange(true)
    try {
      const result = await api.upload(file)
      onChange(result.url)
      toast.success('Pitch deck uploaded.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not upload file.')
    } finally {
      setUploading(false)
      onUploadingChange(false)
    }
  }

  return (
    <div>
      <p className="text-[13px] font-medium">Pitch deck</p>
      {value ? (
        <div className="mt-2 flex items-center gap-3 rounded-[12px] border border-line bg-panel/60 p-3">
          <FileUp className="size-4 text-muted" />
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink hover:underline"
          >
            {value.split('/').pop()}
          </a>
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[10px] font-medium text-red-600 hover:underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-line bg-panel/50 px-4 py-4 text-[11px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
        >
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
          {uploading ? 'Uploading…' : 'Upload a PDF pitch deck'}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </div>
  )
}

export function StartupForm({
  mode,
  initial,
  startupId,
  funded = 0,
}: {
  mode: 'create' | 'edit'
  initial?: Partial<StartupInput>
  startupId?: string
  funded?: number
}) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial))
  const [submitting, setSubmitting] = useState(false)
  const [uploadingCount, setUploadingCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const submitLock = useRef(false)

  const trackUpload = (active: boolean) => {
    setUploadingCount((count) => Math.max(0, count + (active ? 1 : -1)))
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const buildPayload = (statusOverride?: 'draft' | 'published'): StartupInput => ({
    name: form.name.trim(),
    tagline: form.tagline.trim(),
    description: form.description.trim(),
    category: form.category,
    stage: form.stage,
    location: form.location.trim() || null,
    website: form.website.trim() || null,
    logoUrl: form.logoUrl || null,
    coverUrl: form.coverUrl || null,
    pitchDeckUrl: form.pitchDeckUrl || null,
    foundedYear: form.foundedYear ? Number(form.foundedYear) : null,
    teamSize: form.teamSize ? Number(form.teamSize) : null,
    problem: form.problem.trim() || null,
    solution: form.solution.trim() || null,
    market: form.market.trim() || null,
    businessModel: form.businessModel.trim() || null,
    traction: form.traction.trim() || null,
    fundingGoal: Number(form.fundingGoal) || 0,
    currency: form.currency,
    status: statusOverride ?? form.status,
  })

  const submit = async (statusOverride?: 'draft' | 'published') => {
    if (submitLock.current) return
    if (uploadingCount > 0) {
      setError('Wait for your uploads to finish before saving.')
      return
    }
    submitLock.current = true
    setSubmitting(true)
    setError(null)
    try {
      const payload = buildPayload(statusOverride)
      if (mode === 'create') {
        const result = await api.createStartup(payload)
        toast.success(
          payload.status === 'published' ? 'Your startup is live.' : 'Draft saved.',
          {
            description:
              payload.status === 'published'
                ? 'Share it with the Ellipse community.'
                : 'You can publish it whenever you are ready.',
          },
        )
        window.location.href =
          payload.status === 'published' ? `/startups/${result.startup.slug}` : '/dashboard'
        return
      }
      if (!startupId) throw new Error('Missing startup id.')
      const result = await api.updateStartup(startupId, payload)
      toast.success('Startup updated.')
      window.location.href =
        payload.status === 'published' ? `/startups/${result.startup.slug}` : '/dashboard'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your startup.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void submit()
  }

  const previewName = form.name.trim() || 'Your startup'
  const progress =
    Number(form.fundingGoal) > 0
      ? Math.min(100, Math.round((funded / Number(form.fundingGoal)) * 100))
      : 0

  return (
    <form onSubmit={handleSubmit} className="mt-6">
      {error ? (
        <div className="mb-5 rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Section
            step="1"
            title="The basics"
            description="This is what people see first in Explore and search results."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Startup name" htmlFor="name" required className="sm:col-span-2">
                <Input
                  id="name"
                  value={form.name}
                  onChange={(event) => set('name', event.target.value)}
                  placeholder="e.g. Nimbus Labs"
                  minLength={2}
                  maxLength={80}
                  required
                />
              </Field>
              <Field
                label="Tagline"
                htmlFor="tagline"
                hint={`${form.tagline.length}/140 characters`}
                required
                className="sm:col-span-2"
              >
                <Input
                  id="tagline"
                  value={form.tagline}
                  onChange={(event) => set('tagline', event.target.value)}
                  placeholder="The AI control plane for cloud costs."
                  minLength={10}
                  maxLength={140}
                  required
                />
              </Field>
              <Field label="Category" htmlFor="category" required>
                <Select
                  id="category"
                  value={form.category}
                  onChange={(event) => set('category', event.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Stage" htmlFor="stage" required>
                <Select
                  id="stage"
                  value={form.stage}
                  onChange={(event) => set('stage', event.target.value)}
                >
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Short description"
                htmlFor="description"
                hint="At least 40 characters. This appears on your profile."
                required
                className="sm:col-span-2"
              >
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(event) => set('description', event.target.value)}
                  placeholder="What are you building, for whom, and why does it matter?"
                  minLength={40}
                  maxLength={4000}
                  required
                />
              </Field>
              <Field label="Location" htmlFor="location">
                <Input
                  id="location"
                  value={form.location}
                  onChange={(event) => set('location', event.target.value)}
                  placeholder="San Francisco, US"
                  maxLength={120}
                />
              </Field>
              <Field label="Website" htmlFor="website">
                <Input
                  id="website"
                  type="url"
                  value={form.website}
                  onChange={(event) => set('website', event.target.value)}
                  placeholder="https://yourstartup.com"
                  maxLength={400}
                />
              </Field>
              <Field label="Founded year" htmlFor="foundedYear">
                <Input
                  id="foundedYear"
                  type="number"
                  min={1900}
                  max={2100}
                  value={form.foundedYear}
                  onChange={(event) => set('foundedYear', event.target.value)}
                  placeholder="2024"
                />
              </Field>
              <Field label="Team size" htmlFor="teamSize">
                <Input
                  id="teamSize"
                  type="number"
                  min={1}
                  value={form.teamSize}
                  onChange={(event) => set('teamSize', event.target.value)}
                  placeholder="12"
                />
              </Field>
            </div>
          </Section>

          <Section
            step="2"
            title="The story"
            description="Give backers and collaborators the context they need to say yes."
          >
            <div className="grid gap-4">
              <Field label="Problem" htmlFor="problem">
                <Textarea
                  id="problem"
                  value={form.problem}
                  onChange={(event) => set('problem', event.target.value)}
                  placeholder="What painful problem exists today?"
                  className="min-h-24"
                  maxLength={4000}
                />
              </Field>
              <Field label="Solution" htmlFor="solution">
                <Textarea
                  id="solution"
                  value={form.solution}
                  onChange={(event) => set('solution', event.target.value)}
                  placeholder="How does your product solve it?"
                  className="min-h-24"
                  maxLength={4000}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Market" htmlFor="market">
                  <Textarea
                    id="market"
                    value={form.market}
                    onChange={(event) => set('market', event.target.value)}
                    placeholder="Size, segment, and why now."
                    className="min-h-24"
                    maxLength={4000}
                  />
                </Field>
                <Field label="Business model" htmlFor="businessModel">
                  <Textarea
                    id="businessModel"
                    value={form.businessModel}
                    onChange={(event) => set('businessModel', event.target.value)}
                    placeholder="How do you make money?"
                    className="min-h-24"
                    maxLength={4000}
                  />
                </Field>
              </div>
              <Field label="Traction" htmlFor="traction">
                <Textarea
                  id="traction"
                  value={form.traction}
                  onChange={(event) => set('traction', event.target.value)}
                  placeholder="Revenue, users, pilots, partnerships, or proof points."
                  className="min-h-24"
                  maxLength={4000}
                />
              </Field>
            </div>
          </Section>

          <Section
            step="3"
            title="Funding"
            description="Set a goal or leave it at zero if you are not raising right now."
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_130px]">
              <Field label="Funding goal" htmlFor="fundingGoal">
                <Input
                  id="fundingGoal"
                  type="number"
                  min={0}
                  step={1000}
                  value={form.fundingGoal}
                  onChange={(event) => set('fundingGoal', event.target.value)}
                  placeholder="500000"
                />
              </Field>
              <Field label="Currency" htmlFor="currency">
                <Select
                  id="currency"
                  value={form.currency}
                  onChange={(event) => set('currency', event.target.value)}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </Select>
              </Field>
            </div>
            <div className="mt-4 rounded-[14px] bg-panel/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold">Raised so far</p>
                <p className="text-[11px] font-semibold">
                  {formatCompactMoney(funded, form.currency)}
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-ink" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-[10px] text-subtle">
                Commitments are recorded as backers fund your startup.
              </p>
            </div>
          </Section>

          <Section
            step="4"
            title="Brand & media"
            description="Add a cover, logo, and deck so your profile feels complete."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <ImageUpload
                label="Cover image"
                value={form.coverUrl}
                onChange={(url) => set('coverUrl', url)}
                onUploadingChange={trackUpload}
                hint="PNG, JPG, or WebP up to 5 MB. Wide images work best."
              />
              <ImageUpload
                label="Logo"
                value={form.logoUrl}
                onChange={(url) => set('logoUrl', url)}
                onUploadingChange={trackUpload}
                hint="Square images work best."
              />
            </div>
            <div className="mt-5">
              <FileUpload
                value={form.pitchDeckUrl}
                onChange={(url) => set('pitchDeckUrl', url)}
                onUploadingChange={trackUpload}
              />
            </div>
          </Section>

          <Section
            step="5"
            title="Visibility"
            description="Publish now, or keep it as a private draft while you polish the details."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    value: 'draft',
                    title: 'Save as draft',
                    copy: 'Only you can see this startup. Publish whenever you are ready.',
                  },
                  {
                    value: 'published',
                    title: 'Publish to Ellipse',
                    copy: 'Visible in Explore and open to funding and help requests.',
                  },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => set('status', option.value)}
                  className={`rounded-[16px] border p-4 text-left transition-colors ${
                    form.status === option.value
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white hover:border-zinc-300'
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold">{option.title}</span>
                    {form.status === option.value ? (
                      <Check className="size-4" />
                    ) : (
                      <span className="size-4 rounded-full border border-line" />
                    )}
                  </span>
                  <span
                    className={`mt-1 block text-[10px] leading-relaxed ${
                      form.status === option.value ? 'text-white/60' : 'text-subtle'
                    }`}
                  >
                    {option.copy}
                  </span>
                </button>
              ))}
            </div>
          </Section>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-1.5 text-[12px] font-medium text-muted hover:text-ink"
            >
              <ArrowLeft className="size-3.5" />
              Back to dashboard
            </Link>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => void submit('draft')}
                disabled={submitting || uploadingCount > 0}
              >
                Save draft
              </Button>
              <Button
                type="submit"
                loading={submitting}
                disabled={submitting || uploadingCount > 0}
              >
                {form.status === 'published'
                  ? mode === 'create'
                    ? 'Publish startup'
                    : 'Save & publish'
                  : 'Save startup'}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-[22px] border border-line bg-white">
            <div className="relative aspect-[1.9] bg-zinc-900">
              <div className={`absolute inset-0 bg-linear-to-br ${categoryGradient(form.category)}`} />
              {form.coverUrl ? (
                <img src={form.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
              ) : null}
              <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-3 left-4 flex items-center gap-2.5">
                <span className="grid size-9 place-items-center overflow-hidden rounded-[10px] border border-white/25 bg-white text-xs font-bold text-ink">
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="" className="size-full object-cover" />
                  ) : (
                    previewName.slice(0, 1).toUpperCase()
                  )}
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-white">{previewName}</p>
                  <p className="text-[9px] text-white/65">{form.category}</p>
                </div>
              </div>
              <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-1 text-[9px] font-semibold">
                {form.stage}
              </span>
            </div>
            <div className="p-4">
              <p className="line-clamp-2 min-h-[32px] text-[11px] leading-relaxed text-muted">
                {form.tagline || 'Your tagline will appear here.'}
              </p>
              <div className="mt-3 flex items-center justify-between text-[10px] font-semibold">
                <span>{formatCompactMoney(Number(form.fundingGoal) || 0, form.currency)} goal</span>
                <span className="text-subtle">{progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-panel">
                <div className="h-full rounded-full bg-ink" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-3 flex items-center gap-2 text-[9px] text-subtle">
                <Sparkles className="size-3" />
                Live preview of your public profile
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[18px] bg-[#f4f4f5] p-4">
            <p className="flex items-center gap-2 text-[11px] font-semibold">
              <Globe2 className="size-3.5" />
              Publishing checklist
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[10px] text-muted">
              {[
                { label: 'Clear name and tagline', done: Boolean(form.name && form.tagline) },
                { label: 'A description of at least 40 characters', done: form.description.length >= 40 },
                { label: 'A cover image', done: Boolean(form.coverUrl) },
                { label: 'Funding goal or traction', done: Boolean(form.fundingGoal || form.traction) },
              ].map((item) => (
                <li key={item.label} className="flex items-center gap-1.5">
                  <Check
                    className={`size-3 ${item.done ? 'text-emerald-600' : 'text-zinc-300'}`}
                    strokeWidth={2.5}
                  />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </form>
  )
}
