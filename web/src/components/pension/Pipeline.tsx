// The run control: mode, the Run button, the five steps with state and time, and a one-line narration.
import { Check, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Run, RunMode, RunStep, StepId } from '@/lib/run'
import { formatSeconds, MODE_LABEL } from '@/lib/run'
import { cn } from '@/lib/utils'

const NARRATION: Record<StepId, string> = {
  keygen: 'pension makes a key pair. the secret key stays on this machine.',
  encrypt: 'each manager encrypts its top ten on its own machine.',
  send: 'encrypted files go to the evaluator. never to the pension.',
  compute: 'evaluator multiplies the encrypted files slot by slot. it cannot read them.',
  decrypt: 'pension decrypts one number per pair.',
}

function narration(run: Run): string {
  if (run.state === 'failed') return `stopped. ${run.error ?? 'the run failed.'}`
  if (run.state === 'done') return `done. ${run.pairs.length} pairs decrypted. no stock name left any machine.`
  const running = run.steps.find((s) => s.state === 'running')
  if (running) return NARRATION[running.id] ?? running.label
  if (run.state === 'running') return 'starting.'
  return 'ready. three encrypted files, three pairs, one number each.'
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Types a line out the way a terminal prints it. Mount it with key={text} so each new line starts over. */
function Typed({ text }: { text: string }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? text.length : 0))
  useEffect(() => {
    if (reducedMotion()) return
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n >= text.length) window.clearInterval(id)
        return Math.min(text.length, n + 2)
      })
    }, 16)
    return () => window.clearInterval(id)
  }, [text])
  return <>{text.slice(0, shown)}</>
}

/** What kind of run the numbers on screen come from. Always in words, next to the narration. */
function runKind(run: Run): string {
  if (run.mock) return 'Mock playback'
  const mode = MODE_LABEL[run.mode] ?? run.mode
  return run.job_id ? `${mode} · job ${run.job_id}` : mode
}

function StepNode({ step, index }: { step: RunStep; index: number }) {
  if (step.state === 'done') {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-ink text-paper-raised">
        <Check className="size-3.5" strokeWidth={2.5} />
      </span>
    )
  }
  if (step.state === 'failed') {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-coral text-paper-raised">
        <X className="size-3.5" strokeWidth={2.5} />
      </span>
    )
  }
  if (step.state === 'running') {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-lime">
        <span className="size-3 animate-spin-slow rounded-full border-[1.5px] border-ink border-t-transparent" />
      </span>
    )
  }
  return (
    <span className="mono-data flex size-6 items-center justify-center rounded-full border border-ink/25 text-[10px] text-ink-muted">
      {index + 1}
    </span>
  )
}

export function Pipeline({
  run, mode, onMode, onRun,
}: { run: Run; mode: RunMode; onMode: (m: RunMode) => void; onRun: () => void }) {
  const running = run.state === 'running'
  const line = narration(run)

  return (
    <section aria-label="Encrypted check" className="rounded-2xl border bg-paper-raised">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-5">
        <div>
          <h3 className="display text-[26px]">Encrypted check</h3>
          <p className="mt-1 text-[13px] text-ink-muted">Five steps. Nobody but the pension can open a result.</p>
        </div>
        <div className="flex items-center gap-3">
          <ToggleGroup
            aria-label="Where the check runs"
            size="sm"
            spacing={0}
            variant="outline"
            value={[mode]}
            onValueChange={(v) => {
              const next = v[0] as RunMode | undefined
              if (next) onMode(next)
            }}
          >
            {(Object.keys(MODE_LABEL) as RunMode[]).map((m) => (
              <ToggleGroupItem key={m} value={m} disabled={running} className="px-3">
                {MODE_LABEL[m]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button variant="signal" size="lg" onClick={onRun} disabled={running} className="h-10 px-5">
            {running ? (
              <span data-icon="inline-start" className="size-3.5 animate-spin-slow rounded-full border-[1.5px] border-ink border-t-transparent" />
            ) : (
              <Play data-icon="inline-start" fill="currentColor" />
            )}
            {running ? 'Running' : 'Run encrypted check'}
          </Button>
        </div>
      </div>

      <ol className="grid grid-cols-5 px-6 pt-6 pb-5">
        {run.steps.map((step, i) => (
          <li key={step.id} className="min-w-0 pr-4">
            <div className="flex items-center">
              <StepNode step={step} index={i} />
              {i < run.steps.length - 1 && (
                <span className={cn('ml-2 h-px flex-1 transition-colors duration-500', step.state === 'done' ? 'bg-ink' : 'bg-ink/15')} />
              )}
            </div>
            <div className="label-mono mt-3 text-ink-muted">{step.who}</div>
            <div className={cn('mt-1 text-[13px] leading-snug font-medium', step.state === 'waiting' && 'text-ink/55')}>{step.label}</div>
            <div className={cn('mono-data mt-1.5', step.state === 'running' ? 'text-ink' : 'text-ink-muted')}>
              {step.state === 'done' ? formatSeconds(step.seconds) : step.state === 'running' ? 'running' : step.state === 'failed' ? 'failed' : '—'}
            </div>
          </li>
        ))}
      </ol>

      <div className="dark mx-2 mb-2 flex items-center gap-2.5 rounded-xl bg-night px-4 py-3 font-mono text-[12.5px] text-on-night" aria-live="polite">
        <span className="text-lime">›</span>
        <span className="min-w-0 truncate">
          <Typed key={line} text={line} />
        </span>
        <span className="-ml-1 inline-block h-[15px] w-[7px] shrink-0 animate-caret bg-on-night" aria-hidden="true" />
        <span className="label-mono ml-auto shrink-0 pl-3 text-on-night-muted">{runKind(run)}</span>
      </div>
    </section>
  )
}
