'use client'

import { useState, useEffect, useMemo } from 'react'
import Navbar from '@/components/Navbar'
import PageHeader from '@/components/PageHeader'
import PlayerCard from '@/components/PlayerCard'
import YearSelect from '@/components/YearSelect'
import { IPlayer } from '@/models/Player'
import { IMatch } from '@/models/Match'
import { computeSeason, getAvailableYears, EMPTY_STATS, PlayerSeasonStats, YearFilter } from '@/lib/playerStats'

type SortKey = 'default' | 'shirtNumber' | 'contributions' | 'goals' | 'assists' | 'matches'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: '' },
  { value: 'shirtNumber', label: 'Shirt number' },
  { value: 'contributions', label: 'Goals + assists' },
  { value: 'goals', label: 'Goals' },
  { value: 'assists', label: 'Assists' },
  { value: 'matches', label: 'Matches played' },
]

const ROLE_ORDER: Record<string, number> = { captain: 0, 'vice-captain': 1, member: 2 }

const inputClass =
  'w-full px-3 py-2 bg-cyber-darker border border-neon-green/30 rounded font-mono text-sm text-cyber-light-gray focus:border-neon-green focus:outline-none'

export default function PlayersPage() {
  const [players, setPlayers] = useState<IPlayer[]>([])
  const [matches, setMatches] = useState<IMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [year, setYear] = useState<YearFilter>('all')
      const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('default')
  const [onlyPlayed, setOnlyPlayed] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [playersRes, matchesRes] = await Promise.all([
        fetch('/api/players?isActive=true').then((r) => r.json()),
        fetch('/api/matches').then((r) => r.json()),
      ])
      if (playersRes.success && matchesRes.success) {
        setPlayers(playersRes.data)
        setMatches(matchesRes.data)
      } else {
        setError('Failed to fetch squad data')
      }
    } catch (err) {
      setError('Network error occurred')
      console.error('Error fetching squad data:', err)
    } finally {
      setLoading(false)
    }
  }

  const years = useMemo(() => getAvailableYears(matches), [matches])
  const season = useMemo(() => computeSeason(matches, year), [matches, year])
  const periodLabel = year === 'all' ? 'All time' : `Season ${year}`

  const statsOf = (player: IPlayer): PlayerSeasonStats => season.stats[player.id] || EMPTY_STATS

  const visiblePlayers = useMemo(() => {
    const term = searchTerm.toLowerCase()
    const filtered = players.filter((player) => {
      const matchesSearch =
        player.name.toLowerCase().includes(term) || player.devRole.toLowerCase().includes(term)
      const hasPlayed = !onlyPlayed || (season.stats[player.id]?.matches || 0) > 0
      return matchesSearch && hasPlayed
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'default') {
        return (
          (ROLE_ORDER[a.teamRole] ?? ROLE_ORDER.member) - (ROLE_ORDER[b.teamRole] ?? ROLE_ORDER.member) ||
          a.shirtNumber - b.shirtNumber
        )
      }
      if (sortBy === 'shirtNumber') return a.shirtNumber - b.shirtNumber
      const sa = season.stats[a.id] || EMPTY_STATS
      const sb = season.stats[b.id] || EMPTY_STATS
      // Higher is better; ties fall back to the other contribution numbers, then shirt number.
      return (
        sb[sortBy] - sa[sortBy] ||
        sb.contributions - sa.contributions ||
        sb.goals - sa.goals ||
        sb.matches - sa.matches ||
        a.shirtNumber - b.shirtNumber
      )
    })
  }, [players, season, searchTerm, onlyPlayed, sortBy])

  const highlights = useMemo(() => {
    const rows = players
      .map((player) => ({ player, stats: season.stats[player.id] }))
      .filter((row): row is { player: IPlayer; stats: PlayerSeasonStats } => !!row.stats && row.stats.matches > 0)
    const best = (value: (s: PlayerSeasonStats) => number, eligible: (s: PlayerSeasonStats) => boolean = () => true) =>
      rows
        .filter((r) => eligible(r.stats) && value(r.stats) > 0)
        .sort((a, b) => value(b.stats) - value(a.stats) || b.stats.matches - a.stats.matches)[0]
    // Per-match rate needs a minimum sample, otherwise 1 goal in 1 match tops the list.
    const minMatches = Math.max(3, Math.round(season.teamMatches * 0.3))
    return [
      { label: 'Top scorer', row: best((s) => s.goals), value: (s: PlayerSeasonStats) => `${s.goals} goals` },
      { label: 'Top assists', row: best((s) => s.assists), value: (s: PlayerSeasonStats) => `${s.assists} assists` },
      { label: 'Most appearances', row: best((s) => s.matches), value: (s: PlayerSeasonStats) => `${s.matches} matches` },
      {
        label: `Best G+A / match (min ${minMatches})`,
        row: best((s) => s.contributionsPerMatch, (s) => s.matches >= minMatches),
        value: (s: PlayerSeasonStats) => `${s.contributionsPerMatch.toFixed(2)} per match`,
      },
    ]
  }, [players, season])

  const clearFilters = () => {
    setSortBy('default')
    setSearchTerm('')
    setOnlyPlayed(false)
  }

  return (
    <div className="min-h-screen bg-cyber-dark text-cyber-light-gray">
      <Navbar />

      <PageHeader title="SQUAD_MEMBERS" command={`getPlayers({ year: ${year === 'all' ? 'null' : year} })`} />

      {/* Year + season summary */}
      <section className="py-6 bg-cyber-dark/50 border-t border-neon-green/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <YearSelect years={years} value={year} onChange={setYear} />

          {!loading && !error && (
            <>
              <div className="font-mono text-sm text-cyber-gray flex flex-wrap gap-x-6 gap-y-1">
                <span>
                  <span className="text-neon-blue">{periodLabel}:</span> {season.teamMatches} matches
                </span>
                <span>
                  <span className="text-neon-green">W{season.wins}</span>{' '}
                  <span className="text-neon-orange">D{season.draws}</span>{' '}
                  <span className="text-red-400">L{season.losses}</span>
                </span>
                <span>
                  GF {season.goalsFor} / GA {season.goalsAgainst}
                </span>
              </div>

              {season.teamMatches > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {highlights.map(({ label, row, value }) => (
                    <div key={label} className="code-block rounded-lg p-4">
                      <div className="text-[11px] uppercase tracking-wider font-mono text-cyber-gray">{label}</div>
                      {row ? (
                        <>
                          <div className="mt-1 font-mono font-bold text-neon-green truncate">{row.player.name}</div>
                          <div className="font-mono text-sm text-neon-orange">{value(row.stats)}</div>
                        </>
                      ) : (
                        <div className="mt-1 font-mono text-sm text-cyber-gray">No data</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-cyber-dark/50 border-y border-neon-green/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] gap-4 items-end">
            <label className="block">
              <span className="block text-sm font-mono text-neon-blue mb-1">search:</span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name or dev role"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="block text-sm font-mono text-neon-blue mb-1">sortBy:</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className={inputClass}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            <button
              onClick={clearFilters}
              className="px-5 py-2 bg-neon-green/20 text-neon-green border border-neon-green/30 rounded font-mono text-sm hover:bg-neon-green hover:text-cyber-dark transition-all duration-300"
            >
              clear()
            </button>
          </div>
          <label className="mt-4 inline-flex items-center gap-2 font-mono text-sm text-cyber-gray cursor-pointer">
            <input
              type="checkbox"
              checked={onlyPlayed}
              onChange={(e) => setOnlyPlayed(e.target.checked)}
              className="accent-[#64ffda]"
            />
            Only players who played in this period
          </label>
        </div>
      </section>

      {/* Players grid */}
      <section className="py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center font-mono text-cyber-gray">
              Loading squad data<span className="animate-pulse">...</span>
            </div>
          ) : error ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center border-red-500/50">
              <div className="font-mono text-red-400">Error: {error}</div>
              <button
                onClick={fetchData}
                className="mt-4 px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded font-mono hover:bg-red-500 hover:text-white transition-all duration-300"
              >
                retry()
              </button>
            </div>
          ) : visiblePlayers.length === 0 ? (
            <div className="code-block rounded-lg p-8 max-w-md mx-auto text-center">
              <div className="font-mono text-cyber-gray">No players match your criteria</div>
              <button
                onClick={clearFilters}
                className="mt-4 px-4 py-2 bg-neon-green/20 text-neon-green border border-neon-green/30 rounded font-mono hover:bg-neon-green hover:text-cyber-dark transition-all duration-300"
              >
                clearFilters()
              </button>
            </div>
          ) : (
            <>
              <p className="mb-6 font-mono text-sm text-cyber-gray">
                <span className="text-neon-blue">results:</span> {visiblePlayers.length}
                <span> / </span>
                <span className="text-neon-green">{players.length}</span> players
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {visiblePlayers.map((player, index) => (
                  <PlayerCard
                    key={String(player.id)}
                    player={player}
                    stats={statsOf(player)}
                    periodLabel={periodLabel}
                    rank={sortBy === 'default' || sortBy === 'shirtNumber' || statsOf(player)[sortBy] === 0 ? undefined : index + 1}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
