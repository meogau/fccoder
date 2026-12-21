import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import GlitchText from '@/components/GlitchText'
import TerminalAnimation from '@/components/TerminalAnimation'
import TeamTimeline from '@/components/TeamTimeline'
import { sortTimeline } from '@/lib/timeline'
import { getAllPlayers } from '@/lib/db/playerModel'
import { getTeamInfo } from '@/lib/db/teamModel'
import { getAllMatches, getUpcomingMatches } from '@/lib/db/matchModel'

// Enable ISR - revalidate every 60 seconds
export const revalidate = 60

export default async function HomePage() {
  // Fetch data directly from DynamoDB (Server-side)
  const [players, teamInfo, allMatchesResult, upcomingMatches] = await Promise.all([
    getAllPlayers({ isActive: true }),
    getTeamInfo(),
    getAllMatches(),
    getUpcomingMatches(1)
  ])

  const allMatches = allMatchesResult.data

  // Calculate team statistics
  const completedMatches = allMatches.filter(match => match.status === 'completed')
  const totalGoals = completedMatches.reduce((sum, match) => sum + match.goalsFor, 0)

  let wins = 0, draws = 0, losses = 0
  completedMatches.forEach(match => {
    if (match.goalsFor > match.goalsAgainst) wins++
    else if (match.goalsFor === match.goalsAgainst) draws++
    else losses++
  })

  const winRate = completedMatches.length > 0 ? Math.round((wins / completedMatches.length) * 100) : 0
  const nextMatch = upcomingMatches[0] || null
  const timeline = sortTimeline(teamInfo?.timeline)
  const recentCompleted = [...completedMatches].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )
  const lastMatch = recentCompleted[0] || null
  const form = recentCompleted.slice(0, 5).map(m =>
    m.goalsFor > m.goalsAgainst ? 'W' : m.goalsFor < m.goalsAgainst ? 'L' : 'D'
  )

  const teamStats = {
    totalPlayers: players.length,
    activePlayers: players.filter(p => p.isActive).length,
    totalMatches: completedMatches.length,
    totalGoals,
    wins,
    draws,
    losses,
    winRate
  }

  return (
    <div className="min-h-screen bg-cyber-dark text-cyber-light-gray">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Grid */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(rgba(100, 255, 218, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(100, 255, 218, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px'
          }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="text-center">
            <div className="mb-6">
              <GlitchText
                text="FC CODER"
                className="text-6xl md:text-8xl font-bold text-neon-green mb-4 animate-neon-pulse"
                glitchIntensity="medium"
                triggerGlitch={true}
              />
              <p className="text-xl md:text-2xl text-cyber-gray font-mono">
                <span className="text-neon-blue">//</span> Where Code Meets Football
              </p>
            </div>

            {/* Terminal Simulation (Client Component for animation) */}
            <TerminalAnimation />

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6">
              <Link
                href="/players"
                className="px-8 py-3 bg-neon-green text-cyber-dark font-mono font-bold rounded hover:bg-neon-blue hover:neon-border transition-all duration-300 transform hover:scale-105"
              >
                ./viewSquad()
              </Link>
              <Link
                href="/matches"
                className="px-8 py-3 border border-neon-green text-neon-green font-mono font-bold rounded hover:bg-neon-green hover:text-cyber-dark transition-all duration-300 transform hover:scale-105"
              >
                ./matchHistory()
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Next Match / Latest Result Section */}
      <section className="py-12 bg-cyber-darker/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold font-mono text-neon-green">
              <span className="text-cyber-gray">// </span>{nextMatch ? 'NEXT_MATCH' : 'LATEST_RESULT'}
            </h2>
          </div>
          <div className="max-w-4xl mx-auto">
            {nextMatch ? (
              <div className="code-block rounded-lg p-6">
                <div className="flex items-center mb-4">
                  <span className="text-neon-green font-mono">$</span>
                  <span className="ml-2 font-mono text-cyber-light-gray">./getNextMatch.sh</span>
                </div>
                <div className="font-mono text-sm space-y-2">
                  <div className="text-cyber-light-gray">
                    <span className="text-neon-blue">opponent:</span> &quot;{nextMatch.opponent}&quot;
                  </div>
                  <div className="text-cyber-light-gray">
                    <span className="text-neon-blue">date:</span> &quot;{new Date(nextMatch.date).toISOString()}&quot;
                  </div>
                  <div className="text-cyber-light-gray">
                    <span className="text-neon-blue">stadium:</span> &quot;{nextMatch.isHome ? '/dev/stadium/home' : '/dev/stadium/away'}&quot;
                  </div>
                  <div className="text-cyber-light-gray">
                    <span className="text-neon-blue">venue:</span> &quot;{nextMatch.venue}&quot;
                  </div>
                  <div className="text-cyber-light-gray">
                    <span className="text-neon-blue">status:</span> &quot;{nextMatch.status}&quot;
                  </div>
                </div>
              </div>
            ) : lastMatch ? (
              <Link href={`/matches/${lastMatch.id}`} className="block code-block rounded-lg p-6 hover:border-neon-green transition-colors duration-300">
                <p className="font-mono text-xs text-cyber-gray mb-4">
                  No upcoming match scheduled. Last played {new Date(lastMatch.date).toLocaleDateString('en-GB')}
                </p>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-mono text-cyber-gray text-sm">FC Coder vs</div>
                    <div className="font-mono text-xl text-neon-green font-bold truncate">{lastMatch.opponent}</div>
                    <div className="font-mono text-xs text-cyber-gray mt-1 truncate">📍 {lastMatch.venue}</div>
                  </div>
                  <div className={`font-mono text-4xl font-bold tabular-nums ${
                    lastMatch.goalsFor > lastMatch.goalsAgainst ? 'text-neon-green'
                      : lastMatch.goalsFor < lastMatch.goalsAgainst ? 'text-red-400' : 'text-neon-orange'
                  }`}>
                    {lastMatch.goalsFor}<span className="text-cyber-gray mx-1">-</span>{lastMatch.goalsAgainst}
                  </div>
                </div>
              </Link>
            ) : (
              <div className="code-block rounded-lg p-6 font-mono text-cyber-gray text-center">
                No matches yet
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Team Info Section */}
      {teamInfo && (
        <section className="py-16 bg-cyber-dark/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold font-mono text-neon-green mb-4">
                <span className="text-cyber-gray">// </span>ABOUT_THE_TEAM
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Team Cover Photo */}
              <div className="order-2 lg:order-1">
                <div className="code-block rounded-lg overflow-hidden">
                  {teamInfo.coverPhoto ? (
                    <div className="relative">
                      <Image
                        src={teamInfo.coverPhoto}
                        alt="FC Coder Team"
                        width={800}
                        height={600}
                        className="w-full h-80 object-cover"
                        priority
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-cyber-dark/80 via-transparent to-transparent"></div>
                      <div className="absolute bottom-4 left-4">
                        <div className="font-mono text-neon-green font-bold text-lg">
                          {teamInfo.name}
                        </div>
                        <div className="font-mono text-cyber-gray text-sm">
                          Est. {teamInfo.foundedYear} • {teamInfo.location}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-80 bg-cyber-darker/50 border-2 border-dashed border-neon-green/30 flex flex-col items-center justify-center">
                      <div className="text-6xl mb-4">⚽</div>
                      <div className="font-mono text-neon-green font-bold text-lg">
                        {teamInfo.name}
                      </div>
                      <div className="font-mono text-cyber-gray text-sm">
                        Est. {teamInfo.foundedYear} • {teamInfo.location}
                      </div>
                      <div className="font-mono text-cyber-gray text-xs mt-2">
                        Team photo coming soon...
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Team Biography */}
              <div className="order-1 lg:order-2">
                <div className="code-block rounded-lg p-8">
                  <h3 className="text-xl font-mono text-neon-green mb-6">
                    <span className="text-cyber-gray">// </span>OUR_STORY
                  </h3>

                  <div className="font-mono text-cyber-light-gray text-base leading-relaxed mb-6">
                    {teamInfo.biography.split('\n').map((paragraph, index) => (
                      <p key={index} className="mb-4 last:mb-0">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Journey Timeline Section */}
      {timeline.length > 0 && (
        <section className="py-16 bg-cyber-darker/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold font-mono text-neon-green mb-4">
                <span className="text-cyber-gray">// </span>OUR_JOURNEY
              </h2>
              <p className="font-mono text-cyber-gray">
                <span className="text-neon-green">$</span> git log --graph --reverse
              </p>
            </div>
            <TeamTimeline entries={timeline} />
          </div>
        </section>
      )}

      {/* Stats Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold font-mono text-neon-green mb-4">
              <span className="text-cyber-gray">// </span>TEAM_STATS
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <div className="code-block rounded-lg p-6 text-center scanline">
              <div className="font-mono text-neon-blue text-base mb-2">SQUAD_SIZE</div>
              <div className="text-4xl font-bold text-neon-green mb-2">
                {teamStats.activePlayers}
              </div>
              <div className="text-cyber-gray text-sm">
                Active Players ({teamStats.totalPlayers} total)
              </div>
            </div>

            <div className="code-block rounded-lg p-6 text-center scanline">
              <div className="font-mono text-neon-blue text-lg mb-2">GOALS_SCORED</div>
              <div className="text-4xl font-bold text-neon-green mb-2">
                {teamStats.totalGoals}
              </div>
              <div className="text-cyber-gray text-sm">Total Goals Scored</div>
            </div>

            <div className="code-block rounded-lg p-6 text-center scanline">
              <div className="font-mono text-neon-blue text-lg mb-2">MATCHES_PLAYED</div>
              <div className="text-4xl font-bold text-neon-green mb-2">
                {teamStats.totalMatches}
              </div>
              <div className="text-cyber-gray text-sm">
                W:{teamStats.wins} D:{teamStats.draws} L:{teamStats.losses}
              </div>
            </div>

            <div className="code-block rounded-lg p-6 text-center scanline">
              <div className="font-mono text-neon-blue text-lg mb-2">WIN_RATE</div>
              <div className="text-4xl font-bold text-neon-green mb-2">
                {teamStats.winRate}%
              </div>
              <div className="text-cyber-gray text-sm">Win rate</div>
              {form.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-1" aria-label="Last 5 matches, newest first" title="Last 5 matches, newest first">
                  {form.map((r, i) => (
                    <span
                      key={i}
                      className={`w-6 h-6 rounded text-xs font-mono font-bold flex items-center justify-center ${
                        r === 'W' ? 'bg-neon-green text-cyber-dark' : r === 'L' ? 'bg-red-400 text-cyber-dark' : 'bg-neon-orange text-cyber-dark'
                      }`}
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-cyber-darker py-8 border-t border-neon-green/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-mono text-cyber-gray">
            <span className="text-neon-green">©</span> Since 2018 FC Coder.
            <span className="text-neon-blue"> // </span>
            Compiled with ❤️ and ⚽
          </p>
        </div>
      </footer>
    </div>
  )
}
