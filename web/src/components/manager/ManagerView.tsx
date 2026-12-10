// What one manager sees when "View as" is set to it (PLAN.md, "Manager UI and story", task 1).
// Its own ten positions, marked private. Its encrypted file. Sent for comparison, and what the
// pension learns. A manager never sees another manager's list, and never sees a count.
import { ArrowRight, EyeOff, Lock, Send } from 'lucide-react'
import { useState } from 'react'

import { Reveal, Scramble } from '@/components/fx/fx'

import { SlotField } from '@/components/pension/SlotField'
import type { SlotFieldState } from '@/components/pension/SlotField'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Position, Run } from '@/lib/run'
import { formatBytes, MANAGER_ROLE_LABEL } from '@/lib/run'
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
    <span className="mono-data shrink-0 text-ink">Total value {formatUsd(values.reduce((s, v) => s + v, 0))}</span>
  )
}

function PrivateList({
  manager, encrypting, burst, onHover,
}: { manager: Manager; encrypting: boolean; burst: number; onHover: (slot: number | null) => void }) {
  const positions: Position[] = [...manager.positions].sort((x, y) => (x.rank ?? 99) - (y.rank ?? 99))
  return (
    <section aria-label="Your 10 largest holdings" className="min-w-0 rounded-xl border bg-paper-raised">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-5 sm:px-6">
        <div>
          <h3 className="display text-[26px]">Your 10 largest holdings</h3>
          <p className="mt-1 text-[13px] text-ink-muted">This list stays out of the pension’s results.</p>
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
              <TableHead className="label-mono w-10 text-ink-muted">Rank</TableHead>
              <TableHead className="label-mono text-ink-muted">Stock</TableHead>
              <TableHead className="label-mono text-right text-ink-muted">Value</TableHead>
              <TableHead className="label-mono text-right text-ink-muted">Stock ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {positions.map((p, i) => (
              <TableRow
                key={`${p.slot ?? i}`}
                onPointerEnter={() => onHover(p.slot ?? null)}
                onPointerLeave={() => onHover(null)}
                className="cursor-default transition-colors hover:bg-violet-soft/60"
              >
                <TableCell className="mono-data text-ink-muted">{p.rank ?? i + 1}</TableCell>
                <TableCell className="whitespace-normal wrap-anywhere">
                  <div className="text-[14px] font-medium">
                    <Scramble text={positionLabel(p)} active={encrypting} burst={burst} />
                  </div>
                  <div className="text-[12px] text-ink-muted">
                    <Scramble text={positionSecurity(p)} active={encrypting} burst={burst} />
                  </div>
                </TableCell>
                <TableCell className="mono-data text-right">{formatUsd(positionValue(p))}</TableCell>
                <TableCell className="mono-data text-right text-ink-muted">{p.slot ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t px-4 py-3.5 sm:px-6 text-[12.5px] text-ink-muted">
        <span>All hedge funds use the same stock IDs.</span>
        <PositionsTotal positions={positions} />
      </div>
    </section>
  )
}

function EncryptedFile({ manager, run, hoveredSlot }: { manager: Manager; run: Run; hoveredSlot: number | null }) {
  const file = run.managers.find((m) => m.id === manager.id)
  const encrypt = run.steps.find((s) => s.id === 'encrypt')
  const send = run.steps.find((s) => s.id === 'send')
  const state: SlotFieldState =
    file?.fingerprint || encrypt?.state === 'done' ? 'sealed' : encrypt?.state === 'running' ? 'working' : 'idle'
  const sent = send?.state === 'done'

  const status =
    state === 'sealed'
      ? sent
        ? 'Your encrypted file was sent for comparison.'
        : 'Your file is encrypted and ready to send.'
      : state === 'working'
        ? 'Your file is being encrypted.'
        : 'To create this file, select Pension and choose Run check.'

  return (
    <section aria-label="Your encrypted file" className="dark flex min-w-0 flex-col rounded-xl bg-night p-5 text-on-night">
      <div className="flex items-center justify-between gap-2">
        <span className="label-mono text-on-night-muted">Your encrypted file</span>
        <Lock
          className={cn('size-3.5 transition-colors duration-500', state === 'sealed' ? 'text-sky' : 'text-on-night/25')}
          aria-hidden="true"
        />
      </div>
      <p className="mt-2.5 text-[14px] leading-snug text-on-night/85">{status}</p>

      <SlotField
        seed={file?.fingerprint ?? manager.id}
        state={state}
        highlightSlot={state === 'sealed' ? hoveredSlot : null}
        className="mt-4"
      />
      <p className="mt-2 text-[12px] text-on-night-muted">
        {state === 'sealed'
          ? hoveredSlot !== null
            ? `Stock ID ${hoveredSlot} sits at the glowing dot. Without the key it looks like any other.`
            : 'Point at one of your stocks to see where it sits in the file.'
          : '\u00a0'}
      </p>

      <dl className="mt-4 flex flex-col gap-2">
        {[
          ['Size', state === 'sealed' ? formatBytes(file?.ciphertext_bytes) : '—'],
          ['File ID', state === 'sealed' ? (file?.fingerprint ?? '—') : '—'],
          ['File slots', '32,768'],
          ['Encrypted with', 'Pension’s public key'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="label-mono whitespace-nowrap text-on-night-muted">{k}</dt>
            <dd className="mono-data min-w-0 text-right wrap-anywhere text-on-night/85">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-on-night/10 pt-3.5 text-[12.5px] leading-relaxed text-on-night-muted">
        Each stock has a place in the file. The hedge fund marks its top 10 stocks, then encrypts the file.
        Only the pension’s secret key could unlock it.
      </p>
    </section>
  )
}

function Flow({ manager, managers }: { manager: Manager; managers: Manager[] }) {
  // the pairs this manager is part of; the pension compares the candidate with each current manager,
  // and the current managers with each other
  const others = managers.filter((m) => m.id !== manager.id)
  return (
    <section aria-label="Sent for comparison" className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border bg-paper-raised p-5">
        <div className="label-mono flex items-center gap-2 text-ink-muted">
          <Send className="size-3" aria-hidden="true" />
          Sent for comparison
        </div>
        <p className="display mt-3 text-[24px] leading-tight">
          One encrypted file
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          Umbra compares your list with each other fund’s list while the files stay encrypted.
        </p>
      </div>
      <div className="rounded-xl border bg-paper-raised p-5">
        <div className="label-mono flex items-center gap-2 text-ink-muted">
          <EyeOff className="size-3" aria-hidden="true" />
          Returned to the pension
        </div>
        <p className="display mt-3 text-[24px] leading-tight">
          One count per comparison
        </p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {others.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-2 text-[13.5px]">
              <span className="font-medium">{manager.name}</span>
              <ArrowRight className="size-3 text-ink-muted" aria-hidden="true" />
              <span className="font-medium">{o.name}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">Each count shows how many stocks the hedge funds share. Stock names and values stay private.</p>
      </div>
    </section>
  )
}

export function ManagerView({ manager, run, managers }: ManagerViewProps) {
  const candidate = manager.role === 'candidate'
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null)
  const encryptState = run.steps.find((s) => s.id === 'encrypt')?.state
  const encrypting = encryptState === 'running'
  // Scramble the names each time the encrypt step starts or finishes, even if it was too quick to see.
  const [lastEncrypt, setLastEncrypt] = useState(encryptState)
  const [burst, setBurst] = useState(0)
  if (encryptState !== lastEncrypt) {
    setLastEncrypt(encryptState)
    if (encryptState === 'running' || encryptState === 'done') setBurst((b) => b + 1)
  }
  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-4 py-5 sm:px-8 sm:py-8">
      <Reveal as="div">
      <header>
        <p className="label-mono text-ink-muted">
          {MANAGER_ROLE_LABEL[manager.role]}
        </p>
        <h2 className="display mt-3 max-w-[900px] text-[32px] text-balance sm:text-[42px]">
          {manager.name}’s top 10 stocks
        </h2>
        <p className="mt-3.5 max-w-[70ch] text-[14.5px] leading-relaxed text-ink-muted">
          {candidate
            ? 'The pension is considering investing with you. It can check how many stocks you share with its other hedge funds without seeing your list.'
            : 'The pension already invests with you. It can check how many of your top stocks another hedge fund also holds without seeing your list.'}
        </p>
      </header>
      </Reveal>

      <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Reveal delay={80} className="min-w-0">
          <PrivateList manager={manager} encrypting={encrypting} burst={burst} onHover={setHoveredSlot} />
        </Reveal>
        <Reveal delay={180} className="min-w-0 md:sticky md:top-6">
          <EncryptedFile manager={manager} run={run} hoveredSlot={hoveredSlot} />
        </Reveal>
      </div>

      <Reveal delay={120}>
        <Flow manager={manager} managers={managers} />
      </Reveal>
    </div>
  )
}
