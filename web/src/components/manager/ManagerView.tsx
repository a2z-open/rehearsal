// What one manager sees when "View as" is set to it (PLAN.md, "Manager UI and story", task 1).
// Its own ten positions, marked private. Its encrypted file. What leaves this machine, and what the
// pension learns. A manager never sees another manager's list, and never sees a count.
import { ArrowRight, EyeOff, Lock, Send } from 'lucide-react'

import { SlotField } from '@/components/pension/SlotField'
import type { SlotFieldState } from '@/components/pension/SlotField'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Position, Run } from '@/lib/run'
import { formatBytes } from '@/lib/run'
import { cn } from '@/lib/utils'

import { formatUsd, positionLabel, positionSecurity, positionValue } from './positions'

export interface ManagerViewProps {
  /** The manager being viewed. `manager.positions` holds its own ten positions. */
  manager: Manager
  /** The current run. `run.managers` has this manager's ciphertext size and fingerprint once encrypted. */
  run: Run
  managers: Manager[]
}

function PositionsTotal({ positions }: { positions: Position[] }) {
  const values = positions.map(positionValue).filter((v): v is number => v !== null)
  if (values.length === 0) return null
  return (
    <span className="mono-data shrink-0 text-ink">Top ten · {formatUsd(values.reduce((s, v) => s + v, 0))}</span>
  )
}

function PrivateList({ manager }: { manager: Manager }) {
  const positions: Position[] = [...manager.positions].sort((x, y) => (x.rank ?? 99) - (y.rank ?? 99))
  return (
    <section aria-label="Your ten largest positions" className="rounded-2xl border bg-paper-raised">
      <div className="flex items-start justify-between gap-4 px-6 pt-5">
        <div>
          <h3 className="display text-[26px]">Your ten largest positions</h3>
          <p className="mt-1 text-[13px] text-ink-muted">Only this manager can see this list.</p>
        </div>
        <Badge className="gap-1.5 bg-night text-on-night">
          <Lock className="size-3" aria-hidden="true" />
          Private
        </Badge>
      </div>

      <div className="px-3 pt-3 pb-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="label-mono w-10 text-ink-muted">#</TableHead>
              <TableHead className="label-mono text-ink-muted">Position</TableHead>
              <TableHead className="label-mono text-right text-ink-muted">Value</TableHead>
              <TableHead className="label-mono text-right text-ink-muted">Slot</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {positions.map((p, i) => (
              <TableRow key={`${p.slot ?? i}`}>
                <TableCell className="mono-data text-ink-muted">{p.rank ?? i + 1}</TableCell>
                <TableCell>
                  <div className="text-[14px] font-medium">{positionLabel(p)}</div>
                  <div className="text-[12px] text-ink-muted">{positionSecurity(p)}</div>
                </TableCell>
                <TableCell className="mono-data text-right">{formatUsd(positionValue(p))}</TableCell>
                <TableCell className="mono-data text-right text-ink-muted">{p.slot ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t px-6 py-3.5 text-[12.5px] text-ink-muted">
        <span>Slot is the position's number in the SEC's public list. Every manager uses the same numbering.</span>
        <PositionsTotal positions={positions} />
      </div>
    </section>
  )
}

function EncryptedFile({ manager, run }: { manager: Manager; run: Run }) {
  const file = run.managers.find((m) => m.id === manager.id)
  const encrypt = run.steps.find((s) => s.id === 'encrypt')
  const send = run.steps.find((s) => s.id === 'send')
  const state: SlotFieldState =
    file?.fingerprint || encrypt?.state === 'done' ? 'sealed' : encrypt?.state === 'running' ? 'working' : 'idle'
  const sent = send?.state === 'done'

  const status =
    state === 'sealed'
      ? sent
        ? 'Encrypted on this machine and sent to the evaluator.'
        : 'Encrypted on this machine. Waiting to send.'
      : state === 'working'
        ? 'Encrypting on this machine.'
        : 'Not made yet. Press Run encrypted check in the pension view.'

  return (
    <section aria-label="Your encrypted file" className="dark sticky top-6 flex flex-col rounded-2xl bg-night p-5 text-on-night">
      <div className="flex items-center justify-between gap-2">
        <span className="label-mono text-on-night-muted">Your encrypted file</span>
        <Lock
          className={cn('size-3.5 transition-colors duration-500', state === 'sealed' ? 'text-lime' : 'text-on-night/25')}
          aria-hidden="true"
        />
      </div>
      <p className="mt-2.5 text-[14px] leading-snug text-on-night/85">{status}</p>

      <SlotField seed={file?.fingerprint ?? manager.id} state={state} className="mt-4" />

      <dl className="mt-4 flex flex-col gap-2">
        {[
          ['Size', state === 'sealed' ? formatBytes(file?.ciphertext_bytes) : '—'],
          ['Fingerprint', state === 'sealed' ? (file?.fingerprint ?? '—') : '—'],
          ['Slots', '32,768'],
          ['Locked with', 'Pension key'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="label-mono whitespace-nowrap text-on-night-muted">{k}</dt>
            <dd className="mono-data truncate text-on-night/85">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-on-night/10 pt-3.5 text-[12.5px] leading-relaxed text-on-night-muted">
        A 1 in the slots of your ten positions, a 0 in every other slot, encrypted with the pension's public key. Without
        the secret key every slot looks like noise.
      </p>
    </section>
  )
}

function Flow({ manager, managers }: { manager: Manager; managers: Manager[] }) {
  // the pairs this manager is part of; the pension compares the candidate with each current manager,
  // and the current managers with each other
  const others = managers.filter((m) => m.id !== manager.id)
  return (
    <section aria-label="What leaves this machine" className="grid grid-cols-2 gap-4">
      <div className="rounded-2xl border bg-paper-raised p-5">
        <div className="label-mono flex items-center gap-2 text-ink-muted">
          <Send className="size-3" aria-hidden="true" />
          What leaves this machine
        </div>
        <p className="display mt-3 text-[24px] leading-tight">
          One encrypted file, <em>sent to the evaluator.</em>
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          Never to the pension, because the pension's key could open it. The evaluator cannot open it.
        </p>
      </div>
      <div className="rounded-2xl border bg-paper-raised p-5">
        <div className="label-mono flex items-center gap-2 text-ink-muted">
          <EyeOff className="size-3" aria-hidden="true" />
          What the pension learns
        </div>
        <p className="display mt-3 text-[24px] leading-tight">
          One number <em>per pair you approved.</em>
        </p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {others.map((o) => (
            <li key={o.id} className="flex items-center gap-2 text-[13.5px]">
              <span className="font-medium">{manager.name}</span>
              <ArrowRight className="size-3 text-ink-muted" aria-hidden="true" />
              <span className="font-medium">{o.name}</span>
              <span className="label-mono ml-auto text-ink-muted">Approved</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">No stock names. No sizes. You do not see the count.</p>
      </div>
    </section>
  )
}

export function ManagerView({ manager, run, managers }: ManagerViewProps) {
  const candidate = manager.role === 'candidate'
  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-8 py-8">
      <header>
        <p className="label-mono text-ink-muted">
          Manager view · {manager.name} · {candidate ? 'Candidate, seeking the allocation' : 'Current manager'}
        </p>
        <h2 className="display mt-3 max-w-[900px] text-[42px] text-balance">
          Your book stays here. <em>Only an encrypted file leaves.</em>
        </h2>
        <p className="mt-3.5 max-w-[70ch] text-[14.5px] leading-relaxed text-ink-muted">
          {candidate
            ? 'You stay on the shortlist without handing over your book. A low count is a sales point you can now prove.'
            : 'Your client asked. Saying yes costs one number per pair, and no positions.'}
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] items-start gap-4">
        <PrivateList manager={manager} />
        <EncryptedFile manager={manager} run={run} />
      </div>

      <Flow manager={manager} managers={managers} />
    </div>
  )
}
