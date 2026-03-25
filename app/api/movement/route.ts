import { NextRequest, NextResponse } from 'next/server'
import { Sport } from '@/app/lib/types'

const SPORT_KEYS: Record<Sport, string> = {
  nba: 'basketball_nba',
  nfl: 'americanfootball_nfl',
  nhl: 'icehockey_nhl',
}

// In-memory open line cache (resets on server restart, good enough for personal use)
const openLines: Record<string, { home: number; away: number; ts: number }> = {}

function priceToML(p: number) {
  if (p >= 2) return Math.round((p - 1) * 100)
  return Math.round(-100 / (p - 1))
}

export async function GET(req: NextRequest) {
  const sport = (new URL(req.url).searchParams.get('sport') || 'nba') as Sport
  const key = process.env.ODDS_API_KEY
  if (!key || key === 'your_key_here') {
    return NextResponse.json({ movement: [], source: 'mock' })
  }
  try {
    const url = `https://api.the-odds-api.com/v4/sports/${SPORT_KEYS[sport]}/odds/?apiKey=${key}&regions=us&markets=h2h&bookmakers=fanduel&oddsFormat=american`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`${res.status}`)
    const games = await res.json()

    const movement = games.map((g: any) => {
      const fd = g.bookmakers?.[0]
      const h2h = fd?.markets?.find((m: any) => m.key === 'h2h')
      if (!h2h) return null

      const homeOut = h2h.outcomes.find((o: any) => o.name === g.home_team)
      const awayOut = h2h.outcomes.find((o: any) => o.name === g.away_team)
      if (!homeOut || !awayOut) return null

      const homeML = priceToML(homeOut.price)
      const awayML = priceToML(awayOut.price)
      const gid = g.id

      // Store open line if we haven't seen this game before
      if (!openLines[gid]) {
        openLines[gid] = { home: homeML, away: awayML, ts: Date.now() }
      }

      const open = openLines[gid]
      const homeChange = homeML - open.home
      const awayChange = awayML - open.away

      return {
        gameId: gid,
        homeTeam: g.home_team,
        awayTeam: g.away_team,
        commenceTime: g.commence_time,
        homeML, awayML,
        homeMLOpen: open.home,
        awayMLOpen: open.away,
        homeChange,
        awayChange,
        homeDirection: homeChange > 3 ? 'up' : homeChange < -3 ? 'down' : 'flat',
        awayDirection: awayChange > 3 ? 'up' : awayChange < -3 ? 'down' : 'flat',
      }
    }).filter(Boolean)

    return NextResponse.json({ movement, source: 'live' })
  } catch (e: any) {
    return NextResponse.json({ movement: [], source: 'error', error: e.message })
  }
}
