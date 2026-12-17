import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'ellipse:watchlist'
const WATCHLIST_EVENT = 'ellipse:watchlist-changed'

export interface SavedStartup {
  id: string
  slug: string
  name: string
  tagline: string
  category: string
  stage: string
  savedAt: string
}

function readWatchlist(): SavedStartup[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeWatchlist(items: SavedStartup[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT))
  } catch {
    // Ignore storage quota issues cleanly.
  }
}

export function useWatchlist() {
  const [items, setItems] = useState<SavedStartup[]>(() => readWatchlist())

  useEffect(() => {
    const sync = () => setItems(readWatchlist())
    window.addEventListener(WATCHLIST_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(WATCHLIST_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const isSaved = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items],
  )

  const toggle = useCallback((startup: Omit<SavedStartup, 'savedAt'>) => {
    const current = readWatchlist()
    const exists = current.some((item) => item.id === startup.id)
    const next = exists
      ? current.filter((item) => item.id !== startup.id)
      : [{ ...startup, savedAt: new Date().toISOString() }, ...current]
    writeWatchlist(next)
    setItems(next)
    return !exists
  }, [])

  const remove = useCallback((id: string) => {
    const next = readWatchlist().filter((item) => item.id !== id)
    writeWatchlist(next)
    setItems(next)
  }, [])

  return { items, isSaved, toggle, remove }
}
