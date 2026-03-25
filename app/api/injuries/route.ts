import { NextRequest, NextResponse } from 'next/server'
import { Sport, InjuryReport } from '@/app/lib/types'

// ESPN injury RSS feeds
const ESPN_FEEDS: Record<Sport, string> = {
  nba: 'https://www.espn.com/espn/rss/nba/news',
  nfl: 'https://www.espn.com/espn/rss/nfl/news',
  nhl: 'https://www.espn.com/espn/rss/nhl/news',
}

// Known injury status keywords
const STATUS_KEYWORDS = ['out', 'doubtful', 'questionable', 'probable', 'injured', 'day-to-day', 'gtd']

function parseInjuryFromTitle(title: string, sport: Sport): InjuryReport | null {
  const lower = title.toLowerCase()
  if (!STATUS_KEYWORDS.some(k => lower.includes(k))) return null

  let status: InjuryReport['status'] = 'Questionable'
  if (lower.includes(' out ') || lower.includes('ruled out') || lower.includes('will miss')) status = 'Out'
  else if (lower.includes('doubtful')) status = 'Doubtful'
  else if (lower.includes('probable') || lower.includes('expected to play')) status = 'Probable'
  else if (lower.includes('questionable') || lower.includes('day-to-day') || lower.includes('gtd')) status = 'Questionable'

  return {
    player: title.split(' ')[0] + ' ' + title.split(' ')[1],
    team: '',
    status,
    detail: title,
    sport,
  }
}

async function fetchRSS(sport: Sport): Promise<InjuryReport[]> {
  try {
    const res = await fetch(ESPN_FEEDS[sport], {
      next: { revalidate: 1800 }, // 30 min cache
      headers: { 'User-Agent': 'Mozilla/5.0' },
    })
    if (!res.ok) throw new Error(`${res.status}`)
    const xml = await res.text()

    // Parse titles from RSS XML
    const titles = [...xml.matchAll(/<title><!\[CDATA\[(.+?)\]\]><\/title>/g)]
      .map(m => m[1])
      .filter(t => t.length > 10)

    const reports: InjuryReport[] = []
    for (const title of titles.slice(0, 30)) {
      const r = parseInjuryFromTitle(title, sport)
      if (r) reports.push(r)
    }
    return reports
  } catch {
    return []
  }
}

// Fallback static injury data for when RSS is unavailable
const MOCK_INJURIES: Record<Sport, InjuryReport[]> = {
  nba: [
    { player: 'Kawhi Leonard', team: 'LAC', status: 'Out', detail: 'Knee — season-ending', sport: 'nba' },
    { player: 'Zion Williamson', team: 'NOP', status: 'Out', detail: 'Hamstring — indefinite', sport: 'nba' },
    { player: 'Paolo Banchero', team: 'ORL', status: 'Questionable', detail: 'Oblique — game-time decision', sport: 'nba' },
    { player: 'Karl-Anthony Towns', team: 'NYK', status: 'Probable', detail: 'Knee — expected to play', sport: 'nba' },
  ],
  nfl: [
    { player: 'Christian McCaffrey', team: 'SF', status: 'Questionable', detail: 'Hamstring — limited practice', sport: 'nfl' },
    { player: 'Davante Adams', team: 'NYJ', status: 'Out', detail: 'Ankle — ruled out', sport: 'nfl' },
  ],
  nhl: [
    { player: 'Nathan MacKinnon', team: 'COL', status: 'Probable', detail: 'Upper body — day-to-day', sport: 'nhl' },
    { player: 'David Pastrnak', team: 'BOS', status: 'Questionable', detail: 'Lower body — game-time', sport: 'nhl' },
  ],
}

export async function GET(req: NextRequest) {
  const sport = (new URL(req.url).searchParams.get('sport') || 'nba') as Sport
  const injuries = await fetchRSS(sport)
  const result = injuries.length > 0 ? injuries : MOCK_INJURIES[sport]
  return NextResponse.json({ injuries: result, source: injuries.length > 0 ? 'espn' : 'mock' })
}
