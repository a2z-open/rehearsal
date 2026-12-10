// Rule: this view never shows which stocks are shared, in any state. It does not read manager.positions.
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

import { CountUp, Depth, Reveal, Tilt } from '@/components/fx/fx'
import { useFollowMouse } from '@/components/fx/motion'
import { ProofPanel } from '@/components/proof/ProofPanel'
import { RunDetails } from '@/components/shell/RunDetails'
import type { Manager, Run, RunMode, RunPair } from '@/lib/run'
import { formatBytes, managerName, runFailureMessage } from '@/lib/run'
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
      <span className={cn('display text-[20px]', candidate ? 'text-sky' : 'text-on-night')}>{manager.name}</span>

      <SlotField seed={file?.fingerprint ?? manager.id} state={state} rows={3} className="mt-3" />

      <div className={cn('mono-data mt-2', state === 'sealed' ? 'text-on-night/85' : 'text-on-night-muted')}>
        {state === 'sealed' ? `Encrypted · ${formatBytes(file?.ciphertext_bytes)}` : state === 'working' ? 'Encrypting' : 'Not encrypted yet'}
      </div>
    </div>
  )
}

function Decision({
  run, candidate, reviewedPair, managers,
}: { run: Run; candidate: Manager; reviewedPair?: RunPair; managers: Manager[] }) {
  const follow = useFollowMouse<HTMLElement>()
  if (run.state !== 'done') {
    const title = {
      idle: 'Check for shared stocks',
      running: 'Checking for shared stocks',
      failed: 'The check couldn’t finish',
    }[run.state]

    const message = {
      idle: `Compare ${candidate.name}’s 10 largest holdings with the top 10 for each hedge fund we already invest with.`,
      running: 'The results will appear here when the check finishes.',
      failed: runFailureMessage(run),
    }[run.state]

    return (
      <header role="status" className="rounded-xl border bg-paper-raised p-5 sm:p-7">
        <h2 className="display text-[32px] sm:text-[42px]">{title}</h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed wrap-anywhere text-ink-muted">{message}</p>
      </header>
    )
  }

  if (!reviewedPair) {
    return (
      <section role="status" className="rounded-xl border bg-paper-raised p-5 sm:p-7">
        <h2 className="display text-[32px] sm:text-[42px]">No review needed</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {candidate.name} shares {run.review_at - 1} or fewer of its top 10 stocks with each hedge fund we already invest with. The
          investment goes ahead as normal. At {run.review_at} or more, the committee would review it first.
        </p>
      </section>
    )
  }

  const other = managerName(managers, reviewedPair.a === candidate.id ? reviewedPair.b : reviewedPair.a)

  return (
    <section role="status" {...follow} className="result-gradient rounded-xl border p-5 sm:p-7">
      <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:gap-7">
        <div>
          <h2 className="display max-w-[18ch] text-[30px] sm:text-[38px] lg:text-[44px]">
            Review the proposed investment
          </h2>
          <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-ink-muted">
            {run.review_at - 1} or fewer shared stocks is fine. At {run.review_at} or more, the committee reviews the
            investment before approving it.
          </p>
        </div>

        <Tilt max={10} className="min-w-0 rounded-lg border border-white/85 bg-white/95 p-4 shadow-[0_10px_28px_#25366d1a] sm:p-5">
          <Depth z={14}>
            <p className="text-sm font-medium text-ink-muted">Stocks in both top 10 lists</p>
          </Depth>
          <Depth z={46} className="mt-2 flex items-baseline gap-2">
            <strong className="display text-[50px] leading-none tabular-nums text-violet sm:text-[60px]">
              <CountUp value={reviewedPair.count} />
            </strong>
            <span className="text-lg text-ink-muted">of 10</span>
          </Depth>
          <Depth z={24}>
            <p className="mt-3 text-sm font-semibold">{candidate.name} and {other}</p>
          </Depth>
        </Tilt>
      </div>

      <div className="mt-5 flex items-start gap-2 border-t border-ink/10 pt-4 text-sm">
        <ArrowRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-violet" />
        <p><strong className="font-semibold">Ask {candidate.name}</strong> “How would investing with you spread our risk?”</p>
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

  const reviewedPair = run.state === 'done'
    ? run.pairs
        .filter((p) => (p.a === candidate.id || p.b === candidate.id) && p.count >= run.review_at)
        .sort((a, b) => b.count - a.count)[0]
    : undefined

  const results = slots
    .map((slot) => ({ ...slot, pair: findPair(run.pairs, slot.a.id, slot.b.id) }))
    .filter(({ pair }) => !reviewedPair || pair !== reviewedPair)

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-5 px-4 py-5 sm:gap-6 sm:px-8 sm:py-8">
      <Reveal>
        <Decision run={run} candidate={candidate} reviewedPair={reviewedPair} managers={managers} />
      </Reveal>

      {(run.state === 'done' || run.pairs.length > 0) && results.length > 0 && (
        <section aria-labelledby="pair-results">
          <h3 id="pair-results" className="mb-3 text-base font-semibold">
            {reviewedPair ? 'Other comparisons' : 'Comparison results'}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3 sm:gap-4">
            {results.map(({ a, b, includesCandidate, pair }, i) => (
              <Reveal key={`${a.id}-${b.id}`} delay={120 + i * 90} className="min-w-0">
              <PairCard
                key={`${a.id}-${b.id}`}
                nameA={a.name}
                nameB={b.name}
                pair={pair}
                reviewAt={run.review_at}
                includesCandidate={includesCandidate}
                runState={run.state}
              />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <Reveal delay={200}>
      <RunDetails expandByDefault={run.state !== 'done'}>
        <div className="flex min-w-0 flex-col gap-4">
          <Pipeline
            run={run}
            mode={mode}
            onMode={setMode}
            onRun={() => start(mode)}
            onReplay={() => start('replay')}
          />

          <section aria-label="Encrypted files" className="dark rounded-xl bg-night p-3 text-on-night sm:p-4">
            <h4 className="mb-3 text-sm font-semibold">Encrypted files</h4>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2">
              <SealedFile manager={candidate} run={run} />
              {current.map((m) => (
                <SealedFile key={m.id} manager={m} run={run} />
              ))}
            </div>
          </section>

          <section aria-labelledby="run-evidence" className="min-w-0 rounded-xl border px-3 py-4 sm:px-5">
            <h4 id="run-evidence" className="mb-4 text-base font-semibold">How we checked the results</h4>
            <ProofPanel run={run} managers={managers} />
          </section>
        </div>
      </RunDetails>
      </Reveal>
    </div>
  )
}
