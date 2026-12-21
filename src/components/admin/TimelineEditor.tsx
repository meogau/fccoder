'use client'

import { useState } from 'react'
import { ITimelineEntry } from '@/models/Team'

interface TimelineEditorProps {
  initial: ITimelineEntry[]
}

const MAX_PHOTOS = 12
const MAX_FILE_SIZE = 10 * 1024 * 1024

const inputClass =
  'w-full px-3 py-2 bg-cyber-darker border border-neon-green/30 rounded font-mono text-sm text-cyber-light-gray focus:border-neon-green focus:outline-none'

const newEntry = (): ITimelineEntry => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  year: new Date().getFullYear(),
  label: '',
  title: '',
  description: '',
  photos: [],
})

const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem('fc-coder-token')}` })

export default function TimelineEditor({ initial }: TimelineEditorProps) {
  const [entries, setEntries] = useState<ITimelineEntry[]>(() => [...initial].sort((a, b) => a.year - b.year))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const update = (id: string, changes: Partial<ITimelineEntry>) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...changes } : e)))
    setDirty(true)
    setMessage(null)
  }

  const addEntry = () => {
    setEntries((prev) => [...prev, newEntry()])
    setDirty(true)
  }

  const removeEntry = (entry: ITimelineEntry) => {
    const name = entry.title || String(entry.year)
    if (!confirm(`Delete "${name}" from the timeline? Changes apply after you save.`)) return
    setEntries((prev) => prev.filter((e) => e.id !== entry.id))
    setDirty(true)
  }

  const uploadPhotos = async (entry: ITimelineEntry, files: FileList | null) => {
    if (!files || files.length === 0) return
    setMessage(null)

    const room = MAX_PHOTOS - entry.photos.length
    const selected = Array.from(files).slice(0, Math.max(room, 0))
    if (selected.length < files.length) {
      setMessage({ type: 'error', text: `Max ${MAX_PHOTOS} photos per entry. Extra files were skipped.` })
    }

    setUploadingId(entry.id)
    const urls: string[] = []
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: `${file.name} is not an image.` })
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        setMessage({ type: 'error', text: `${file.name} is larger than 10MB.` })
        continue
      }
      try {
        const body = new FormData()
        body.append('file', file)
        body.append('folder', 'timeline')
        body.append('fileName', `timeline_${entry.year}`)
        const res = await fetch('/api/upload/s3', { method: 'POST', headers: authHeader(), body })
        const data = await res.json()
        if (data.success) urls.push(data.url)
        else setMessage({ type: 'error', text: `Upload failed for ${file.name}: ${data.error}` })
      } catch {
        setMessage({ type: 'error', text: `Upload failed for ${file.name}.` })
      }
    }
    setUploadingId(null)

    if (urls.length > 0) {
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, photos: [...e.photos, ...urls] } : e)))
      setDirty(true)
    }
  }

  const save = async () => {
    const invalid = entries.find((e) => !e.title.trim() || !Number.isInteger(Number(e.year)))
    if (invalid) {
      setMessage({ type: 'error', text: 'Every entry needs a year and a title.' })
      return
    }

    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/team/protected', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ timeline: entries.map((e) => ({ ...e, year: Number(e.year) })) }),
      })
      const data = await res.json()
      if (data.success) {
        setDirty(false)
        setMessage({ type: 'ok', text: 'Timeline saved. The home page updates within about a minute.' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to save timeline' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error while saving' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="code-block rounded-lg">
      <div className="bg-cyber-darker/50 px-6 py-3 border-b border-neon-green/20 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-mono text-neon-green">
          <span className="text-cyber-gray">// </span>JOURNEY_TIMELINE
        </h2>
        <div className="flex items-center gap-3">
          {dirty && <span className="font-mono text-xs text-neon-orange">unsaved changes</span>}
          <button
            type="button"
            onClick={addEntry}
            className="px-4 py-2 bg-neon-blue/20 text-neon-blue border border-neon-blue/30 rounded font-mono text-sm hover:bg-neon-blue/30 transition-all duration-300"
          >
            addEntry()
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="px-4 py-2 bg-neon-green text-cyber-dark font-mono font-bold text-sm rounded hover:bg-neon-blue transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? 'saving...' : 'saveTimeline()'}
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {message && (
          <p className={`font-mono text-sm ${message.type === 'ok' ? 'text-neon-green' : 'text-red-400'}`} role="status">
            {message.text}
          </p>
        )}

        {entries.length === 0 && (
          <p className="font-mono text-sm text-cyber-gray">
            No entries yet. Add one per year or period. The section stays hidden on the home page until there is at least one.
          </p>
        )}

        {entries.map((entry) => (
          <div key={entry.id} className="rounded border border-neon-green/20 bg-cyber-darker/40 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr_1fr] gap-4">
              <label className="block">
                <span className="block font-mono text-xs text-neon-blue mb-1">year:</span>
                <input
                  type="number"
                  min={1900}
                  max={2200}
                  value={entry.year}
                  onChange={(e) => update(entry.id, { year: Number(e.target.value) })}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="block font-mono text-xs text-neon-blue mb-1">label (optional):</span>
                <input
                  type="text"
                  maxLength={60}
                  value={entry.label || ''}
                  onChange={(e) => update(entry.id, { label: e.target.value })}
                  placeholder="e.g. 2018 – 2019"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="block font-mono text-xs text-neon-blue mb-1">title:</span>
                <input
                  type="text"
                  maxLength={120}
                  value={entry.title}
                  onChange={(e) => update(entry.id, { title: e.target.value })}
                  placeholder="e.g. The first match"
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="block font-mono text-xs text-neon-blue mb-1">description (optional):</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={entry.description || ''}
                onChange={(e) => update(entry.id, { description: e.target.value })}
                className={`${inputClass} resize-none`}
              />
            </label>

            <div>
              <span className="block font-mono text-xs text-neon-blue mb-2">
                photos ({entry.photos.length}/{MAX_PHOTOS}):
              </span>
              <div className="flex flex-wrap gap-3">
                {entry.photos.map((url) => (
                  <div key={url} className="relative w-24 h-24 rounded overflow-hidden border border-neon-green/30">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => update(entry.id, { photos: entry.photos.filter((p) => p !== url) })}
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 w-6 h-6 rounded bg-cyber-dark/90 text-red-400 font-mono text-xs hover:bg-red-400 hover:text-cyber-dark"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {entry.photos.length < MAX_PHOTOS && (
                  <label
                    className={`w-24 h-24 rounded border-2 border-dashed border-neon-green/30 flex flex-col items-center justify-center font-mono text-xs text-cyber-gray cursor-pointer hover:border-neon-green hover:text-neon-green transition-colors duration-300 ${
                      uploadingId === entry.id ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <span className="text-2xl">{uploadingId === entry.id ? '…' : '＋'}</span>
                    {uploadingId === entry.id ? 'uploading' : 'add photo'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        uploadPhotos(entry, e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => removeEntry(entry)}
                className="px-3 py-1.5 bg-cyber-darker border border-red-400/30 text-red-400 font-mono text-xs rounded hover:bg-red-400/10 transition-all duration-300"
              >
                deleteEntry()
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
