// The run control: mode, the Run button, the five steps with state and time, and a one-line narration.
import { Check, Play, RotateCcw, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Run, RunMode, RunStep } from '@/lib/run'
import { MODE_LABEL, stepLabel } from '@/lib/run'
import { cn } from '@/lib/utils'

const MODE_HELP: Record<RunMode, string> = {
  fog: 'Compares the encrypted lists on a remote computer.',
  sim: 'Runs the comparison on this computer.',
  replay: 'Shows the results from a saved Fog run.',
}

function narration(run: Run): string {
  if (run.state === 'failed') {
    const failedStep = run.steps.find((s) => s.state === 'failed')
    return failedStep ? `This step failed — ${stepLabel(failedStep)}.` : 'The check couldn’t finish.'
  }
  if (run.state === 'done') return `Check complete. ${run.pairs.length} ${run.pairs.length === 1 ? 'comparison' : 'comparisons'} ready.`
  if (run.state === 'running') return 'Check running.'
  return 'Choose a mode and run the check.'
}

function StepNode({ step, index }: { step: RunStep; index: number }) {
  if (step.state === 'done') {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-success-soft text-success">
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
      <span className="flex size-6 items-center justify-center rounded-full bg-violet-soft">
        <span className="size-3 animate-spin-slow rounded-full border-[1.5px] border-violet border-t-transparent" />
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
  run, mode, onMode, onRun, onReplay,
}: { run: Run; mode: RunMode; onMode: (m: RunMode) => void; onRun: () => void; onReplay: () => void }) {
  const running = run.state === 'running'
  const line = narration(run)

  return (
    <section aria-label="Encrypted check" className="rounded-xl border bg-paper-raised">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 sm:px-5">
        <h4 className="text-base font-semibold">{run.state === 'done' ? 'Run another check' : 'Encrypted check'}</h4>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ToggleGroup
            aria-label="Run mode" aria-describedby="run-mode-help"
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
              <ToggleGroupItem key={m} value={m} disabled={running} className="px-2 sm:px-3">
                {MODE_LABEL[m]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button variant="outline" size="lg" onClick={onReplay} className="h-10 px-3">
            <RotateCcw data-icon="inline-start" />
            Replay saved run
          </Button>
          <Button variant="signal" size="lg" onClick={onRun} disabled={running} className="h-10 px-3 sm:px-5">
            {running ? (
              <span data-icon="inline-start" className="size-3.5 animate-spin-slow rounded-full border-[1.5px] border-current border-t-transparent" />
            ) : (
              <Play data-icon="inline-start" fill="currentColor" />
            )}
            {running ? 'Running' : 'Run check'}
          </Button>
        </div>
      </div>

      <p id="run-mode-help" className="px-3 pt-2 text-xs text-ink-muted sm:px-5">{run.mock ? 'This demo uses sample data.' : MODE_HELP[mode]}</p>

      <ol className="grid grid-cols-1 gap-3 px-3 pt-4 pb-3 sm:grid-cols-2 sm:px-5 md:grid-cols-5">
        {run.steps.map((step, i) => (
          <li key={step.id} aria-label={`${stepLabel(step)} (${step.state})`} aria-current={step.state === 'running' ? 'step' : undefined} className="flex min-w-0 items-start gap-2 md:block">
            <div className="flex shrink-0 items-center">
              <StepNode step={step} index={i} />
              {i < run.steps.length - 1 && (
                <span className={cn('ml-2 hidden h-px flex-1 transition-colors duration-500 md:block', step.state === 'done' ? 'bg-success/35' : 'bg-border')} />
              )}
            </div>
            <div className="min-w-0 md:mt-2">
              <div className={cn('mt-1 text-[13px] leading-snug font-medium', step.state === 'waiting' && 'text-ink/55')}>{stepLabel(step)}</div>
            </div>
          </li>
        ))}
      </ol>

      <div className="border-t px-3 py-2.5 text-[13px] wrap-anywhere sm:px-5" aria-live="polite">
        {line}
      </div>
    </section>
  )
}
