'use client'

import { useState, useEffect, useMemo } from 'react'
import Navbar from '@/components/Navbar'
import PageHeader from '@/components/PageHeader'
import MatchCommit from '@/components/MatchCommit'
import YearSelect from '@/components/YearSelect'
import { IMatch } from '@/models/Match'
import { computeSeason, filterMatchesByYear, getAvailableYears, YearFilter } from '@/lib/playerStats'

const PAGE_SIZE = 10

const FILTER_OPTIONS = [
  { value: 'all', command: '--all' },
  { value: 'completed', command: '--completed' },
  { value: 'scheduled', command: '--scheduled' },
  { value: 'live', command: '--live' },
]

export default function MatchesPage() {
  const [matches, setMatches] = useState<IMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [year, setYear] = useState<YearFilter>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchMatches()
  }, [])

  const fetchMatches = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fetch('/api/matches').then((r) => r.json())
      if (data.success) {
        setMatches(data.data)
      } else {
        setError('Failed to fetch matches')
      }
    } catch (err) {
      setError('Network error occurred')
      console.error('Error fetching matches:', err)
    } finally {
      setLoading(false)
    }
  }

  const years = useMemo(() => getAvailableYears(matches), [matches])
  const season = useMemo(() => computeSeason(matches, year), [matches, year])

  const filtered = useMemo(
    () =>
      filterMatchesByYear(matches, year)
        .filter((m) => filter === 'all' || m.status === filter)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [matches, year, filter]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    return Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
  })

  const buttonClass = (active: boolean) =>
    `px-3 sm:px-4 py-2 rounded font-mono text-sm whitespace-nowrap border transition-all duration-300 ${
      active
        ? 'bg-neon-green text-cyber-dark border-neon-green'
        : 'bg-cyber-darker border-neon-green/30 text-cyber-light-gray hover:border-neon-green hover:text-neon-green'
    }`

  return (
    <div className="min-h-screen bg-cyber-dark text-cyber-light-gray">
      <Navbar />

      <PageHeader
        title="MATCH_HISTORY"
        command={`git log ${FILTER_OPTIONS.find((f) => f.value === filter)?.command}${year === 'all' ? '' : ` --since=${year}-01-01 --until=${year}-12-31`}`}
      />

      {/* Filters */}
      <section className="py-6 bg-cyber-dark/50 border-y border-neon-green/20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <YearSelect
            years={years}
            value={year}
            onChange={(y) => {
              setYear(y)
              setPage(1)
            }}
          />
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-mono text-neon-blue mr-1">filter:</span>
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setFilter(option.value)
                    setPage(1)
                  }}
                  className={`${buttonClass(filter === option.value)} !py-1.5`}
                >
                  {option.command}
                </button>
              ))}
            </div>
            <div className="text-sm font-mono text-cyber-gray flex flex-wrap gap-x-4">
              <span>
                <span className="text-neon-blue">matches:</span> {filtered.length}
              </span>
              {season.teamMatches > 0 && (
                <span>
                  <span className="text-neon-green">W{season.wins}</span>{' '}
                  <span className="text-neon-orange">D{season.draws}</span>{' '}
                  <span className="text-red-400">L{season.losses}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center font-mono text-cyber-gray">
              Loading match history<span className="animate-pulse">...</span>
            </div>
          ) : error ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center border-red-500/50">
              <div className="font-mono text-red-400 mb-4">Error: {error}</div>
              <button
                onClick={fetchMatches}
                className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded font-mono hover:bg-red-500 hover:text-white transition-all duration-300"
              >
                retry()
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center font-mono text-cyber-gray">
              No matches found for the selected filter
            </div>
          ) : (
            <>
              <div className="bg-cyber-darker/20 rounded-lg border border-neon-green/20 overflow-hidden divide-y divide-cyber-gray/20">
                {pageItems.map((match) => (
                  <MatchCommit key={String(match.id)} match={match} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button
                    onClick={() => setPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={`${buttonClass(false)} disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    ← prev
                  </button>
                  <div className="flex items-center gap-2">
                    {pageNumbers.map((n) => (
                      <button
                        key={n}
                        onClick={() => setPage(n)}
                        className={`w-9 h-9 rounded font-mono text-sm border transition-all duration-300 ${
                          currentPage === n
                            ? 'bg-neon-green text-cyber-dark border-neon-green'
                            : 'bg-cyber-darker border-neon-green/30 text-cyber-light-gray hover:border-neon-green hover:text-neon-green'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className={`${buttonClass(false)} disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
