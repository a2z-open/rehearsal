// Mode and job ID, total wall time, where the time went across the five steps, bytes up and down, and
// for each pair the decrypted value beside the plaintext answer. Never a stock name.
import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Run, RunMode, RunStepPart, StepId } from '@/lib/run'
import { formatBytes, formatSeconds, managerName, MODE_LABEL, runFailureMessage, stepLabel } from '@/lib/run'
import { cn } from '@/lib/utils'

export interface ProofPanelProps {
  run: Run
  managers: Manager[]
  /** false in a manager's view: the counts are the pension's, and a manager never sees one (docs/privacy.md). */
  counts?: boolean
}

// One shade per step. Compute is the step that runs on the Fog, so it gets the signal colour.
const STEP_SHADE: Record<StepId, string> = {
  keygen: 'bg-ink/25',
  encrypt: 'bg-ink/45',
  send: 'bg-sky',
  compute: 'bg-cobalt',
  decrypt: 'bg-ink',
}

const MODE_BADGE: Record<RunMode, string> = {
  fog: 'bg-violet-soft text-violet',
  sim: 'border border-ink/25 text-ink',
  replay: 'bg-sky text-ink',
}

/** Two significant figures, per STYLE.md. */
function formatError(e: number): string {
  if (e === 0) return '0'
  return e.toPrecision(2).replace(/e([+-])(\d)$/, 'e$1$2')
}

function Block({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('border-b py-4 first:pt-0 last:border-b-0', className)}>
      <div className="label-mono pb-2.5 text-ink-muted">{label}</div>
      {children}
    </section>
  )
}

function ModeAndJob({ run }: { run: Run }) {
  if (run.state === 'idle') {
    return <Block label="Run mode"><p className="text-sm text-ink-muted">No run yet.</p></Block>
  }

  return (
    <Block label="Run mode">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn('label-mono flex h-[20px] items-center rounded-[4px] px-1.5', MODE_BADGE[run.mode])}>
          {MODE_LABEL[run.mode] ?? run.mode}
        </span>
        {run.mock && (
          <span className="label-mono flex h-[20px] items-center rounded-[4px] border border-dashed border-ink/35 px-1.5 text-ink-muted">
            Demo data
          </span>
        )}
      </div>
      {run.job_id && (
        <div className="mt-3">
          <div className="text-[12px] text-ink-muted">Fog run ID</div>
          <div className="mono-data mt-0.5 text-[12.5px] break-all text-ink">{run.job_id}</div>
        </div>
      )}
      {run.mode === 'replay' && !run.mock && (
        <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">These results and times come from a saved Fog run.</p>
      )}
    </Block>
  )
}

const FOG_PART_LABEL: Record<string, string> = {
  'Fog worker': 'Get a Fog worker',
  'Record job': 'Save the run record',
  Upload: 'Send the encrypted files',
  'Fog + results': 'Compare and return the results',
}

function FogTiming({ parts }: { parts: RunStepPart[] }) {
  const total = parts.reduce((sum, part) => sum + part.seconds, 0)

  return (
    <figure className="mt-2 mb-1 rounded-lg border bg-paper px-3 py-3 sm:px-4">
      <figcaption className="mb-2 text-sm font-semibold">Where the Fog time went</figcaption>
      <ul className="space-y-2">
        {parts.map((part) => (
          <li key={part.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1" title={part.label}>
            <span>{FOG_PART_LABEL[part.short] ?? part.short}</span>
            <span className="mono-data text-ink-muted">{formatSeconds(part.seconds)}</span>
            <div aria-hidden="true" className="col-span-2 h-1.5 rounded-sm bg-violet-soft">
              <div
                className="h-full rounded-sm bg-violet"
                style={{ width: `${total > 0 ? (part.seconds / total) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  )
}

function Timing({ run }: { run: Run }) {
  const done = run.steps.filter((s) => s.state === 'done' && s.seconds !== null)
  const sum = done.reduce((t, s) => t + (s.seconds ?? 0), 0)
  return (
    <Block label="Total time">
      <div className="flex items-baseline gap-2">
        <span className="display text-[44px] leading-none tabular-nums">
          {run.total_seconds !== null ? run.total_seconds.toFixed(1) : '—'}
        </span>
        <span className="text-lg text-ink-muted">seconds</span>
      </div>

      <div className="mt-4 flex h-2.5 gap-px overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
        {sum > 0 &&
          done.map((s) => (
            <span
              key={s.id}
              className={cn('h-full', STEP_SHADE[s.id])}
              style={{ width: `${Math.max(1.5, ((s.seconds ?? 0) / sum) * 100)}%` }}
            />
          ))}
      </div>

      <ul className="mt-3 flex flex-col gap-1.5">
        {run.steps.map((s) => (
          <li key={s.id} className="text-[12.5px]">
            <div className="flex items-center gap-2">
              <span className={cn('size-2 shrink-0 rounded-[2px]', STEP_SHADE[s.id])} />
              <span className={cn('min-w-0 flex-1', s.state === 'waiting' && 'text-ink-muted')}>
                {stepLabel(s)}
              </span>
              <span className="mono-data shrink-0 text-ink-muted">
                {s.state === 'done' ? formatSeconds(s.seconds) : s.state === 'running' ? 'Running' : s.state === 'failed' ? 'Failed' : '—'}
              </span>
            </div>
            {s.id === 'compute' && s.state === 'done' && s.parts && <FogTiming parts={s.parts} />}
          </li>
        ))}
      </ul>
    </Block>
  )
}

function Traffic({ run }: { run: Run }) {
  return (
    <Block label="Encrypted data sent and received">
      <dl className="grid grid-cols-2 gap-3">
        {[
          ['Sent', run.up_bytes],
          ['Received', run.down_bytes],
        ].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-[12px] text-ink-muted">{k}</dt>
            <dd className="mono-data mt-0.5 text-[15px] text-ink">{formatBytes(v as number | null)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">The service compares the lists while they stay encrypted.</p>
    </Block>
  )
}

function Answers({ run, managers }: { run: Run; managers: Manager[] }) {
  const allMatch = run.pairs.length > 0 && run.pairs.every((p) => p.match)
  const worst = run.pairs.reduce((m, p) => Math.max(m, p.abs_error), 0)
  const slots = run.pairs.flatMap((p) => p.largest_slot === undefined ? [] : [Math.abs(p.largest_slot)])
  const largest = slots.length ? Math.max(...slots) : null
  return (
    <Block label="Check results against public reports">
      {run.pairs.length === 0 ? (
        <p className="text-[12.5px] leading-snug text-ink-muted">
          {run.state === 'failed'
            ? 'The check stopped before the counts were ready.'
            : run.state === 'running'
              ? 'The counts aren’t ready yet.'
              : 'Run the check to compare its counts with counts from public reports.'}
        </p>
      ) : (
        <>
          <Table className="table-fixed text-[12.5px]">
            <TableHeader>
              <TableRow>
                <TableHead className="h-8 px-1 text-[12px] font-medium whitespace-normal text-ink-muted">Hedge funds</TableHead>
                <TableHead className="h-8 w-[27%] px-1 text-right text-[12px] font-medium whitespace-normal wrap-anywhere text-ink-muted">Check</TableHead>
                <TableHead className="h-8 w-[21%] px-1 text-right text-[12px] font-medium whitespace-normal wrap-anywhere text-ink-muted">Reports</TableHead>
                <TableHead className="h-8 w-[23%] px-1 text-right text-[12px] font-medium whitespace-normal wrap-anywhere text-ink-muted">Difference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {run.pairs.map((p) => (
                <TableRow key={`${p.a}-${p.b}`}>
                  <TableCell className="px-1 py-2 leading-tight whitespace-normal wrap-anywhere">
                    <div className="font-medium">{managerName(managers, p.a)}</div>
                    <div className="text-ink-muted">and {managerName(managers, p.b)}</div>
                  </TableCell>
                  <TableCell className="mono-data px-1 text-right whitespace-normal wrap-anywhere">{p.decrypted.toFixed(4)}</TableCell>
                  <TableCell className="mono-data px-1 text-right whitespace-normal wrap-anywhere">
                    <span className="inline-flex max-w-full flex-wrap items-center justify-end gap-x-1">
                      {p.match ? (
                        <Check className="size-3 text-ink" strokeWidth={2.5} aria-label="Matches" />
                      ) : (
                        <X className="size-3 text-coral" strokeWidth={2.5} aria-label="Does not match" />
                      )}
                      {p.twin}
                    </span>
                  </TableCell>
                  <TableCell className="mono-data px-1 text-right whitespace-normal wrap-anywhere text-ink-muted">{formatError(p.abs_error)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div
            className={cn(
              'mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium',
              allMatch ? 'bg-success-soft text-success' : 'bg-coral text-paper-raised',
            )}
          >
            {allMatch ? <Check className="size-3.5 shrink-0" strokeWidth={2.5} /> : <X className="size-3.5 shrink-0" strokeWidth={2.5} />}
            {allMatch
              ? `All counts match when rounded. Largest difference before rounding was ${formatError(worst)}.`
              : 'At least one count differs from the public reports.'}
          </div>
          {largest !== null && (
            <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">
              The largest number in one slot was {Math.round(largest).toLocaleString('en-US')}.
              Each slot contains noise. The noise cancels out when the pension adds all the slots to get the count.
            </p>
          )}
        </>
      )}
    </Block>
  )
}

export function ProofPanel({ run, managers, counts = true }: ProofPanelProps) {
  return (
    <div className="flex flex-col">
      {run.state === 'failed' && (
        <div role="alert" className="mb-4 rounded-lg bg-coral px-3 py-2.5 text-[12.5px] leading-snug text-paper-raised">
          <div className="font-semibold">The check couldn’t finish</div>
          <p className="mt-1">{runFailureMessage(run)}</p>
          {run.error && (
            <details className="mt-2">
              <summary className="cursor-pointer">Technical error</summary>
              <p className="mt-1 wrap-anywhere">{run.error}</p>
            </details>
          )}
        </div>
      )}
      <ModeAndJob run={run} />
      {counts && <Answers run={run} managers={managers} />}
      <Timing run={run} />
      <Traffic run={run} />
    </div>
  )
}
