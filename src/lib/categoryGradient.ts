const categoryGradients: Record<string, string> = {
  'AI & ML': 'from-indigo-500 via-violet-500 to-purple-700',
  SaaS: 'from-sky-500 via-blue-500 to-indigo-600',
  Fintech: 'from-amber-400 via-orange-500 to-rose-600',
  Health: 'from-rose-400 via-pink-500 to-fuchsia-600',
  Climate: 'from-emerald-400 via-teal-500 to-cyan-600',
  Commerce: 'from-fuchsia-400 via-pink-500 to-rose-600',
  Education: 'from-blue-400 via-sky-500 to-cyan-600',
  Robotics: 'from-slate-500 via-zinc-600 to-zinc-800',
  'Food & Beverage': 'from-orange-400 via-amber-500 to-lime-600',
  Space: 'from-indigo-700 via-slate-800 to-black',
  Logistics: 'from-cyan-500 via-teal-600 to-emerald-700',
  Other: 'from-zinc-400 via-zinc-500 to-zinc-700',
}

export function categoryGradient(category: string): string {
  return categoryGradients[category] ?? categoryGradients.Other
}
