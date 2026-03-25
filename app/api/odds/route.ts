import { NextRequest, NextResponse } from 'next/server'
import { Sport } from '@/app/lib/types'
import type { Game } from '@/app/lib/types'
import { priceToML, removeVig } from '@/app/lib/odds'
import { MOCK_GAMES } from '@/app/lib/mockData'

const SPORT_KEYS: Record<Sport, string> = {
  nba: 'basketball_nba',
  nfl: 'americanfootball_nfl',
  nhl: 'icehockey_nhl',
}

const ABBREV: Record<string, string> = {
  'Los Angeles Lakers':'LAL','Indiana Pacers':'IND','Oklahoma City Thunder':'OKC',
  'Boston Celtics':'BOS','Chicago Bulls':'CHI','Philadelphia 76ers':'PHI',
  'Miami Heat':'MIA','Cleveland Cavaliers':'CLE','San Antonio Spurs':'SAS',
  'Memphis Grizzlies':'MEM','Dallas Mavericks':'DAL','Denver Nuggets':'DEN',
  'Atlanta Hawks':'ATL','Detroit Pistons':'DET','Utah Jazz':'UTA',
  'Washington Wizards':'WAS','Houston Rockets':'HOU','Minnesota Timberwolves':'MIN',
  'Portland Trail Blazers':'POR','Milwaukee Bucks':'MIL','Sacramento Kings':'SAC',
  'Charlotte Hornets':'CHA','New Orleans Pelicans':'NOP','Brooklyn Nets':'BKN',
  'New York Knicks':'NYK','Toronto Raptors':'TOR','Golden State Warriors':'GSW',
  'Los Angeles Clippers':'LAC','Phoenix Suns':'PHX','Orlando Magic':'ORL',
  'Kansas City Chiefs':'KC','Los Angeles Chargers':'LAC','Dallas Cowboys':'DAL',
  'Philadelphia Eagles':'PHI','San Francisco 49ers':'SF','Seattle Seahawks':'SEA',
  'Buffalo Bills':'BUF','New England Patriots':'NE','Baltimore Ravens':'BAL',
  'Cincinnati Bengals':'CIN','Pittsburgh Steelers':'PIT','Cleveland Browns':'CLE',
  'Toronto Maple Leafs':'TOR','Boston Bruins':'BOS','Edmonton Oilers':'EDM',
  'Vancouver Canucks':'VAN','New York Rangers':'NYR','Pittsburgh Penguins':'PIT',
  'Florida Panthers':'FLA','Tampa Bay Lightning':'TB','Colorado Avalanche':'COL',
  'Vegas Golden Knights':'VGK','Carolina Hurricanes':'CAR','New Jersey Devils':'NJD',
}

function abbrev(name: string): string {
  if (ABBREV[name]) return ABBREV[name]
  const words = name.trim().split(' ')
  return words[words.length - 1].slice(0, 3).toUpperCase()
}

export async function GET(req: NextRequest) {
  const sport = (new URL(req.url).searchParams.get('sport') || 'nba') as Sport
  const key = process.env.ODDS_API_KEY

  if (!key || key === 'your_key_here' || process.env.USE_MOCK_DATA === 'true') {
    return NextResponse.json({ games: MOCK_GAMES.filter(g => g.sport === sport), source: 'mock' })
  }

  try {
    const sportKey = SPORT_KEYS[sport]
    // Fetch both FanDuel AND DraftKings in a single call
    const url = `https://api.the-odds-api.com/v4/sports/${sportKey}/odds/?apiKey=${key}&regions=us&markets=h2h,spreads,totals&bookmakers=fanduel,draftkings&oddsFormat=american`
    const res = await fetch(url, { next: { revalidate: 300 } })
    if (!res.ok) throw new Error(`${res.status}`)
    const data = await res.json()

    const games: Game[] = data.map((g: any) => {
      const fd = g.bookmakers?.find((b: any) => b.key === 'fanduel') || g.bookmakers?.[0]
      const dk = g.bookmakers?.find((b: any) => b.key === 'draftkings')

      const h2h = fd?.markets?.find((m: any) => m.key === 'h2h')
      const spreads = fd?.markets?.find((m: any) => m.key === 'spreads')
      const totals = fd?.markets?.find((m: any) => m.key === 'totals')
      const dkH2h = dk?.markets?.find((m: any) => m.key === 'h2h')

      const homeOut = h2h?.outcomes?.find((o: any) => o.name === g.home_team)
      const awayOut = h2h?.outcomes?.find((o: any) => o.name === g.away_team)
      const homeML = homeOut ? priceToML(homeOut.price) : -110
      const awayML = awayOut ? priceToML(awayOut.price) : -110

      const dkHomeOut = dkH2h?.outcomes?.find((o: any) => o.name === g.home_team)
      const dkAwayOut = dkH2h?.outcomes?.find((o: any) => o.name === g.away_team)

      const { home: hwp, away: awp } = removeVig(homeML, awayML)
      const homeSpread = spreads?.outcomes?.find((o: any) => o.name === g.home_team)?.point
      const total = totals?.outcomes?.find((o: any) => o.name === 'Over')?.point

      return {
        id: `${sport}_${g.id}`,
        rawId: g.id,
        sport,
        homeTeam: abbrev(g.home_team),
        awayTeam: abbrev(g.away_team),
        homeTeamFull: g.home_team,
        awayTeamFull: g.away_team,
        commenceTime: g.commence_time,
        homeML, awayML,
        homeMLDK: dkHomeOut ? priceToML(dkHomeOut.price) : undefined,
        awayMLDK: dkAwayOut ? priceToML(dkAwayOut.price) : undefined,
        homeWinProb: Math.round(hwp * 100),
        awayWinProb: Math.round(awp * 100),
        homeSpread,
        awaySpread: homeSpread ? -homeSpread : undefined,
        total,
        status: 'upcoming',
      } as Game
    })

    return NextResponse.json({
      games,
      source: 'live',
      remaining: res.headers.get('x-requests-remaining'),
    })
  } catch (e: any) {
    return NextResponse.json({
      games: MOCK_GAMES.filter(g => g.sport === sport),
      source: 'mock_fallback',
      error: e.message,
    })
  }
}
