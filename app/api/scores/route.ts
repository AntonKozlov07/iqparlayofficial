import { NextRequest, NextResponse } from 'next/server'
import { Sport } from '@/app/lib/types'

const SPORT_KEYS: Record<Sport, string> = {
  nba: 'basketball_nba',
  nfl: 'americanfootball_nfl',
  nhl: 'icehockey_nhl',
}

export async function GET(req: NextRequest) {
  const sport = (new URL(req.url).searchParams.get('sport') || 'nba') as Sport
  const key = process.env.ODDS_API_KEY
  if (!key || key === 'your_key_here') {
    return NextResponse.json({ scores: [], source: 'mock' })
  }
  try {
    const url = `https://api.the-odds-api.com/v4/sports/${SPORT_KEYS[sport]}/scores/?daysFrom=1&apiKey=${key}`
    const res = await fetch(url, { next: { revalidate: 60 } })
    if (!res.ok) throw new Error(`${res.status}`)
    const data = await res.json()
    return NextResponse.json({ scores: data, source: 'live' })
  } catch (e: any) {
    return NextResponse.json({ scores: [], source: 'error', error: e.message })
  }
}
