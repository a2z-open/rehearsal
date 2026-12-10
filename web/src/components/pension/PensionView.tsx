// What the pension's investment committee sees. Top to bottom: the question, the three managers (no
// positions), the run, one count per pair, and the decision.
// Rule: this view never shows which stocks are shared, in any state. It does not read manager.positions.
import { EyeOff, Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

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
    <div className="flex min-w-0 flex-col rounded-xl border border-on-night/10 bg-night-raised p-4">
      <div className="flex items-center justify-between gap-2">
        <span className={cn('label-mono truncate', candidate ? 'text-lime' : 'text-on-night-muted')}>
          {candidate ? 'Candidate' : 'Current manager'}
        </span>
        <Lock className={cn('size-3.5 transition-colors duration-500', state === 'sealed' ? 'text-lime' : 'text-on-night/25')} aria-hidden="true" />
      </div>
      <div className="display mt-2.5 truncate text-[30px] text-on-night">{manager.name}</div>

      <SlotField seed={file?.fingerprint ?? manager.id} state={state} className="mt-4" />

      <dl className="mt-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <dt className="label-mono whitespace-nowrap text-on-night-muted">Top 10</dt>
          <dd className="flex gap-[3px]" aria-label="Hidden">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="h-2.5 w-[7px] rounded-[1.5px] bg-on-night/30" />
            ))}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="label-mono whitespace-nowrap text-on-night-muted">File</dt>
          <dd className={cn('mono-data truncate', state === 'sealed' ? 'text-on-night/85' : 'text-on-night-muted')}>
            {state === 'sealed'
              ? [formatBytes(file?.ciphertext_bytes), file?.fingerprint?.slice(0, 8)].filter(Boolean).join(' · ')
              : state === 'working'
                ? 'encrypting'
                : 'not made yet'}
          </dd>
        </div>
      </dl>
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
      <section className="animate-rise rounded-2xl border bg-paper-raised px-6 py-5">
        <div className="label-mono text-ink-muted">Committee rule · {run.review_at} or more shared means a review</div>
        <p className="display mt-2 text-[28px]">No review needed.</p>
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
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-8 px-7 py-6">
        <div>
          <div className="label-mono flex items-center gap-2 text-[#ff8068]">
            <span className="size-1.5 rounded-full bg-[#ff8068]" />
            Committee rule met · {run.review_at} or more shared means a review
          </div>
          <h3 className="display mt-3 text-[40px]">
            Review the <em>proposed allocation.</em>
          </h3>
          <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-on-night/75">
            {top.count} of {candidate.name}’s ten largest positions are already top-ten positions at {other}, a manager
            we pay. The committee still does not know which ones, and does not need to.
          </p>
        </div>
        <figure className="max-w-[260px] border-l border-on-night/15 pl-6">
          <figcaption className="label-mono text-on-night-muted">Ask {candidate.name}</figcaption>
          <blockquote className="display mt-2 text-[22px] leading-[1.15] italic">
            “What diversification would this mandate add?”
          </blockquote>
        </figure>
      </div>
    </section>
  )
}

export function PensionView({ run, managers, start }: PensionViewProps) {
  const [mode, setMode] = useState<RunMode>('fog')

  // Keep the action in view without the presenter scrolling: the files and the steps while it runs,
  // the counts and the decision when it is done.
  const managersRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const lastState = useRef(run.state)
  useEffect(() => {
    const before = lastState.current
    lastState.current = run.state
    if (before === run.state) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (run.state === 'running') managersRef.current?.scrollIntoView({ behavior, block: 'start' })
    if (run.state === 'done' || run.state === 'failed') endRef.current?.scrollIntoView({ behavior, block: 'end' })
  }, [run.state])

  const candidate = managers.find((m) => m.role === 'candidate') ?? managers[0]
  if (!candidate) return null
  const current = managers.filter((m) => m.id !== candidate.id)

  // candidate pairs first, then the pairs among managers the pension already pays
  const slots: { a: Manager; b: Manager; includesCandidate: boolean }[] = [
    ...current.map((m) => ({ a: candidate, b: m, includesCandidate: true })),
    ...current.flatMap((m, i) => current.slice(i + 1).map((n) => ({ a: m, b: n, includesCandidate: false }))),
  ]

  return (
    <div className="relative mx-auto flex max-w-[1040px] flex-col gap-6 px-8 pt-8 pb-8">
      <div className="dot-grid pointer-events-none absolute top-0 right-0 h-40 w-72 [mask-image:linear-gradient(225deg,black,transparent_70%)]" aria-hidden="true" />

      <header className="relative">
        <p className="label-mono text-ink-muted">Investment committee · proposed allocation to {candidate.name}</p>
        <h2 className="display mt-3 max-w-[900px] text-[42px] text-balance">
          How many of {candidate.name}’s ten biggest positions are{' '}
          <em>already top-ten positions at a manager we pay?</em>
        </h2>
        <p className="mt-3.5 max-w-[70ch] text-[14.5px] leading-relaxed text-ink-muted">
          Answered while the holdings are still private. You get one number for each pair of managers. You never get a
          stock name.
        </p>
      </header>

      <section ref={managersRef} aria-label="Managers" className="dark scroll-mt-5 rounded-2xl bg-night p-3 text-on-night">
        <div className="flex items-center justify-between gap-4 px-2 pt-1 pb-3">
          <span className="label-mono text-on-night-muted">Three encrypted files · 32,768 slots each</span>
          <span className="label-mono flex items-center gap-1.5 text-on-night-muted">
            <EyeOff className="size-3" aria-hidden="true" />
            No positions on this screen
          </span>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1fr)] items-stretch gap-3">
          <SealedFile manager={candidate} run={run} />
          <div className="flex flex-col items-center justify-center gap-2 px-1" aria-hidden="true">
            <span className="w-px flex-1 bg-on-night/12" />
            <span className="label-mono [writing-mode:vertical-rl] text-on-night-muted">compared with</span>
            <span className="w-px flex-1 bg-on-night/12" />
          </div>
          {current.map((m) => (
            <SealedFile key={m.id} manager={m} run={run} />
          ))}
        </div>
      </section>

      <Pipeline run={run} mode={mode} onMode={setMode} onRun={() => start(mode)} />

      <section aria-label="Results">
        <div className="flex items-baseline justify-between gap-4 pb-3">
          <h3 className="label-mono text-ink-muted">Results · one number per pair</h3>
          <span className="label-mono text-ink-muted">Review line · {run.review_at} of 10</span>
        </div>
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
      <div ref={endRef} className="-mt-6 h-px scroll-mb-7" aria-hidden="true" />
    </div>
  )
}
