'use client'

import Link from 'next/link'
import { IPlayer } from '@/models/Player'
import { PlayerSeasonStats, EMPTY_STATS } from '@/lib/playerStats'

interface PlayerCardProps {
  player: IPlayer
  /** Stats for the selected period. Falls back to zeros. */
  stats?: PlayerSeasonStats
  /** 1-based rank in the current sort; top 3 get a medal. */
  rank?: number
  /** Label of the selected period, e.g. "2026" or "All time". */
  periodLabel?: string
}

const POSITION_STYLES: Record<string, string> = {
  Goalkeeper: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10',
  Defender: 'text-blue-400 border-blue-400/30 bg-blue-400/10',
  Midfielder: 'text-green-400 border-green-400/30 bg-green-400/10',
  Forward: 'text-red-400 border-red-400/30 bg-red-400/10',
}

const MEDALS = ['🥇', '🥈', '🥉']

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return (parts[parts.length - 1]?.[0] || '?').toUpperCase()
}

export default function PlayerCard({ player, stats = EMPTY_STATS, rank, periodLabel }: PlayerCardProps) {
  const positionStyle = POSITION_STYLES[player.position] || 'text-cyber-light-gray border-cyber-gray/30'
  const hasPlayed = stats.matches > 0
  const isLeader = player.teamRole === 'captain' || player.teamRole === 'vice-captain'

  return (
    <Link href={`/players/${player.id}`} className="block h-full group">
      <div
        className={`code-block rounded-lg p-5 h-full flex flex-col transition-all duration-300 group-hover:border-neon-green group-hover:-translate-y-1 ${
          hasPlayed ? '' : 'opacity-60 group-hover:opacity-100'
        }`}
      >
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-full overflow-hidden border border-neon-green/50 bg-neon-green/10 flex items-center justify-center">
              {player.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={player.avatar} alt={player.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-neon-green font-mono font-bold text-xl">{getInitials(player.name)}</span>
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 min-w-[1.5rem] h-6 px-1 bg-neon-green rounded-full flex items-center justify-center border-2 border-cyber-dark">
              <span className="text-cyber-dark font-mono font-bold text-xs">{player.shirtNumber}</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-neon-green font-mono font-bold text-base leading-snug line-clamp-2 min-h-[2.75rem]">
                {player.name}
              </h3>
              {rank && rank <= 3 && hasPlayed ? (
                <span className="text-xl leading-none" title={`Rank ${rank}`}>
                  {MEDALS[rank - 1]}
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded border text-xs font-mono ${positionStyle}`}>
                {player.position}
              </span>
              {isLeader && (
                <span
                  className={`px-2 py-0.5 rounded border text-xs font-mono font-bold ${
                    player.teamRole === 'captain'
                      ? 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10'
                      : 'text-blue-400 border-blue-400/30 bg-blue-400/10'
                  }`}
                >
                  {player.teamRole === 'captain' ? '👑 Captain' : '⭐ Vice'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Dev role */}
        <p className="mt-3 text-xs font-mono text-cyber-gray truncate">
          <span className="text-neon-blue">&lt;/&gt;</span> {player.devRole}
        </p>

        {/* Stats */}
        <div className="mt-auto pt-4">
          <div className="pt-4 border-t border-neon-green/20">
            {periodLabel && (
              <p className="text-[10px] uppercase tracking-wider font-mono text-cyber-gray mb-2">{periodLabel}</p>
            )}
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              <Stat label="MP" value={stats.matches} />
              <Stat label="G" value={stats.goals} highlight={stats.goals > 0} />
              <Stat label="A" value={stats.assists} highlight={stats.assists > 0} />
              <Stat label="G+A" value={stats.contributions} highlight={stats.contributions > 0} />
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

function Stat({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div>
      <div className={`text-lg font-bold ${highlight ? 'text-neon-green' : 'text-cyber-light-gray'}`}>{value}</div>
      <div className="text-[10px] text-cyber-gray">{label}</div>
    </div>
  )
}
