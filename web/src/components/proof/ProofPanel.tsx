// The evidence panel (PLAN.md, "Manager UI and story", task 2). It sits in the right-hand inspector,
// about 340 px wide, and scrolls on its own. Below the xl width it follows the main view at full width.
//
// Mode and job ID, total wall time, where the time went across the five steps, bytes up and down, and
// for each pair the decrypted value beside the plaintext answer. Never a stock name.
import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Run, RunMode, StepId } from '@/lib/run'
import { formatBytes, formatSeconds, managerName, MODE_LABEL } from '@/lib/run'
import { cn } from '@/lib/utils'

export interface ProofPanelProps {
  run: Run
  managers: Manager[]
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
  fog: 'bg-lime text-ink',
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
  // Before the first run there is no mode yet: the engine reports none, and the badge must not guess one.
  if (run.state === 'idle') {
    return (
      <Block label="Where it ran">
        <p className="text-[12.5px] leading-snug text-ink-muted">No run yet. Press Run encrypted check.</p>
      </Block>
    )
  }
  return (
    <Block label="Where it ran">
      <div className="flex items-center gap-2">
        <span className={cn('label-mono flex h-[20px] items-center rounded-[4px] px-1.5', MODE_BADGE[run.mode])}>
          {MODE_LABEL[run.mode] ?? run.mode}
        </span>
        {run.mock && (
          <span className="label-mono flex h-[20px] items-center rounded-[4px] border border-dashed border-ink/35 px-1.5 text-ink-muted">
            Mock playback
          </span>
        )}
      </div>
      <div className="mt-3">
        <div className="text-[12px] text-ink-muted">Fog job ID</div>
        <div className="mono-data mt-0.5 text-[12.5px] break-all text-ink">
          {run.job_id ?? (run.mode === 'sim' ? 'none · simulator runs have no job' : '—')}
        </div>
      </div>
      {run.mode === 'replay' && (
        <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">A saved Fog run played back with its real timings.</p>
      )}
    </Block>
  )
}

function Timing({ run }: { run: Run }) {
  const done = run.steps.filter((s) => s.state === 'done' && s.seconds !== null)
  const sum = done.reduce((t, s) => t + (s.seconds ?? 0), 0)
  return (
    <Block label="Wall time">
      <div className="flex items-baseline gap-2">
        <span className="display text-[44px] leading-none tabular-nums">
          {run.total_seconds !== null ? run.total_seconds.toFixed(1) : '—'}
        </span>
        <span className="display text-[20px] text-ink-muted italic">seconds</span>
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
              <span className={cn('min-w-0 flex-1 truncate', s.state === 'waiting' && 'text-ink-muted')} title={s.label}>
                {s.label}
              </span>
              <span className="mono-data shrink-0 text-ink-muted">
                {s.state === 'done' ? formatSeconds(s.seconds) : s.state === 'running' ? 'running' : s.state === 'failed' ? 'failed' : '—'}
              </span>
            </div>
            {/* Where a Fog step's seconds went: transfer and compute, as the Engine measured them. */}
            {s.state === 'done' && s.parts && (
              <ul className="mt-1 ml-[3px] grid grid-cols-2 gap-x-4 gap-y-0.5 border-l border-ink/15 pl-[13px] text-[11.5px] text-ink-muted">
                {s.parts.map((p) => (
                  <li key={p.label} className="flex items-center gap-2" title={p.label}>
                    <span className="min-w-0 flex-1 truncate">{p.short}</span>
                    <span className="mono-data shrink-0">{formatSeconds(p.seconds)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Block>
  )
}

function Traffic({ run }: { run: Run }) {
  return (
    <Block label="Sent to and from the evaluator">
      <dl className="grid grid-cols-2 gap-3">
        {[
          ['Up', run.up_bytes],
          ['Down', run.down_bytes],
        ].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-[12px] text-ink-muted">{k}</dt>
            <dd className="mono-data mt-0.5 text-[15px] text-ink">{formatBytes(v as number | null)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">Encrypted files only. The evaluator never holds the secret key.</p>
    </Block>
  )
}

function Answers({ run, managers }: { run: Run; managers: Manager[] }) {
  const allMatch = run.pairs.length > 0 && run.pairs.every((p) => p.match)
  const worst = run.pairs.reduce((m, p) => Math.max(m, p.abs_error), 0)
  const slots = run.pairs.map((p) => p.largest_slot).filter((v): v is number => v !== undefined)
  const largest = slots.length > 0 ? Math.max(...slots.map(Math.abs)) : null
  return (
    <Block label="Decrypted vs plaintext twin">
      {run.pairs.length === 0 ? (
        <p className="text-[12.5px] leading-snug text-ink-muted">
          {run.state === 'failed'
            ? 'No results. The run stopped before decryption.'
            : run.state === 'running'
              ? 'Waiting for the pension to decrypt.'
              : 'Run the check. Each decrypted count is set beside the plaintext answer computed from the public filings.'}
        </p>
      ) : (
        <>
          <Table className="text-[12.5px]">
            <TableHeader>
              <TableRow>
                <TableHead className="h-8 px-1 text-[12px] font-medium text-ink-muted">Pair</TableHead>
                <TableHead className="h-8 px-1 text-right text-[12px] font-medium text-ink-muted">Decrypted</TableHead>
                <TableHead className="h-8 px-1 text-right text-[12px] font-medium text-ink-muted">Plain</TableHead>
                <TableHead className="h-8 px-1 text-right text-[12px] font-medium text-ink-muted">Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {run.pairs.map((p) => (
                <TableRow key={`${p.a}-${p.b}`}>
                  <TableCell className="px-1 py-2 leading-tight whitespace-normal">
                    <div className="font-medium">{managerName(managers, p.a)}</div>
                    <div className="text-ink-muted">and {managerName(managers, p.b)}</div>
                  </TableCell>
                  <TableCell className="mono-data px-1 text-right">{p.decrypted.toFixed(4)}</TableCell>
                  <TableCell className="mono-data px-1 text-right">
                    <span className="inline-flex items-center gap-1">
                      {p.match ? (
                        <Check className="size-3 text-ink" strokeWidth={2.5} aria-label="Matches" />
                      ) : (
                        <X className="size-3 text-coral" strokeWidth={2.5} aria-label="Does not match" />
                      )}
                      {p.twin}
                    </span>
                  </TableCell>
                  <TableCell className="mono-data px-1 text-right text-ink-muted">{formatError(p.abs_error)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div
            className={cn(
              'mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium',
              allMatch ? 'bg-lime text-ink' : 'bg-coral text-paper-raised',
            )}
          >
            {allMatch ? <Check className="size-3.5" strokeWidth={2.5} /> : <X className="size-3.5" strokeWidth={2.5} />}
            {allMatch
              ? `All ${run.pairs.length} match the plaintext answer. Largest error ${formatError(worst)}.`
              : 'A pair does not match the plaintext answer.'}
          </div>
          {largest !== null && (
            <p className="mt-2.5 text-[12.5px] leading-snug text-ink-muted">
              The largest single slot the pension saw was{' '}
              <span className="mono-data text-ink">{Math.round(largest).toLocaleString('en-US')}</span>. One slot on its
              own is noise. Only the sum of all slots is the count.
            </p>
          )}
        </>
      )}
    </Block>
  )
}

export function ProofPanel({ run, managers }: ProofPanelProps) {
  return (
    <div className="flex flex-col">
      {run.state === 'failed' && (
        <div role="alert" className="mb-4 rounded-lg bg-coral px-3 py-2.5 text-[12.5px] leading-snug text-paper-raised">
          <div className="font-semibold">The run failed.</div>
          {run.error && <div className="mt-0.5">{run.error}</div>}
        </div>
      )}
      <ModeAndJob run={run} />
      <Answers run={run} managers={managers} />
      <Timing run={run} />
      <Traffic run={run} />
    </div>
  )
}
