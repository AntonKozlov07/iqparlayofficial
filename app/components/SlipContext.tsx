'use client'
import React, { createContext, useContext, useState, useCallback } from 'react'
import { SlipLeg } from '@/app/lib/types'

interface Ctx {
  legs: SlipLeg[]
  stake: number
  setStake: (n: number) => void
  toggle: (leg: SlipLeg) => void
  remove: (id: string) => void
  clear: () => void
  isActive: (id: string) => boolean
  setLegs: (legs: SlipLeg[]) => void
}

const SlipCtx = createContext<Ctx | null>(null)

export function SlipProvider({ children }: { children: React.ReactNode }) {
  const [legs, setLegs] = useState<SlipLeg[]>([])
  const [stake, setStake] = useState(2)

  const toggle = useCallback((leg: SlipLeg) => {
    setLegs(p => p.some(l => l.id === leg.id) ? p.filter(l => l.id !== leg.id) : [...p, leg])
  }, [])
  const remove = useCallback((id: string) => setLegs(p => p.filter(l => l.id !== id)), [])
  const clear = useCallback(() => setLegs([]), [])
  const isActive = useCallback((id: string) => legs.some(l => l.id === id), [legs])

  return (
    <SlipCtx.Provider value={{ legs, stake, setStake, toggle, remove, clear, isActive, setLegs }}>
      {children}
    </SlipCtx.Provider>
  )
}

export function useSlip() {
  const c = useContext(SlipCtx)
  if (!c) throw new Error('useSlip must be used within SlipProvider')
  return c
}
