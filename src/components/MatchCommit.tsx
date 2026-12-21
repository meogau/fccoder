'use client'

import Link from 'next/link'
import { IMatch } from '@/models/Match'

interface MatchCommitProps {
  match: IMatch
}

type Result = 'WIN' | 'LOSS' | 'DRAW' | 'SCHEDULED' | 'LIVE' | 'CANCELLED'

const STYLES: Record<Result, { text: string; dot: string; icon: string }> = {
  WIN: { text: 'text-neon-green', dot: 'bg-neon-green', icon: '✅' },
  LOSS: { text: 'text-red-400', dot: 'bg-red-400', icon: '❌' },
  DRAW: { text: 'text-neon-orange', dot: 'bg-neon-orange', icon: '⚖' },
  LIVE: { text: 'text-neon-blue animate-pulse', dot: 'bg-neon-blue', icon: '🔴' },
  SCHEDULED: { text: 'text-cyber-gray', dot: 'bg-cyber-gray', icon: '📅' },
  CANCELLED: { text: 'text-red-400', dot: 'bg-red-400', icon: '🚫' },
}

export default function MatchCommit({ match }: MatchCommitProps) {
  const getResult = (): Result => {
    if (match.status === 'scheduled') return 'SCHEDULED'
    if (match.status === 'live') return 'LIVE'
    if (match.status === 'cancelled') return 'CANCELLED'
    if (match.goalsFor > match.goalsAgainst) return 'WIN'
    if (match.goalsFor < match.goalsAgainst) return 'LOSS'
    return 'DRAW'
  }

  const result = getResult()
  const style = STYLES[result]
  const showScore = match.status === 'completed' || match.status === 'live'
  const date = new Date(match.date)
  const goals = (match.playerStats || []).reduce((sum, p) => sum + p.goals, 0)
  const assists = (match.playerStats || []).reduce((sum, p) => sum + p.assists, 0)

  const getCommitMessage = () => {
    switch (result) {
      case 'WIN': return 'Deployed a victory'
      case 'LOSS': return 'Refactoring needed after this result'
      case 'DRAW': return 'Merged with a draw'
      case 'LIVE': return 'Currently debugging live'
      case 'SCHEDULED': return 'Scheduled deployment'
      case 'CANCELLED': return 'Rollback: match cancelled'
    }
  }

  return (
    <Link href={`/matches/${match.id}`} className="block hover:bg-cyber-darker/40 transition-colors duration-200 p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {/* Result marker */}
        <div className="hidden sm:flex flex-col items-center w-6">
          <span className={`w-3 h-3 rounded-full ${style.dot}`} />
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <span className={`font-bold px-2 py-0.5 rounded border border-current/40 ${style.text}`}>
              {style.icon} {result}
            </span>
            <span className="text-cyber-gray">commit {String(match.id).substring(0, 8)}</span>
          </div>
          <h3 className="mt-2 font-mono text-base sm:text-lg text-cyber-light-gray truncate">
            vs <span className="text-neon-green font-bold">{match.opponent}</span>
          </h3>
          <p className="mt-0.5 text-xs font-mono text-cyber-gray italic">{getCommitMessage()}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-cyber-gray">
            <span>{match.isHome ? '🏠 Home' : '✈ Away'}</span>
            <span className="truncate max-w-full">📍 {match.venue}</span>
            {match.status === 'completed' && match.playerStats?.length > 0 && (
              <span>
                👥 {match.playerStats.length}
                {goals > 0 && <span className="ml-2">⚽ {goals}</span>}
                {assists > 0 && <span className="ml-2">🎯 {assists}</span>}
              </span>
            )}
          </div>
        </div>

        {/* Score + date */}
        <div className="text-right shrink-0">
          {showScore ? (
            <div className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${style.text}`}>
              {match.goalsFor}
              <span className="text-cyber-gray mx-1">-</span>
              {match.goalsAgainst}
            </div>
          ) : (
            <div className="font-mono text-lg text-cyber-gray">vs</div>
          )}
          <div className="mt-1 text-xs font-mono text-cyber-gray">{date.toLocaleDateString('en-GB')}</div>
          <div className="text-xs font-mono text-cyber-gray">
            {date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    </Link>
  )
}
