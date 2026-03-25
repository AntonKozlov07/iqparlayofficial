# ParlayIQ v2

NBA · NFL · NHL smart parlay builder with real FanDuel odds, player props, risk assessment, and parlay creator.

---

## What's real vs. estimated

| Data | Source | Notes |
|---|---|---|
| Game moneylines | The Odds API → FanDuel | Live, refreshed every 5 min |
| Spreads & totals | The Odds API → FanDuel | NFL & NHL |
| Win probabilities | Derived from real odds | Vig removed mathematically |
| Player props (pts/reb/ast/3s/blks) | The Odds API → FanDuel | Real lines, fetched per game on click |
| NFL props (pass/rush/rec yds, TDs) | The Odds API → FanDuel | Real lines |
| NHL props (goals/assists/shots) | The Odds API → FanDuel | Real lines |
| Parlay math & EV | Calculated locally | Mathematically accurate |

---

## Quick start (local)

```bash
# 1. Unzip and enter folder
cd parlayiq

# 2. Install dependencies
npm install

# 3. Copy env file
cp .env.local.example .env.local
# .env.local already has your API key set

# 4. Run
npm run dev
# → http://localhost:3000
```

---

## Deploy to Vercel (5 min)

```bash
# Push to GitHub first
git init
git add .
git commit -m "ParlayIQ v2"
git branch -M main
# Create a repo at github.com, then:
git remote add origin https://github.com/YOUR_USER/parlayiq.git
git push -u origin main
```

Then:
1. Go to **vercel.com** → Add New Project → import your repo
2. Under **Environment Variables** add:
   - `ODDS_API_KEY` = `4ee56ecef60198c0cc6c8a33a19515ab`
   - `USE_MOCK_DATA` = `false`
3. Click **Deploy**

> **Important:** Don't commit `.env.local` to GitHub — it's in `.gitignore`. Add the key manually in Vercel's dashboard.

---

## API quota

- **Free tier:** 500 requests/month
- Games (h2h + spreads + totals) = 3 requests per sport fetch, cached 5 min
- Player props = 1 request per game clicked, cached 10 min
- At normal usage (checking a few times a day) you'll stay well under quota

---

## Project structure

```
parlayiq/
├── app/
│   ├── api/
│   │   ├── odds/route.ts       ← Games + ML + spreads + totals
│   │   └── events/route.ts     ← Per-game player props
│   ├── components/
│   │   └── SlipContext.tsx     ← Global parlay state
│   ├── lib/
│   │   ├── types.ts            ← All TypeScript types
│   │   ├── odds.ts             ← Math utilities
│   │   └── mockData.ts         ← Fallback data
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                ← Full app UI
├── .env.local                  ← API key (never commit)
├── .env.local.example
└── package.json
```

---

## Adding more sports later

In `app/api/odds/route.ts`, add to `SPORT_KEYS`:
```ts
mlb: 'baseball_mlb',
epl: 'soccer_epl',
```

Then add the sport button in `app/page.tsx` in the `SPORTS` array.

---

## Responsible gambling

This app is for personal informational use only. Only bet what you can afford to lose.
NCPG Helpline: **1-800-522-4700**
