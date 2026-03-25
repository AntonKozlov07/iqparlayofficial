import type { Metadata } from 'next'
import './globals.css'
import { SlipProvider } from './components/SlipContext'

export const metadata: Metadata = {
  title: 'ParlayIQ — NBA · NFL · NHL Smart Parlay Builder',
  description: 'Build smarter parlays with real FanDuel odds, risk assessment, player props, and full schedules for NBA, NFL, and NHL.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SlipProvider>
          {children}
        </SlipProvider>
      </body>
    </html>
  )
}
