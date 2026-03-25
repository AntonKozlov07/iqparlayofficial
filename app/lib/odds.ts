import { RiskTier } from './types'

export function mlToDecimal(ml: number): number {
  if (ml > 0) return ml / 100 + 1
  return 100 / Math.abs(ml) + 1
}

export function fmtOdds(ml: number): string {
  return ml > 0 ? `+${ml}` : `${ml}`
}

export function mlToImplied(ml: number): number {
  if (ml > 0) return 100 / (ml + 100)
  return Math.abs(ml) / (Math.abs(ml) + 100)
}

export function removeVig(home: number, away: number): { home: number; away: number } {
  const hi = mlToImplied(home)
  const ai = mlToImplied(away)
  const total = hi + ai
  return { home: hi / total, away: ai / total }
}

export function parlayMultiplier(odds: number[]): number {
  return odds.reduce((acc, ml) => acc * mlToDecimal(ml), 1)
}

export function combinedHitProb(probs: number[]): number {
  return probs.reduce((acc, p) => acc * p, 1)
}

export function calcEV(stake: number, payout: number, hitProb: number): number {
  return hitProb * payout - (1 - hitProb) * stake
}

export function riskTier(hitProb: number): RiskTier {
  if (hitProb > 0.55) return 'safe'
  if (hitProb > 0.30) return 'moderate'
  if (hitProb > 0.10) return 'risky'
  return 'longshot'
}

export const TIER_META: Record<RiskTier, { label: string; color: string; textColor: string; tagline: string }> = {
  safe:     { label: 'Safe',      color: '#3a5c3a', textColor: '#8ab88a', tagline: 'High hit chance, modest return' },
  moderate: { label: 'Moderate',  color: '#5c4a2a', textColor: '#c8a060', tagline: 'Balanced risk and reward' },
  risky:    { label: 'Risky',     color: '#5c3a2a', textColor: '#c07850', tagline: 'Low hit chance, strong return' },
  longshot: { label: 'Long Shot', color: '#4a2a2a', textColor: '#c05050', tagline: 'Slim odds, maximum payout' },
}

export function priceToML(price: number): number {
  if (price >= 2) return Math.round((price - 1) * 100)
  return Math.round(-100 / (price - 1))
}

export function tierFromML(ml: number): RiskTier {
  const prob = mlToImplied(ml)
  if (prob > 0.65) return 'safe'
  if (prob > 0.50) return 'moderate'
  if (prob > 0.33) return 'risky'
  return 'longshot'
}
