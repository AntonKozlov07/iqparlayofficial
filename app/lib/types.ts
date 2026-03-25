export type Sport = 'nba' | 'nfl' | 'nhl'
export type RiskTier = 'safe' | 'moderate' | 'risky' | 'longshot'

export interface Game {
  id: string
  rawId: string
  sport: Sport
  homeTeam: string
  awayTeam: string
  homeTeamFull: string
  awayTeamFull: string
  commenceTime: string
  homeML: number
  awayML: number
  homeMLDK?: number
  awayMLDK?: number
  homeSpread?: number
  awaySpread?: number
  total?: number
  homeWinProb: number
  awayWinProb: number
  status: 'upcoming' | 'live' | 'final'
  homeScore?: number
  awayScore?: number
  period?: string
  clock?: string
  homeMLOpen?: number
  awayMLOpen?: number
}

export interface Prop {
  id: string
  eventId: string
  gameLabel: string
  player: string
  market: string
  marketLabel: string
  line: number
  overOdds: number
  underOdds: number
  overOddsDK?: number
  underOddsDK?: number
  overProb: number
  underProb: number
}

export interface SlipLeg {
  id: string
  desc: string
  odds: string
  game: string
  sport: Sport
  winProb: number | null
  tier: RiskTier
  placedAt?: number
}

export interface SavedParlay {
  id: string
  legs: SlipLeg[]
  stake: number
  potentialPayout: number
  multiplier: number
  placedAt: number
  result: 'pending' | 'hit' | 'miss'
  actualPayout?: number
}

export interface SuggestedParlay {
  tier: RiskTier
  label: string
  tagline: string
  legs: SlipLeg[]
  hitProb: number
  multiplier: number
}

export interface InjuryReport {
  player: string
  team: string
  status: 'Out' | 'Doubtful' | 'Questionable' | 'Probable'
  detail: string
  sport: Sport
}
