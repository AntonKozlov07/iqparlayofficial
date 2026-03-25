'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useSlip } from './components/SlipContext'
import {
  Game, Prop, Sport, SlipLeg, SuggestedParlay, RiskTier,
  SavedParlay, InjuryReport
} from './lib/types'
import {
  fmtOdds, mlToDecimal, combinedHitProb,
  calcEV, TIER_META, riskTier, tierFromML, parlayMultiplier
} from './lib/odds'

type View = 'browse' | 'creator' | 'history' | 'movement' | 'injuries'

const SPORTS: { id: Sport; label: string; emoji: string }[] = [
  { id: 'nba', label: 'NBA', emoji: '🏀' },
  { id: 'nfl', label: 'NFL', emoji: '🏈' },
  { id: 'nhl', label: 'NHL', emoji: '🏒' },
]

const RISK_TIERS: { id: RiskTier; label: string; desc: string; target: string }[] = [
  { id: 'safe',     label: 'Safe',      desc: 'High hit chance, modest return',  target: '2–3×' },
  { id: 'moderate', label: 'Moderate',  desc: 'Balanced odds, solid payout',     target: '4–8×' },
  { id: 'risky',    label: 'Risky',     desc: 'Lower probability, big return',   target: '10–20×' },
  { id: 'longshot', label: 'Long Shot', desc: 'Slim odds, maximum upside',       target: '25×+' },
]

// ─── THEME ───────────────────────────────────────────────────────────────────
const DARK = {
  bg: '#0c0c0b', panel: '#131310', raised: '#1a1a16', border: '#252520',
  muted: '#4a4a42', dim: '#787870', text: '#e8e8e0', subtext: '#c8c8c0',
  gold: '#b8965a', goldDim: '#8a6e3e', sage: '#5a7a5a', dust: '#7a6a5a',
  crimson: '#8a3a3a', accent: '#b8965a',
  cardBg: 'rgba(255,255,255,0.015)', inputBg: '#141410',
}
const LIGHT = {
  bg: '#f5f4f0', panel: '#eeede8', raised: '#e8e7e0', border: '#d0cfc8',
  muted: '#888880', dim: '#555550', text: '#1a1a16', subtext: '#3a3a32',
  gold: '#8a6e3e', goldDim: '#6a5230', sage: '#3a5c3a', dust: '#5a4a3a',
  crimson: '#6a2a2a', accent: '#8a6e3e',
  cardBg: 'rgba(0,0,0,0.03)', inputBg: '#e0dfd8',
}
type Theme = typeof DARK

// ─── PARLAY HISTORY ──────────────────────────────────────────────────────────
function loadHistory(): SavedParlay[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem('parlayiq_history') || '[]') } catch { return [] }
}
function saveHistory(h: SavedParlay[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem('parlayiq_history', JSON.stringify(h.slice(0, 50)))
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────
export default function Page() {
  const [view, setView]             = useState<View>('browse')
  const [sport, setSport]           = useState<Sport>('nba')
  const [dark, setDark]             = useState(true)
  const T: Theme                    = dark ? DARK : LIGHT

  const [games, setGames]           = useState<Game[]>([])
  const [scores, setScores]         = useState<any[]>([])
  const [props, setProps]           = useState<Prop[]>([])
  const [movement, setMovement]     = useState<any[]>([])
  const [injuries, setInjuries]     = useState<InjuryReport[]>([])
  const [history, setHistory]       = useState<SavedParlay[]>([])

  const [loading, setLoading]       = useState(false)
  const [propsLoading, setPropsLoading] = useState(false)
  const [source, setSource]         = useState('')
  const [helpOpen, setHelpOpen]     = useState(false)
  const [selectedGame, setSelectedGame] = useState<Game | null>(null)
  const [creatorTier, setCreatorTier] = useState<RiskTier>('moderate')
  const [suggestions, setSuggestions] = useState<SuggestedParlay[]>([])

  const { legs, stake, setStake, toggle, remove, clear, isActive } = useSlip()
  const scoresTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load history from localStorage on mount
  useEffect(() => { setHistory(loadHistory()) }, [])

  // Fetch games
  const fetchGames = useCallback(async (s: Sport) => {
    setLoading(true)
    try {
      const r = await fetch(`/api/odds?sport=${s}`)
      const d = await r.json()
      setGames(d.games || [])
      setSource(d.source || '')
    } finally { setLoading(false) }
  }, [])

  // Fetch live scores — poll every 60s during game time
  const fetchScores = useCallback(async (s: Sport) => {
    try {
      const r = await fetch(`/api/scores?sport=${s}`)
      const d = await r.json()
      setScores(d.scores || [])
    } catch {}
  }, [])

  // Fetch line movement
  const fetchMovement = useCallback(async (s: Sport) => {
    try {
      const r = await fetch(`/api/movement?sport=${s}`)
      const d = await r.json()
      setMovement(d.movement || [])
    } catch {}
  }, [])

  // Fetch injuries
  const fetchInjuries = useCallback(async (s: Sport) => {
    try {
      const r = await fetch(`/api/injuries?sport=${s}`)
      const d = await r.json()
      setInjuries(d.injuries || [])
    } catch {}
  }, [])

  // Fetch props for a game
  const fetchProps = useCallback(async (rawId: string, s: Sport) => {
    setPropsLoading(true)
    try {
      const r = await fetch(`/api/events?eventId=${rawId}&sport=${s}`)
      const d = await r.json()
      setProps(d.props || [])
    } finally { setPropsLoading(false) }
  }, [])

  useEffect(() => {
    fetchGames(sport)
    fetchScores(sport)
    fetchMovement(sport)
    fetchInjuries(sport)
    setSelectedGame(null)
    setProps([])
    // Poll scores every 60s
    if (scoresTimer.current) clearInterval(scoresTimer.current)
    scoresTimer.current = setInterval(() => fetchScores(sport), 60000)
    return () => { if (scoresTimer.current) clearInterval(scoresTimer.current) }
  }, [sport, fetchGames, fetchScores, fetchMovement, fetchInjuries])

  // Build suggested parlays from live games
  useEffect(() => {
    if (games.length === 0) return
    const tiers: RiskTier[] = ['safe', 'moderate', 'risky', 'longshot']
    const wpRanges: Record<RiskTier, [number, number]> = {
      safe: [65, 100], moderate: [52, 65], risky: [38, 52], longshot: [0, 38],
    }
    const counts: Record<RiskTier, number> = { safe: 3, moderate: 4, risky: 5, longshot: 5 }

    const sugs: SuggestedParlay[] = tiers.map(tier => {
      const [lo, hi] = wpRanges[tier]
      let cands: SlipLeg[] = games.flatMap(g => [
        { id: g.id+'_a', desc: g.awayTeamFull+' ML', odds: fmtOdds(g.awayML), game: g.awayTeam+' @ '+g.homeTeam, sport: g.sport, winProb: g.awayWinProb, tier },
        { id: g.id+'_h', desc: g.homeTeamFull+' ML', odds: fmtOdds(g.homeML), game: g.awayTeam+' @ '+g.homeTeam, sport: g.sport, winProb: g.homeWinProb, tier },
      ]).filter(l => (l.winProb ?? 0) >= lo && (l.winProb ?? 0) < hi)

      if (tier === 'safe') cands.sort((a, b) => (b.winProb ?? 0) - (a.winProb ?? 0))
      else if (tier === 'longshot') cands.sort((a, b) => (a.winProb ?? 0) - (b.winProb ?? 0))

      // Deduplicate — only one pick per game
      const seenGames = new Set<string>()
      cands = cands.filter(l => {
        const gk = l.game
        if (seenGames.has(gk)) return false
        seenGames.add(gk)
        return true
      }).slice(0, counts[tier])

      if (cands.length === 0) cands = games.slice(0, 3).map(g => ({
        id: g.id+'_h', desc: g.homeTeamFull+' ML', odds: fmtOdds(g.homeML),
        game: g.awayTeam+' @ '+g.homeTeam, sport: g.sport, winProb: g.homeWinProb, tier,
      }))

      const wps = cands.filter(c => c.winProb !== null).map(c => c.winProb! / 100)
      const hitProb = wps.length > 0 ? combinedHitProb(wps) : 0.05
      const multiplier = parlayMultiplier(cands.map(c => parseInt(c.odds.replace('+', ''))))

      return { tier, label: TIER_META[tier].label, tagline: TIER_META[tier].tagline, legs: cands, hitProb, multiplier }
    })
    setSuggestions(sugs)
  }, [games])

  // Merge live scores into games
  const gamesWithScores = games.map(g => {
    const score = scores.find((s: any) => s.id === g.rawId)
    if (!score) return g
    const homeScore = score.scores?.find((s: any) => s.name === g.homeTeamFull)?.score
    const awayScore = score.scores?.find((s: any) => s.name === g.awayTeamFull)?.score
    return {
      ...g,
      status: score.completed ? 'final' : score.scores ? 'live' : g.status,
      homeScore: homeScore ? parseInt(homeScore) : undefined,
      awayScore: awayScore ? parseInt(awayScore) : undefined,
    } as Game
  })

  // Parlay math
  const decimal = legs.reduce((acc, l) => acc * mlToDecimal(parseInt(l.odds.replace('+', ''))), 1)
  const payout = stake * decimal
  const wpLegs = legs.filter(l => l.winProb !== null)
  const hitProb = wpLegs.length > 0 ? combinedHitProb(wpLegs.map(l => l.winProb! / 100)) : null
  const ev = hitProb !== null ? calcEV(stake, payout, hitProb) : null
  const currentTier = hitProb !== null ? riskTier(hitProb) : null

  // Save parlay to history
  function saveParlayToHistory() {
    if (legs.length === 0) return
    const entry: SavedParlay = {
      id: Date.now().toString(),
      legs: [...legs],
      stake,
      potentialPayout: payout,
      multiplier: decimal,
      placedAt: Date.now(),
      result: 'pending',
    }
    const updated = [entry, ...history]
    setHistory(updated)
    saveHistory(updated)
    clear()
    setView('history')
  }

  function markResult(id: string, result: 'hit' | 'miss') {
    const updated = history.map(h => h.id === id
      ? { ...h, result, actualPayout: result === 'hit' ? h.potentialPayout : 0 }
      : h)
    setHistory(updated)
    saveHistory(updated)
  }

  function deleteHistoryEntry(id: string) {
    const updated = history.filter(h => h.id !== id)
    setHistory(updated)
    saveHistory(updated)
  }

  const s = (x: string | number) => `${x}`  // style helper

  return (
    <div style={{ minHeight: '100vh', background: T.bg, color: T.text, fontFamily: '"DM Sans", sans-serif', transition: 'background 0.2s, color 0.2s' }}>

      {/* ── TOPBAR ── */}
      <header style={{ borderBottom: `1px solid ${T.border}`, background: T.panel, position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 28px', height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexShrink: 0 }}>
            <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 21, letterSpacing: 2 }}>
              PARLAY<span style={{ color: T.gold }}>IQ</span>
            </span>
            {source && (
              <span style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: source === 'live' ? T.sage : T.dust }}>
                {source === 'live' ? '● live' : '○ demo'}
              </span>
            )}
          </div>

          {/* Sport switcher */}
          <div style={{ display: 'flex', gap: 2, background: T.raised, borderRadius: 4, padding: 3, border: `1px solid ${T.border}` }}>
            {SPORTS.map(sp => (
              <button key={sp.id} onClick={() => setSport(sp.id)}
                style={{ padding: '5px 14px', borderRadius: 3, border: 'none', cursor: 'pointer', fontSize: 11, fontFamily: '"Times New Roman", serif', letterSpacing: 2, textTransform: 'uppercase', transition: 'all 0.15s', background: sport === sp.id ? T.gold : 'transparent', color: sport === sp.id ? (dark ? '#0c0c0b' : '#fff') : T.muted }}>
                {sp.emoji} {sp.label}
              </button>
            ))}
          </div>

          {/* Right controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button onClick={() => setDark(!dark)}
              style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: T.muted, background: 'none', border: `1px solid ${T.border}`, borderRadius: 3, padding: '5px 12px', cursor: 'pointer' }}>
              {dark ? '☀ Light' : '☾ Dark'}
            </button>
            <button onClick={() => setHelpOpen(true)}
              style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: T.muted, background: 'none', border: 'none', cursor: 'pointer' }}>
              Guide
            </button>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 1440, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 340px', minHeight: 'calc(100vh - 54px)' }}>

        {/* ── LEFT PANEL ── */}
        <div style={{ borderRight: `1px solid ${T.border}`, overflowY: 'auto', maxHeight: 'calc(100vh - 54px)' }}>

          {/* View tabs */}
          <div style={{ display: 'flex', borderBottom: `1px solid ${T.border}`, background: T.panel, position: 'sticky', top: 0, zIndex: 10, overflowX: 'auto' }}>
            {([
              ['browse', 'Markets'],
              ['creator', 'Creator'],
              ['movement', 'Line Movement'],
              ['injuries', 'Injuries'],
              ['history', `History${history.length > 0 ? ` (${history.length})` : ''}`],
            ] as [View, string][]).map(([v, label]) => (
              <button key={v} onClick={() => setView(v)}
                style={{ padding: '12px 18px', border: 'none', borderBottom: `2px solid ${view === v ? T.gold : 'transparent'}`, background: 'transparent', cursor: 'pointer', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: view === v ? T.gold : T.muted, whiteSpace: 'nowrap', fontFamily: '"Times New Roman", serif' }}>
                {label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div>
            {loading && view === 'browse' ? <Spinner T={T} /> :
              view === 'browse' ? (
                <BrowseView T={T} games={gamesWithScores} sport={sport} props={props}
                  propsLoading={propsLoading} injuries={injuries}
                  selectedGame={selectedGame}
                  onSelectGame={g => {
                    const next = g === selectedGame ? null : g
                    setSelectedGame(next)
                    if (next) fetchProps(next.rawId, sport)
                  }}
                  toggle={toggle} isActive={isActive} />
              ) : view === 'creator' ? (
                <CreatorView T={T} suggestions={suggestions} activeTier={creatorTier}
                  onSelectTier={setCreatorTier}
                  onLoad={sug => { clear(); sug.legs.forEach(l => toggle(l)) }} />
              ) : view === 'movement' ? (
                <MovementView T={T} movement={movement} sport={sport} />
              ) : view === 'injuries' ? (
                <InjuryView T={T} injuries={injuries} sport={sport} />
              ) : (
                <HistoryView T={T} history={history} onMark={markResult} onDelete={deleteHistoryEntry} />
              )
            }
          </div>
        </div>

        {/* ── BET SLIP ── */}
        <div style={{ display: 'flex', flexDirection: 'column', background: T.panel, maxHeight: 'calc(100vh - 54px)', overflowY: 'auto' }}>
          <SlipPanel T={T} legs={legs} stake={stake} setStake={setStake}
            remove={remove} clear={clear}
            decimal={decimal} payout={payout} hitProb={hitProb}
            ev={ev} currentTier={currentTier} wpLegs={wpLegs}
            onPlace={saveParlayToHistory} />
        </div>
      </div>

      {helpOpen && <HelpPanel T={T} onClose={() => setHelpOpen(false)} />}
    </div>
  )
}

// ─── BROWSE VIEW ─────────────────────────────────────────────────────────────
function BrowseView({ T, games, sport, props, propsLoading, injuries, selectedGame, onSelectGame, toggle, isActive }: {
  T: Theme; games: Game[]; sport: Sport; props: Prop[]; propsLoading: boolean;
  injuries: InjuryReport[]; selectedGame: Game | null;
  onSelectGame: (g: Game) => void; toggle: (l: SlipLeg) => void; isActive: (id: string) => boolean
}) {
  const [mktFilter, setMktFilter] = useState('all')
  const allMkts = Array.from(new Set(props.map(p => p.market)))
  const filteredProps = mktFilter === 'all' ? props : props.filter(p => p.market === mktFilter)
  const injuredPlayers = new Set(injuries.map(i => i.player.toLowerCase()))

  return (
    <div>
      {games.length === 0 && <Empty T={T} text="No games found. Check back soon or try a different sport." />}
      {games.map(g => (
        <div key={g.id} style={{ borderBottom: `1px solid ${T.border}` }}>
          <GameRow T={T} game={g} toggle={toggle} isActive={isActive}
            expanded={selectedGame?.id === g.id}
            onToggle={() => onSelectGame(g)} />

          {selectedGame?.id === g.id && (
            <div style={{ background: dark_bg(T), borderTop: `1px solid ${T.border}`, paddingBottom: 16 }}>
              {propsLoading ? <Spinner T={T} /> : (
                <>
                  <div style={{ display: 'flex', gap: 6, padding: '10px 28px 8px', flexWrap: 'wrap' }}>
                    {['all', ...allMkts].map(m => (
                      <button key={m} onClick={() => setMktFilter(m)}
                        style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', padding: '3px 10px', border: `1px solid ${mktFilter === m ? T.gold : T.border}`, background: mktFilter === m ? `${T.gold}18` : 'transparent', color: mktFilter === m ? T.gold : T.muted, cursor: 'pointer', borderRadius: 2 }}>
                        {m === 'all' ? 'All' : m.replace('player_', '').replace(/_/g, ' ')}
                      </button>
                    ))}
                  </div>
                  {filteredProps.length === 0 && <Empty T={T} text="No props available. Props load closer to game time." />}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: '0 28px' }}>
                    {filteredProps.map(p => (
                      <PropRow key={p.id} T={T} prop={p} toggle={toggle} isActive={isActive}
                        hasInjury={injuredPlayers.has(p.player.toLowerCase())} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function dark_bg(T: Theme) { return T === DARK ? '#0f0f0d' : '#e8e7e0' }

function GameRow({ T, game, toggle, isActive, expanded, onToggle }: {
  T: Theme; game: Game; toggle: (l: SlipLeg) => void; isActive: (id: string) => boolean;
  expanded: boolean; onToggle: () => void
}) {
  const aId = game.id + '_a', hId = game.id + '_h'
  const time = new Date(game.commenceTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const isLive = game.status === 'live'
  const isFinal = game.status === 'final'

  return (
    <div style={{ padding: '14px 28px' }}>
      {/* Game header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 15, letterSpacing: 0.5 }}>
            {game.awayTeamFull} <span style={{ color: T.muted, fontSize: 12 }}>at</span> {game.homeTeamFull}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
            {isLive && <span style={{ width: 6, height: 6, background: T.sage, borderRadius: '50%', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />}
            {isLive && game.homeScore !== undefined && (
              <span style={{ fontSize: 11, fontFamily: '"Times New Roman", serif', color: T.text }}>
                {game.awayScore} – {game.homeScore}
                {game.period && <span style={{ color: T.muted, marginLeft: 6 }}>{game.period}</span>}
              </span>
            )}
            {isFinal && game.homeScore !== undefined && (
              <span style={{ fontSize: 11, color: T.muted }}>
                Final: {game.awayScore} – {game.homeScore}
              </span>
            )}
            {!isLive && !isFinal && <span style={{ fontSize: 10, color: T.muted, letterSpacing: 2 }}>{time}</span>}
          </div>
        </div>
        <button onClick={onToggle}
          style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: expanded ? T.gold : T.muted, background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0 }}>
          {expanded ? 'Props ↑' : 'Props ↓'}
        </button>
      </div>

      {/* ML picks */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        <MLBtn T={T} id={aId} teamFull={game.awayTeamFull} ml={game.awayML} mlDK={game.awayMLDK} wp={game.awayWinProb} active={isActive(aId)}
          onClick={() => toggle({ id: aId, desc: game.awayTeamFull + ' ML', odds: fmtOdds(game.awayML), game: game.awayTeam + ' @ ' + game.homeTeam, sport: game.sport, winProb: game.awayWinProb, tier: tierFromML(game.awayML) })} />
        <MLBtn T={T} id={hId} teamFull={game.homeTeamFull} ml={game.homeML} mlDK={game.homeMLDK} wp={game.homeWinProb} active={isActive(hId)}
          onClick={() => toggle({ id: hId, desc: game.homeTeamFull + ' ML', odds: fmtOdds(game.homeML), game: game.awayTeam + ' @ ' + game.homeTeam, sport: game.sport, winProb: game.homeWinProb, tier: tierFromML(game.homeML) })} />
      </div>

      {/* NFL Spread + Total */}
      {game.sport === 'nfl' && game.homeSpread !== undefined && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, marginTop: 5 }}>
          {[
            { id: game.id + '_as', label: game.awayTeam + ' ' + (game.awaySpread! > 0 ? '+' : '') + game.awaySpread, sub: 'Spread' },
            { id: game.id + '_hs', label: game.homeTeam + ' ' + (game.homeSpread! > 0 ? '+' : '') + game.homeSpread, sub: 'Spread' },
            { id: game.id + '_ov', label: 'O ' + game.total, sub: 'Total' },
          ].map(b => (
            <button key={b.id} onClick={() => toggle({ id: b.id, desc: b.label + ' (' + b.sub + ')', odds: '-110', game: game.awayTeam + ' @ ' + game.homeTeam, sport: game.sport, winProb: 50, tier: 'moderate' })}
              style={{ padding: '7px 10px', border: `1px solid ${isActive(b.id) ? T.gold : T.border}`, background: isActive(b.id) ? T.gold + '15' : 'transparent', cursor: 'pointer', borderRadius: 2, textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontFamily: '"Times New Roman", serif', color: isActive(b.id) ? T.gold : T.dim }}>{b.label}</div>
              <div style={{ fontSize: 9, color: T.muted, letterSpacing: 2, marginTop: 1 }}>{b.sub}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function MLBtn({ T, id, teamFull, ml, mlDK, wp, active, onClick }: {
  T: Theme; id: string; teamFull: string; ml: number; mlDK?: number; wp: number; active: boolean; onClick: () => void
}) {
  const diff = mlDK !== undefined ? mlDK - ml : null
  return (
    <button onClick={onClick}
      style={{ padding: '10px 12px', border: `1px solid ${active ? T.gold : T.border}`, background: active ? T.gold + '12' : T.cardBg, cursor: 'pointer', borderRadius: 2, textAlign: 'left', transition: 'all 0.15s', width: '100%' }}>
      <div style={{ fontSize: 10, color: T.muted, marginBottom: 3, letterSpacing: 0.5 }}>{teamFull}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 20, color: active ? T.gold : T.text }}>{fmtOdds(ml)}</span>
        {mlDK !== undefined && (
          <span style={{ fontSize: 10, color: T.muted }}>
            DK: <span style={{ color: diff !== null && Math.abs(diff) >= 5 ? (diff > 0 ? T.sage : T.crimson) : T.muted }}>{fmtOdds(mlDK)}</span>
          </span>
        )}
      </div>
      <div style={{ fontSize: 9, color: T.muted, letterSpacing: 1, marginTop: 5 }}>Win probability</div>
      <div style={{ height: 1, background: T.border, borderRadius: 1, marginTop: 3 }}>
        <div style={{ height: '100%', width: `${wp}%`, background: active ? T.gold : T.muted, borderRadius: 1, transition: 'width 0.3s' }} />
      </div>
      <div style={{ fontSize: 9, color: active ? T.gold : T.muted, marginTop: 2 }}>{wp}%</div>
    </button>
  )
}

function PropRow({ T, prop, toggle, isActive, hasInjury }: {
  T: Theme; prop: Prop; toggle: (l: SlipLeg) => void; isActive: (id: string) => boolean; hasInjury: boolean
}) {
  const overId = prop.id + '_o', underId = prop.id + '_u'
  return (
    <div style={{ padding: '9px 11px', border: `1px solid ${T.border}`, borderRadius: 2, background: T.cardBg }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 5 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 11, fontWeight: 500, color: T.subtext, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{prop.player}</span>
            {hasInjury && <span style={{ fontSize: 8, color: T.crimson, letterSpacing: 1, flexShrink: 0 }}>⚠ INJ</span>}
          </div>
          <div style={{ fontSize: 9, color: T.muted, letterSpacing: 1.5, marginTop: 1 }}>{prop.marketLabel.toUpperCase()} · {prop.line}</div>
        </div>
        <div style={{ fontSize: 9, color: T.muted, flexShrink: 0, marginLeft: 6 }}>
          {Math.round(prop.overProb * 100)}% / {Math.round(prop.underProb * 100)}%
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
        {[
          { id: overId, label: 'Over', odds: prop.overOdds, oddsDK: prop.overOddsDK, prob: prop.overProb },
          { id: underId, label: 'Under', odds: prop.underOdds, oddsDK: prop.underOddsDK, prob: prop.underProb },
        ].map(btn => {
          const active = isActive(btn.id)
          const dk = btn.oddsDK
          const diff = dk !== undefined ? dk - btn.odds : null
          return (
            <button key={btn.id} onClick={() => toggle({ id: btn.id, desc: `${prop.player} ${btn.label} ${prop.line} ${prop.marketLabel}`, odds: fmtOdds(btn.odds), game: prop.gameLabel, sport: 'nba', winProb: Math.round(btn.prob * 100), tier: tierFromML(btn.odds) })}
              style={{ padding: '5px 7px', border: `1px solid ${active ? T.gold : T.border}`, background: active ? T.gold + '12' : 'transparent', cursor: 'pointer', borderRadius: 2, textAlign: 'center' }}>
              <div style={{ fontSize: 8, color: T.muted, letterSpacing: 2 }}>{btn.label.toUpperCase()}</div>
              <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 14, color: active ? T.gold : T.subtext, marginTop: 1 }}>{fmtOdds(btn.odds)}</div>
              {dk !== undefined && (
                <div style={{ fontSize: 8, color: diff !== null && Math.abs(diff) >= 5 ? (diff > 0 ? T.sage : T.crimson) : T.muted, marginTop: 1 }}>
                  DK {fmtOdds(dk)}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── PARLAY CREATOR ──────────────────────────────────────────────────────────
function CreatorView({ T, suggestions, activeTier, onSelectTier, onLoad }: {
  T: Theme; suggestions: SuggestedParlay[]; activeTier: RiskTier; onSelectTier: (t: RiskTier) => void; onLoad: (s: SuggestedParlay) => void
}) {
  const active = suggestions.find(s => s.tier === activeTier)
  return (
    <div style={{ padding: '24px 28px' }}>
      <h2 style={{ fontFamily: '"Times New Roman", serif', fontSize: 19, fontWeight: 400, letterSpacing: 2, marginBottom: 6 }}>Parlay Creator</h2>
      <p style={{ fontSize: 11, color: T.muted, letterSpacing: 1, lineHeight: 1.7, marginBottom: 22 }}>
        Choose a risk tier. We select the optimal legs from tonight's markets.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 7, marginBottom: 26 }}>
        {RISK_TIERS.map(t => {
          const meta = TIER_META[t.id]
          const sug = suggestions.find(s => s.tier === t.id)
          const active = activeTier === t.id
          return (
            <button key={t.id} onClick={() => onSelectTier(t.id)}
              style={{ padding: '13px 10px', border: `1px solid ${active ? meta.textColor : T.border}`, background: active ? meta.textColor + '10' : 'transparent', cursor: 'pointer', borderRadius: 2, textAlign: 'left', transition: 'all 0.15s' }}>
              <div style={{ fontSize: 11, fontFamily: '"Times New Roman", serif', letterSpacing: 2, color: active ? meta.textColor : T.dim, marginBottom: 4 }}>{t.label}</div>
              <div style={{ fontSize: 9, color: T.muted, letterSpacing: 1, lineHeight: 1.5 }}>{t.desc}</div>
              <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 14, color: active ? meta.textColor : T.border, marginTop: 8 }}>{t.target}</div>
              {sug && <div style={{ fontSize: 9, color: T.muted, marginTop: 2 }}>{(sug.hitProb * 100).toFixed(0)}% hit</div>}
            </button>
          )
        })}
      </div>
      {active && (
        <div style={{ border: `1px solid ${T.border}`, borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', background: T.cardBg, borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 15, color: TIER_META[active.tier].textColor, letterSpacing: 1 }}>{TIER_META[active.tier].label} Parlay</div>
              <div style={{ fontSize: 10, color: T.muted, marginTop: 2, letterSpacing: 1 }}>{active.tagline}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 22, color: T.gold }}>{active.multiplier.toFixed(2)}×</div>
              <div style={{ fontSize: 9, color: T.muted }}>{(active.hitProb * 100).toFixed(1)}% hit prob</div>
            </div>
          </div>
          {active.legs.map(l => (
            <div key={l.id} style={{ padding: '10px 18px', borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: T.subtext }}>{l.desc}</div>
                <div style={{ fontSize: 9, color: T.muted, marginTop: 2, letterSpacing: 1 }}>{l.game}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {l.winProb && <span style={{ fontSize: 11, fontFamily: '"Times New Roman", serif', color: T.muted }}>{l.winProb}%</span>}
                <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 16, color: T.gold }}>{l.odds}</span>
              </div>
            </div>
          ))}
          <div style={{ padding: '12px 18px' }}>
            <button onClick={() => onLoad(active)}
              style={{ width: '100%', padding: '10px', background: T.gold + '15', border: `1px solid ${T.gold}55`, color: T.gold, fontFamily: '"Times New Roman", serif', fontSize: 12, letterSpacing: 2, cursor: 'pointer', borderRadius: 2 }}>
              Load into Slip →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── LINE MOVEMENT ───────────────────────────────────────────────────────────
function MovementView({ T, movement, sport }: { T: Theme; movement: any[]; sport: Sport }) {
  if (movement.length === 0) return <Empty T={T} text="No line movement data yet. Lines are tracked from first load." />
  const moved = movement.filter((m: any) => Math.abs(m.homeChange) > 3 || Math.abs(m.awayChange) > 3)
  const flat = movement.filter((m: any) => Math.abs(m.homeChange) <= 3 && Math.abs(m.awayChange) <= 3)

  return (
    <div style={{ padding: '20px 28px' }}>
      <h2 style={{ fontFamily: '"Times New Roman", serif', fontSize: 19, fontWeight: 400, letterSpacing: 2, marginBottom: 6 }}>Line Movement</h2>
      <p style={{ fontSize: 11, color: T.muted, letterSpacing: 1, marginBottom: 20, lineHeight: 1.7 }}>
        Tracks how FanDuel lines have moved since first page load. Sharp movement = money coming in on one side.
      </p>
      {moved.length > 0 && (
        <>
          <div style={{ fontSize: 9, letterSpacing: 3, color: T.gold, textTransform: 'uppercase', marginBottom: 10 }}>Notable Movement</div>
          {moved.map((m: any) => <MovementRow key={m.gameId} T={T} m={m} />)}
        </>
      )}
      {flat.length > 0 && (
        <>
          <div style={{ fontSize: 9, letterSpacing: 3, color: T.muted, textTransform: 'uppercase', margin: '18px 0 10px' }}>Stable Lines</div>
          {flat.map((m: any) => <MovementRow key={m.gameId} T={T} m={m} />)}
        </>
      )}
    </div>
  )
}

function MovementRow({ T, m }: { T: Theme; m: any }) {
  const time = new Date(m.commenceTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  return (
    <div style={{ padding: '12px 14px', border: `1px solid ${T.border}`, borderRadius: 2, marginBottom: 7, background: T.cardBg }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 13, letterSpacing: 0.5 }}>
          {m.awayTeam} at {m.homeTeam}
        </span>
        <span style={{ fontSize: 9, color: T.muted, letterSpacing: 2 }}>{time}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { team: m.awayTeam, current: m.awayML, open: m.awayMLOpen, change: m.awayChange, dir: m.awayDirection },
          { team: m.homeTeam, current: m.homeML, open: m.homeMLOpen, change: m.homeChange, dir: m.homeDirection },
        ].map(side => {
          const c = Math.abs(side.change) <= 3 ? T.muted : side.dir === 'up' ? T.sage : T.crimson
          return (
            <div key={side.team} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10, color: T.muted }}>{side.team}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 10, color: T.muted, textDecoration: side.change !== 0 ? 'line-through' : 'none' }}>
                  {fmtOdds(side.open)}
                </span>
                <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 14, color: c }}>{fmtOdds(side.current)}</span>
                {Math.abs(side.change) > 3 && (
                  <span style={{ fontSize: 9, color: c }}>{side.change > 0 ? '▲' : '▼'}{Math.abs(side.change)}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── INJURY VIEW ─────────────────────────────────────────────────────────────
function InjuryView({ T, injuries, sport }: { T: Theme; injuries: InjuryReport[]; sport: Sport }) {
  const STATUS_COLOR: Record<string, string> = {
    Out: DARK.crimson, Doubtful: '#8a5a2a', Questionable: '#8a7a2a', Probable: DARK.sage,
  }
  if (injuries.length === 0) return <Empty T={T} text="No injury reports found." />
  return (
    <div style={{ padding: '20px 28px' }}>
      <h2 style={{ fontFamily: '"Times New Roman", serif', fontSize: 19, fontWeight: 400, letterSpacing: 2, marginBottom: 6 }}>Injury Report</h2>
      <p style={{ fontSize: 11, color: T.muted, letterSpacing: 1, marginBottom: 20, lineHeight: 1.7 }}>
        Always check injuries before placing prop bets. Status indicators match official designations.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {injuries.map((inj, i) => (
          <div key={i} style={{ padding: '10px 14px', border: `1px solid ${T.border}`, borderRadius: 2, background: T.cardBg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: T.subtext, letterSpacing: 0.5 }}>{inj.player}</div>
              <div style={{ fontSize: 10, color: T.muted, marginTop: 2, letterSpacing: 1 }}>{inj.detail}</div>
            </div>
            <span style={{ fontSize: 9, fontFamily: '"Times New Roman", serif', letterSpacing: 2, padding: '3px 10px', border: `1px solid`, borderColor: STATUS_COLOR[inj.status] || T.muted, color: STATUS_COLOR[inj.status] || T.muted, borderRadius: 2 }}>
              {inj.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── HISTORY VIEW ────────────────────────────────────────────────────────────
function HistoryView({ T, history, onMark, onDelete }: {
  T: Theme; history: SavedParlay[]; onMark: (id: string, r: 'hit' | 'miss') => void; onDelete: (id: string) => void
}) {
  if (history.length === 0) return (
    <div style={{ padding: '40px 28px', textAlign: 'center', color: T.muted, fontSize: 12, letterSpacing: 1 }}>
      No saved parlays yet. Place a parlay from the bet slip to track it here.
    </div>
  )

  const total = history.length
  const hits = history.filter(h => h.result === 'hit').length
  const misses = history.filter(h => h.result === 'miss').length
  const totalStaked = history.reduce((a, h) => a + h.stake, 0)
  const totalWon = history.filter(h => h.result === 'hit').reduce((a, h) => a + h.actualPayout!, 0)
  const totalLost = history.filter(h => h.result === 'miss').reduce((a, h) => a + h.stake, 0)
  const netPnl = totalWon - totalLost

  return (
    <div style={{ padding: '20px 28px' }}>
      <h2 style={{ fontFamily: '"Times New Roman", serif', fontSize: 19, fontWeight: 400, letterSpacing: 2, marginBottom: 18 }}>Parlay History</h2>

      {/* Stats bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 22 }}>
        {[
          { label: 'Record', value: `${hits}–${misses}` },
          { label: 'Hit Rate', value: (hits + misses) > 0 ? `${Math.round(hits / (hits + misses) * 100)}%` : '—' },
          { label: 'Total Staked', value: `$${totalStaked.toFixed(2)}` },
          { label: 'Net P&L', value: `${netPnl >= 0 ? '+' : ''}$${netPnl.toFixed(2)}` },
        ].map(stat => (
          <div key={stat.label} style={{ padding: '10px 12px', background: T.raised, border: `1px solid ${T.border}`, borderRadius: 2, textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: T.muted, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 }}>{stat.label}</div>
            <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 16, color: stat.label === 'Net P&L' ? (netPnl >= 0 ? T.sage : T.crimson) : T.text }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Parlay entries */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {history.map(entry => {
          const date = new Date(entry.placedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
          const statusColor = entry.result === 'hit' ? T.sage : entry.result === 'miss' ? T.crimson : T.muted
          return (
            <div key={entry.id} style={{ border: `1px solid ${T.border}`, borderRadius: 2, overflow: 'hidden', background: T.cardBg }}>
              <div style={{ padding: '10px 14px', background: T.raised, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 13, color: T.text }}>{entry.legs.length}-leg parlay</span>
                  <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 13, color: T.gold }}>{entry.multiplier.toFixed(2)}×</span>
                  <span style={{ fontSize: 10, color: T.muted }}>{date}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 9, color: statusColor, letterSpacing: 2, textTransform: 'uppercase' }}>{entry.result}</span>
                  <button onClick={() => onDelete(entry.id)} style={{ fontSize: 9, color: T.muted, background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
                </div>
              </div>
              <div style={{ padding: '8px 14px' }}>
                {entry.legs.map(l => (
                  <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: `1px solid ${T.border}` }}>
                    <span style={{ fontSize: 11, color: T.subtext }}>{l.desc}</span>
                    <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 12, color: T.gold }}>{l.odds}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 10, color: T.muted }}>Stake: ${entry.stake.toFixed(2)} → ${entry.potentialPayout.toFixed(2)}</span>
                  {entry.result === 'pending' && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => onMark(entry.id, 'hit')}
                        style={{ fontSize: 9, letterSpacing: 2, padding: '4px 12px', background: T.sage + '20', border: `1px solid ${T.sage}55`, color: T.sage, cursor: 'pointer', borderRadius: 2 }}>
                        HIT ✓
                      </button>
                      <button onClick={() => onMark(entry.id, 'miss')}
                        style={{ fontSize: 9, letterSpacing: 2, padding: '4px 12px', background: T.crimson + '20', border: `1px solid ${T.crimson}55`, color: T.crimson, cursor: 'pointer', borderRadius: 2 }}>
                        MISS ✗
                      </button>
                    </div>
                  )}
                  {entry.result !== 'pending' && (
                    <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 13, color: statusColor }}>
                      {entry.result === 'hit' ? `+$${(entry.actualPayout! - entry.stake).toFixed(2)}` : `-$${entry.stake.toFixed(2)}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── BET SLIP ────────────────────────────────────────────────────────────────
function SlipPanel({ T, legs, stake, setStake, remove, clear, decimal, payout, hitProb, ev, currentTier, wpLegs, onPlace }: {
  T: Theme; legs: SlipLeg[]; stake: number; setStake: (n: number) => void;
  remove: (id: string) => void; clear: () => void;
  decimal: number; payout: number; hitProb: number | null;
  ev: number | null; currentTier: RiskTier | null; wpLegs: SlipLeg[];
  onPlace: () => void
}) {
  const tierMeta = currentTier ? TIER_META[currentTier] : null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '18px 22px 14px', borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 16, letterSpacing: 3, textTransform: 'uppercase' }}>Slip</span>
          {legs.length > 0 && <button onClick={clear} style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: T.muted, background: 'none', border: 'none', cursor: 'pointer' }}>Clear all</button>}
        </div>
        <div style={{ fontSize: 10, color: T.muted, marginTop: 3, letterSpacing: 1 }}>{legs.length} leg{legs.length !== 1 ? 's' : ''} selected</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
        {legs.length === 0 ? (
          <div style={{ padding: '36px 22px', textAlign: 'center', color: T.muted, fontSize: 11, letterSpacing: 1 }}>
            Select picks to build your parlay
          </div>
        ) : legs.map(l => (
          <div key={l.id} style={{ padding: '9px 22px', borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
              <div style={{ fontSize: 11, color: T.subtext, lineHeight: 1.4, letterSpacing: 0.3 }}>{l.desc}</div>
              <div style={{ fontSize: 9, color: T.muted, marginTop: 2, letterSpacing: 1 }}>{l.game}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 14, color: T.gold }}>{l.odds}</span>
              <button onClick={() => remove(l.id)} style={{ fontSize: 10, color: T.muted, background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* Risk assessment */}
      {hitProb !== null && tierMeta && (
        <div style={{ padding: '14px 22px', borderTop: `1px solid ${T.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 9, letterSpacing: 3, textTransform: 'uppercase', color: T.muted }}>Risk Assessment</span>
            <span style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: tierMeta.textColor }}>{tierMeta.label}</span>
          </div>
          <div style={{ height: 1, background: T.border, marginBottom: 6 }}>
            <div style={{ height: '100%', width: `${Math.min((1 - hitProb) * 100, 100)}%`, background: tierMeta.textColor, transition: 'width 0.5s' }} />
          </div>
          <div style={{ fontSize: 9, color: T.muted, letterSpacing: 1, marginBottom: 8 }}>
            Hit probability: <span style={{ color: T.dim }}>{(hitProb * 100).toFixed(1)}%</span>
          </div>
          {wpLegs.map(l => {
            const c = l.winProb! >= 65 ? T.sage : l.winProb! >= 50 ? T.dust : T.crimson
            return (
              <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <div style={{ fontSize: 9, color: T.muted, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.desc}</div>
                <div style={{ flex: 2, height: 1, background: T.border }}>
                  <div style={{ height: '100%', width: `${l.winProb}%`, background: c }} />
                </div>
                <div style={{ fontSize: 9, minWidth: 28, textAlign: 'right', color: c }}>{l.winProb}%</div>
              </div>
            )
          })}
        </div>
      )}

      {/* Calculator */}
      <div style={{ padding: '16px 22px 20px', borderTop: `1px solid ${T.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <label style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: T.muted, flexShrink: 0 }}>Stake</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flex: 1 }}>
            <span style={{ color: T.muted, fontSize: 13 }}>$</span>
            <input type="number" value={stake} min={0.5} step={0.5}
              onChange={e => setStake(parseFloat(e.target.value) || 2)}
              style={{ flex: 1, background: T.inputBg, border: `1px solid ${T.border}`, color: T.text, fontSize: 14, fontFamily: '"Times New Roman", serif', padding: '7px 9px', outline: 'none', borderRadius: 2 }} />
          </div>
        </div>

        <div style={{ textAlign: 'center', padding: '14px', border: `1px solid ${T.border}`, borderRadius: 2, marginBottom: 10 }}>
          <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 36, color: T.gold, lineHeight: 1 }}>
            {legs.length > 0 ? decimal.toFixed(2) + '×' : '—'}
          </div>
          <div style={{ fontSize: 9, color: T.muted, letterSpacing: 3, marginTop: 3, textTransform: 'uppercase' }}>Multiplier</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', border: `1px solid ${T.sage}44`, borderRadius: 2, marginBottom: 7 }}>
          <span style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: T.sage }}>Potential Payout</span>
          <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 17, color: T.sage }}>${payout.toFixed(2)}</span>
        </div>

        {ev !== null && (
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 12px', border: `1px solid ${ev >= 0 ? T.sage + '44' : T.crimson + '44'}`, borderRadius: 2, marginBottom: 10, fontSize: 10 }}>
            <span style={{ letterSpacing: 2, textTransform: 'uppercase', color: T.muted }}>Expected Value</span>
            <span style={{ color: ev >= 0 ? T.sage : T.crimson }}>{ev >= 0 ? '+' : '-'}${Math.abs(ev).toFixed(2)}</span>
          </div>
        )}

        <button disabled={legs.length === 0} onClick={onPlace}
          style={{ width: '100%', padding: '11px', border: `1px solid ${legs.length > 0 ? T.gold + '66' : T.border}`, background: legs.length > 0 ? T.gold + '15' : 'transparent', color: legs.length > 0 ? T.gold : T.muted, fontFamily: '"Times New Roman", serif', fontSize: 12, letterSpacing: 2, cursor: legs.length > 0 ? 'pointer' : 'default', borderRadius: 2, transition: 'all 0.15s' }}>
          {legs.length > 0 ? `Save & Track — $${stake.toFixed(2)} → $${payout.toFixed(2)}` : 'Add selections to continue'}
        </button>
      </div>
    </div>
  )
}

// ─── HELP PANEL ──────────────────────────────────────────────────────────────
function HelpPanel({ T, onClose }: { T: Theme; onClose: () => void }) {
  const [active, setActive] = useState(0)
  const sections = [
    { title: 'American Odds', body: 'Negative odds (−200) indicate the favorite — bet $200 to win $100. Positive odds (+200) indicate the underdog — bet $100 to win $200. The larger the negative, the heavier the favorite.' },
    { title: 'What Is a Parlay', body: 'A parlay combines multiple bets into one wager. Every leg must win for the parlay to pay out. Each additional leg multiplies the total odds, creating larger payouts at the cost of lower probability.' },
    { title: 'Calculating Payout', body: 'Convert each American odd to decimal: −200 = 1.50, +150 = 2.50. Multiply all decimals, then multiply by your stake. Example: 1.50 × 2.50 × 1.91 = 7.16× your stake.' },
    { title: 'Player Props', body: 'Props are bets on specific player stats rather than game outcomes. FanDuel sets a line (e.g. LeBron 22.5 Points) and you bet Over or Under. Injury reports directly affect prop lines — always check before placing.' },
    { title: 'Book Comparison', body: 'We show both FanDuel and DraftKings odds side by side. When DK odds are highlighted green, DK offers more value for that pick. Even small differences compound significantly across a multi-leg parlay.' },
    { title: 'Line Movement', body: 'Lines move as bets come in. A team going from −110 to −150 means sharp money or heavy public betting is coming in on that side. Line movement often reveals where informed bettors are putting their money.' },
    { title: 'Expected Value', body: 'EV = (Win% × Payout) − (Lose% × Stake). Positive EV means the bet offers mathematical value vs. the book\'s implied odds. Parlays typically carry negative EV due to the compounding house margin.' },
    { title: 'Risk Tiers', body: 'Safe: combined hit probability above 55%. Moderate: 30–55%. Risky: 10–30%. Long Shot: under 10%. The house builds 4–8% margin per leg, which compounds substantially across multi-leg parlays.' },
    { title: 'Parlay History', body: 'Every parlay you place via the Save & Track button is stored locally in your browser. Mark results as Hit or Miss to track your actual record, P&L, and hit rate over time. Data persists across sessions.' },
    { title: 'Responsible Gambling', body: 'Parlays are high-variance entertainment bets. Only wager what you can afford to lose entirely. If gambling is causing financial or personal harm, contact the NCPG Helpline: 1-800-522-4700.' },
  ]
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div style={{ background: T.panel, border: `1px solid ${T.border}`, borderRadius: 3, width: '100%', maxWidth: 600, maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 28px 16px', borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: '"Times New Roman", serif', fontSize: 19, letterSpacing: 2 }}>Betting Guide</span>
          <button onClick={onClose} style={{ fontSize: 10, letterSpacing: 2, color: T.muted, background: 'none', border: 'none', cursor: 'pointer' }}>CLOSE</button>
        </div>
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <div style={{ width: 160, flexShrink: 0, borderRight: `1px solid ${T.border}`, overflowY: 'auto', padding: '8px 0' }}>
            {sections.map((s, i) => (
              <button key={i} onClick={() => setActive(i)}
                style={{ width: '100%', textAlign: 'left', padding: '9px 16px', fontSize: 11, background: 'transparent', border: 'none', borderRight: `2px solid ${active === i ? T.gold : 'transparent'}`, color: active === i ? T.gold : T.muted, cursor: 'pointer', letterSpacing: 0.5, lineHeight: 1.4 }}>
                {s.title}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
            <div style={{ fontFamily: '"Times New Roman", serif', fontSize: 16, color: T.gold, letterSpacing: 1, marginBottom: 12 }}>{sections[active].title}</div>
            <p style={{ fontSize: 12, color: T.dim, lineHeight: 1.85, letterSpacing: 0.3 }}>{sections[active].body}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── UTILITIES ───────────────────────────────────────────────────────────────
function Spinner({ T }: { T: Theme }) {
  return <div style={{ padding: '40px', textAlign: 'center', fontSize: 10, color: T.muted, letterSpacing: 3 }}>Loading…</div>
}
function Empty({ T, text }: { T: Theme; text: string }) {
  return <div style={{ padding: '32px', textAlign: 'center', fontSize: 11, color: T.muted, letterSpacing: 2 }}>{text}</div>
}
