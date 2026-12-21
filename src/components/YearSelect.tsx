'use client'

import { YearFilter } from '@/lib/playerStats'

interface YearSelectProps {
  years: number[]
  value: YearFilter
  onChange: (year: YearFilter) => void
}

/** Pill-style year switcher: "all" followed by each year that has matches. */
export default function YearSelect({ years, value, onChange }: YearSelectProps) {
  const options: { value: YearFilter; label: string }[] = [
    { value: 'all', label: 'All time' },
    ...years.map((y) => ({ value: y as YearFilter, label: String(y) })),
  ]

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by year">
      <span className="text-sm font-mono text-neon-blue mr-1">year:</span>
      {options.map((option) => (
        <button
          key={String(option.value)}
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`px-3 py-1.5 rounded font-mono text-sm border transition-all duration-300 ${
            value === option.value
              ? 'bg-neon-green text-cyber-dark border-neon-green font-bold'
              : 'bg-cyber-darker border-neon-green/30 text-cyber-light-gray hover:border-neon-green hover:text-neon-green'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
