import { ITimelineEntry } from '@/models/Team'

const MAX_ENTRIES = 100
const MAX_PHOTOS = 12

const cleanText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

/**
 * Validates and normalises timeline data coming from the client.
 * Returns null if the payload is not a valid timeline.
 * Photo URLs must be https so a crafted request cannot store javascript: or data: URLs.
 */
export function sanitizeTimeline(input: unknown): ITimelineEntry[] | null {
  if (!Array.isArray(input) || input.length > MAX_ENTRIES) return null

  const entries: ITimelineEntry[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') return null
    const item = raw as Record<string, unknown>

    const year = Number(item.year)
    const title = cleanText(item.title, 120)
    if (!Number.isInteger(year) || year < 1900 || year > 2200 || !title) return null

    const photos = Array.isArray(item.photos)
      ? item.photos
          .filter((url): url is string => typeof url === 'string' && /^https:\/\//i.test(url) && url.length < 1000)
          .slice(0, MAX_PHOTOS)
      : []

    entries.push({
      id: cleanText(item.id, 64) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      year,
      label: cleanText(item.label, 60) || undefined,
      title,
      description: cleanText(item.description, 1000) || undefined,
      photos,
    })
  }
  return entries
}

/** Oldest first, so the page reads like a story. */
export const sortTimeline = (entries: ITimelineEntry[] = []) =>
  [...entries].sort((a, b) => a.year - b.year)
