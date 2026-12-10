// Rule: this panel never shows which stocks are shared. It reads manager names and roles, never positions.
import { memo, useEffect, useRef } from 'react'

import type { Manager, Run, RunMode } from '@/lib/run'

import { mountCheck } from './check'
import './umbra.css'

export interface UmbraCheckProps {
  run: Run
  online: boolean
  start: (mode: RunMode) => void
  managers: Manager[]
}

// Rendered once. check.ts fills and updates the inner parts, so React must not re-render them.
const Markup = memo(function Markup({ candidate }: { candidate: string }) {
  return (
    <div className="ux-panel">
      <div className="ux-screen" data-ux="screen">
        <canvas className="ux-stage" data-ux="stage" aria-hidden="true" />
        <div className="ux-ui">
          <div className="ux-ask">
            <h3>Does {candidate} crowd a hedge fund we already invest with?</h3>
            <div className="ux-actions">
              <button className="ux-run" data-ux="run">Run encrypted check</button>
              <button className="ux-ghost" data-ux="replay" hidden>Replay saved run</button>
            </div>
            <div className="ux-modes" data-ux="modes" role="radiogroup" aria-label="Where the encrypted check runs" hidden>
              <button role="radio" data-mode="fog">Fog</button>
              <button role="radio" data-mode="sim">Simulator</button>
            </div>
          </div>
          <div className="ux-answer" aria-live="polite">
            <div className="ux-count" data-ux="count">
              <div className="ux-roll" aria-hidden="true"><div className="ux-strip" data-ux="strip" /></div>
              <span className="ux-of">of 10</span>
            </div>
            <div className="ux-pairname" data-ux="pairname" />
            <p className="ux-verdict" data-ux="verdict" />
            <div className="ux-pairs" data-ux="pairs" />
          </div>
          <div className="ux-rail" data-ux="rail" />
          <dl className="ux-proof" data-ux="proof" />
        </div>
      </div>
      <dl className="ux-chip ux-time">
        <dt>Wall time for the whole run</dt>
        <dd data-ux="chip-time">—</dd>
        <div className="ux-split" data-ux="chip-split" />
      </dl>
      <dl className="ux-chip ux-err">
        <dt>Largest error, all pairs</dt>
        <dd data-ux="chip-err">—</dd>
        <p className="ux-note" data-ux="chip-note">Waiting for a run</p>
      </dl>
    </div>
  )
})

export function UmbraCheck({ run, online, start, managers }: UmbraCheckProps) {
  const root = useRef<HTMLElement>(null)
  const live = useRef({ run, online, start, managers })
  useEffect(() => {
    live.current = { run, online, start, managers }
  })

  useEffect(() => {
    if (!root.current) return
    const find = (id: string) => live.current.managers.find((m) => m.id === id)
    return mountCheck(root.current, {
      getRun: () => live.current.run,
      getOnline: () => live.current.online,
      start: (mode: RunMode) => live.current.start(mode),
      name: (id: string) => find(id)?.name ?? id,
      role: (id: string) => find(id)?.role,
    })
  }, [])

  const candidate = managers.find((m) => m.role === 'candidate')?.name ?? 'the candidate'
  return (
    <section ref={root} className="ux" aria-label="The encrypted check">
      <Markup candidate={candidate} />
    </section>
  )
}
