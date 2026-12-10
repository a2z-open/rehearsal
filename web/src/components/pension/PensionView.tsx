// What the pension's investment committee sees. Top to bottom: the question, the three managers (no
// positions), the run, one count per pair, and the decision.
// Rule: this view never shows which stocks are shared, in any state. It does not read manager.positions.
import { useState } from 'react'

import type { Manager, Run, RunMode, RunPair } from '@/lib/run'
import { formatBytes, managerName } from '@/lib/run'
import { cn } from '@/lib/utils'

import { PairCard } from './PairCard'
import { Pipeline } from './Pipeline'
import { SlotField } from './SlotField'
import type { SlotFieldState } from './SlotField'

export interface PensionViewProps {
  run: Run
  managers: Manager[]
  start: (mode: RunMode) => void
}

function findPair(pairs: RunPair[], a: string, b: string): RunPair | undefined {
  return pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))
}

function SealedFile({ manager, run }: { manager: Manager; run: Run }) {
  const file = run.managers.find((m) => m.id === manager.id)
  const encrypt = run.steps.find((s) => s.id === 'encrypt')
  const state: SlotFieldState =
    file?.fingerprint || encrypt?.state === 'done' ? 'sealed' : encrypt?.state === 'running' ? 'working' : 'idle'
  const candidate = manager.role === 'candidate'

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-on-night/10 bg-night-raised p-3">
      <span className={cn('display truncate text-[20px]', candidate ? 'text-lime' : 'text-on-night')}>{manager.name}</span>

      <SlotField seed={file?.fingerprint ?? manager.id} state={state} rows={3} className="mt-3" />

      <div className={cn('mono-data mt-2 truncate', state === 'sealed' ? 'text-on-night/85' : 'text-on-night-muted')}>
        {state === 'sealed' ? `Encrypted · ${formatBytes(file?.ciphertext_bytes)}` : state === 'working' ? 'Encrypting' : 'Not made yet'}
      </div>
    </div>
  )
}

function Decision({ run, managers, candidate }: { run: Run; managers: Manager[]; candidate: Manager }) {
  if (run.state !== 'done') return null
  const flagged = run.pairs
    .filter((p) => (p.a === candidate.id || p.b === candidate.id) && p.count >= run.review_at)
    .sort((x, y) => y.count - x.count)

  if (flagged.length === 0) {
    return (
      <section className="animate-rise rounded-2xl border bg-paper-raised px-6 py-4">
        <div className="label-mono text-ink-muted">Committee rule · {run.review_at} or more shared means a review</div>
        <p className="display mt-2 text-[28px]">No review needed</p>
        <p className="mt-1.5 text-[13.5px] text-ink-muted">
          Every pair that includes {candidate.name} is below {run.review_at} of 10.
        </p>
      </section>
    )
  }

  const top = flagged[0]
  const other = managerName(managers, top.a === candidate.id ? top.b : top.a)
  return (
    <section role="status" className="dark animate-rise overflow-hidden rounded-2xl bg-night text-on-night">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-6 px-6 py-4">
        <div>
          <div className="label-mono flex items-center gap-2 text-[#ff8068]">
            <span className="size-1.5 rounded-full bg-[#ff8068]" />
            Committee rule met · {run.review_at} or more shared means a review
          </div>
          <h3 className="display mt-2 text-[30px]">Review the proposed allocation</h3>
          <p className="mt-2 max-w-[56ch] text-[13px] leading-snug text-on-night/75">
            {top.count} of {candidate.name}’s ten largest positions are already top-ten positions at {other}, a manager
            we pay. The committee still does not know which ones, and does not need to.
          </p>
        </div>
        <figure className="max-w-[220px] border-l border-on-night/15 pl-5">
          <figcaption className="label-mono text-on-night-muted">Ask {candidate.name}</figcaption>
          <blockquote className="display mt-1.5 text-[19px] leading-[1.15]">
            “What diversification would this mandate add?”
          </blockquote>
        </figure>
      </div>
    </section>
  )
}

export function PensionView({ run, managers, start }: PensionViewProps) {
  const [mode, setMode] = useState<RunMode>('fog')


  const candidate = managers.find((m) => m.role === 'candidate') ?? managers[0]
  if (!candidate) return null
  const current = managers.filter((m) => m.id !== candidate.id)

  // candidate pairs first, then the pairs among managers the pension already pays
  const slots: { a: Manager; b: Manager; includesCandidate: boolean }[] = [
    ...current.map((m) => ({ a: candidate, b: m, includesCandidate: true })),
    ...current.flatMap((m, i) => current.slice(i + 1).map((n) => ({ a: m, b: n, includesCandidate: false }))),
  ]

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-4 px-6 py-5">
      <header>
        <h2 className="display text-[30px] text-balance">
          How many of {candidate.name}’s ten biggest positions are already top-ten positions at a manager we pay?
        </h2>
      </header>

      <section aria-label="Three encrypted files. No positions on this screen" className="dark rounded-2xl bg-night p-2 text-on-night">
        <div className="grid grid-cols-3 gap-2">
          <SealedFile manager={candidate} run={run} />
          {current.map((m) => (
            <SealedFile key={m.id} manager={m} run={run} />
          ))}
        </div>
      </section>

      <Pipeline run={run} mode={mode} onMode={setMode} onRun={() => start(mode)} onReplay={() => start('replay')} />

      <section aria-label="Results: one number per pair">
        <div className="grid grid-cols-3 gap-4">
          {slots.map(({ a, b, includesCandidate }) => (
            <PairCard
              key={`${a.id}-${b.id}`}
              nameA={a.name}
              nameB={b.name}
              pair={findPair(run.pairs, a.id, b.id)}
              reviewAt={run.review_at}
              includesCandidate={includesCandidate}
              runState={run.state}
            />
          ))}
        </div>
      </section>

      <Decision run={run} managers={managers} candidate={candidate} />
    </div>
  )
}
