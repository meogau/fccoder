import { IMatch } from '@/models/Match'

export type YearFilter = 'all' | number

export interface PlayerSeasonStats {
  matches: number
  starts: number
  goals: number
  assists: number
  contributions: number
  yellowCards: number
  redCards: number
  wins: number
  /** % of the team's completed matches in the period the player appeared in */
  attendanceRate: number
  winRate: number
  goalsPerMatch: number
  contributionsPerMatch: number
}

export const EMPTY_STATS: PlayerSeasonStats = {
  matches: 0,
  starts: 0,
  goals: 0,
  assists: 0,
  contributions: 0,
  yellowCards: 0,
  redCards: 0,
  wins: 0,
  attendanceRate: 0,
  winRate: 0,
  goalsPerMatch: 0,
  contributionsPerMatch: 0,
}

const yearOf = (match: IMatch) => new Date(match.date).getFullYear()

/** Years that have at least one match, newest first. */
export function getAvailableYears(matches: IMatch[]): number[] {
  return Array.from(new Set(matches.map(yearOf))).sort((a, b) => b - a)
}

export function filterMatchesByYear(matches: IMatch[], year: YearFilter): IMatch[] {
  return year === 'all' ? matches : matches.filter((m) => yearOf(m) === year)
}

export interface SeasonSummary {
  teamMatches: number
  wins: number
  draws: number
  losses: number
  goalsFor: number
  goalsAgainst: number
  stats: Record<string, PlayerSeasonStats>
}

/** Aggregates completed matches of the given year into per-player stats. */
export function computeSeason(matches: IMatch[], year: YearFilter): SeasonSummary {
  const completed = filterMatchesByYear(matches, year).filter((m) => m.status === 'completed')
  const raw: Record<string, PlayerSeasonStats> = {}
  let wins = 0
  let draws = 0
  let losses = 0
  let goalsFor = 0
  let goalsAgainst = 0

  for (const match of completed) {
    const result =
      match.goalsFor > match.goalsAgainst ? 'win' : match.goalsFor < match.goalsAgainst ? 'loss' : 'draw'
    if (result === 'win') wins++
    else if (result === 'loss') losses++
    else draws++
    goalsFor += match.goalsFor
    goalsAgainst += match.goalsAgainst

    for (const stat of match.playerStats || []) {
      const s = raw[stat.playerId] || (raw[stat.playerId] = { ...EMPTY_STATS })
      s.matches++
      if (stat.isStarter) s.starts++
      s.goals += stat.goals || 0
      s.assists += stat.assists || 0
      s.yellowCards += stat.yellowCards || 0
      s.redCards += stat.redCards || 0
      if (result === 'win') s.wins++
    }
  }

  const teamMatches = completed.length
  for (const s of Object.values(raw)) {
    s.contributions = s.goals + s.assists
    s.attendanceRate = teamMatches ? Math.round((s.matches / teamMatches) * 100) : 0
    s.winRate = s.matches ? Math.round((s.wins / s.matches) * 100) : 0
    s.goalsPerMatch = s.matches ? s.goals / s.matches : 0
    s.contributionsPerMatch = s.matches ? s.contributions / s.matches : 0
  }

  return { teamMatches, wins, draws, losses, goalsFor, goalsAgainst, stats: raw }
}
