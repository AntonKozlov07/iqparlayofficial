import { NextRequest, NextResponse } from 'next/server'
import { Prop } from '@/app/lib/types'
import { priceToML, mlToImplied } from '@/app/lib/odds'
import { MOCK_PROPS } from '@/app/lib/mockData'

// All markets we request per sport
const MARKETS: Record<string, string[]> = {
  nba: ['player_points','player_rebounds','player_assists','player_threes','player_blocks','player_steals'],
  nfl: ['player_pass_yds','player_rush_yds','player_reception_yds','player_pass_tds','player_rush_attempts','player_receptions'],
  nhl: ['player_points','player_goals','player_assists','player_shots_on_goal'],
}

const MARKET_LABELS: Record<string, string> = {
  player_points: 'Points', player_rebounds: 'Rebounds', player_assists: 'Assists',
  player_threes: '3-Pointers', player_blocks: 'Blocks', player_steals: 'Steals',
  player_pass_yds: 'Pass Yards', player_rush_yds: 'Rush Yards',
  player_reception_yds: 'Rec. Yards', player_pass_tds: 'Pass TDs',
  player_rush_attempts: 'Rush Attempts', player_receptions: 'Receptions',
  player_goals: 'Goals', player_shots_on_goal: 'Shots on Goal',
}

export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams
  const eventId = params.get('eventId')   // The Odds API game id (raw, without sport_ prefix)
  const sport = params.get('sport') || 'nba'
  const key = process.env.ODDS_API_KEY

  if (!eventId || !key || key === 'your_key_here' || process.env.USE_MOCK_DATA === 'true') {
    const filtered = eventId
      ? MOCK_PROPS.filter(p => p.eventId.includes(eventId.replace(/^(nba|nfl|nhl)_/, '')))
      : MOCK_PROPS.filter(p => p.eventId.startsWith(sport + '_'))
    return NextResponse.json({ props: filtered.length ? filtered : MOCK_PROPS.filter(p => p.eventId.startsWith(sport + '_')), source: 'mock' })
  }

  const markets = MARKETS[sport] || MARKETS.nba
  const sportKeys: Record<string, string> = { nba: 'basketball_nba', nfl: 'americanfootball_nfl', nhl: 'icehockey_nhl' }

  try {
    const url = `https://api.the-odds-api.com/v4/sports/${sportKeys[sport]}/events/${eventId}/odds?apiKey=${key}&regions=us&markets=${markets.join(',')}&bookmakers=fanduel&oddsFormat=american`
    const res = await fetch(url, { next: { revalidate: 600 } })
    if (!res.ok) throw new Error(`${res.status}`)

    const data = await res.json()
    const fd = data.bookmakers?.[0]
    if (!fd) throw new Error('no bookmaker data')

    const props: Prop[] = []

    fd.markets.forEach((mkt: any) => {
      const label = MARKET_LABELS[mkt.key] || mkt.key

      // Group outcomes by player name + description
      const players: Record<string, { over?: any; under?: any }> = {}
      mkt.outcomes.forEach((o: any) => {
        const pName = o.description || o.name
        if (!players[pName]) players[pName] = {}
        if (o.name === 'Over') players[pName].over = o
        else if (o.name === 'Under') players[pName].under = o
      })

      Object.entries(players).forEach(([player, sides]) => {
        if (!sides.over || !sides.under) return
        const overML = priceToML(sides.over.price)
        const underML = priceToML(sides.under.price)
        const oi = mlToImplied(overML)
        const ui = mlToImplied(underML)
        const t = oi + ui

        props.push({
          id: `${eventId}_${mkt.key}_${player.replace(/\s+/g,'_').toLowerCase()}`,
          eventId: `${sport}_${eventId}`,
          gameLabel: `${data.away_team} @ ${data.home_team}`,
          player,
          market: mkt.key,
          marketLabel: label,
          line: sides.over.point ?? sides.under.point ?? 0,
          overOdds: overML,
          underOdds: underML,
          overProb: Math.round((oi / t) * 100) / 100,
          underProb: Math.round((ui / t) * 100) / 100,
        })
      })
    })

    return NextResponse.json({ props, source: 'live' })
  } catch (e: any) {
    const fallback = MOCK_PROPS.filter(p => p.eventId.startsWith(sport + '_'))
    return NextResponse.json({ props: fallback, source: 'mock_fallback', error: e.message })
  }
}
