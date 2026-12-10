// The application frame: left rail ("View as"), top bar, status bar, and the placeholder block that the
// other UI role replaces. Part of the scaffold, owned by the Pension UI role.
import type { ReactNode } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Manager, Run, RunSource } from '@/lib/run'
import { formatBytes, formatSeconds, MODE_LABEL } from '@/lib/run'
import { cn } from '@/lib/utils'

export type ViewAs = 'pension' | string
export type Screen = 'check' | 'story'

/** Two overlapping sets. The overlap is the only lit part: the count, and nothing else. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 22" className={cn('h-[22px] w-[34px]', className)} aria-hidden="true">
      <defs>
        <clipPath id="mark-left">
          <circle cx="12" cy="11" r="10" />
        </clipPath>
      </defs>
      <circle cx="22" cy="11" r="10" fill="var(--lime)" clipPath="url(#mark-left)" />
      <circle cx="12" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="22" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function RailItem({
  active, onSelect, title, note, tag,
}: { active: boolean; onSelect: () => void; title: string; note: string; tag?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        'group relative flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
        active ? 'bg-on-night/[0.07]' : 'hover:bg-on-night/[0.04]',
      )}
    >
      <span
        className={cn(
          'mt-[5px] size-2 shrink-0 rounded-full border transition-colors',
          active ? 'border-lime bg-lime' : 'border-on-night-muted/60 group-hover:border-on-night',
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn('truncate text-[14px] font-medium', active ? 'text-on-night' : 'text-on-night/80')}>{title}</span>
          {tag && <span className="label-mono shrink-0 text-[9px] text-on-night-muted">{tag}</span>}
        </span>
        <span className="mt-0.5 block text-[12px] leading-snug text-on-night-muted">{note}</span>
      </span>
    </button>
  )
}

export function Rail({
  managers, viewAs, onViewAs,
}: { managers: Manager[]; viewAs: ViewAs; onViewAs: (v: ViewAs) => void }) {
  return (
    <aside className="dark flex min-h-0 flex-col bg-night text-on-night">
      <div className="flex items-center gap-3 px-5 pt-5 pb-6">
        <Mark className="text-on-night" />
        <div>
          <div className="display text-[21px] leading-none">Overlap Check</div>
          <div className="label-mono mt-1.5 text-[9px] text-on-night-muted">Count, not positions</div>
        </div>
      </div>

      <div className="px-2">
        <div className="label-mono px-3 pb-2 text-on-night-muted">View as</div>
        <div role="radiogroup" aria-label="View as" className="flex flex-col gap-0.5">
          <RailItem
            active={viewAs === 'pension'}
            onSelect={() => onViewAs('pension')}
            title="Pension"
            note="Investment committee. Holds the only key."
          />
          {managers.map((m) => (
            <RailItem
              key={m.id}
              active={viewAs === m.id}
              onSelect={() => onViewAs(m.id)}
              title={m.name}
              tag={m.role === 'candidate' ? 'Candidate' : 'Current'}
              note={m.role === 'candidate' ? 'Seeking the allocation.' : 'A manager we already pay.'}
            />
          ))}
        </div>
      </div>

      <div className="mt-auto border-t border-on-night/10 px-5 py-4">
        <div className="label-mono pb-2.5 text-on-night-muted">Who holds what</div>
        <dl className="flex flex-col gap-2 text-[12px] leading-snug">
          {[
            ['Secret key', 'Pension only'],
            ['Positions', 'Each manager, on its own machine'],
            ['Evaluator', 'Encrypted files only'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="shrink-0 text-on-night-muted">{k}</dt>
              <dd className="text-right text-on-night/90">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  )
}

export function TopBar({
  title, subtitle, screen, onScreen, source, online,
}: { title: string; subtitle: string; screen: Screen; onScreen: (s: Screen) => void; source: RunSource; online: boolean }) {
  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between gap-4 border-b bg-paper px-6">
      <div className="flex min-w-0 items-baseline gap-2.5">
        <h1 className="truncate text-[14px] font-semibold tracking-tight">{title}</h1>
        <span className="truncate text-[12.5px] text-ink-muted">{subtitle}</span>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <span className="label-mono flex items-center gap-1.5 text-ink-muted" title="Where the run on screen comes from">
          <span className={cn('size-1.5 rounded-full', source === 'api' && online ? 'bg-ink' : 'border border-ink-muted')} />
          {source === 'mock' ? 'Engine offline · mock file' : online ? 'Engine connected' : 'Engine not answering · last state shown'}
        </span>
        <ToggleGroup
          aria-label="Screen"
          size="sm"
          spacing={0}
          variant="outline"
          value={[screen]}
          onValueChange={(v) => {
            const next = v[0] as Screen | undefined
            if (next) onScreen(next)
          }}
        >
          <ToggleGroupItem value="check" className="px-3">Check</ToggleGroupItem>
          <ToggleGroupItem value="story" className="px-3">Story</ToggleGroupItem>
        </ToggleGroup>
      </div>
    </header>
  )
}

function StatusItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className="text-on-night-muted">{label}</span>
      <span className="text-on-night">{children}</span>
    </span>
  )
}

/** The bottom line of the window. It always says, in words, what kind of run is on screen. */
export function StatusBar({ run }: { run: Run }) {
  const kind = run.mock ? 'Mock playback · not a real run' : MODE_LABEL[run.mode] ?? run.mode
  return (
    <footer className="dark mono-data col-span-full flex h-[30px] items-center gap-5 overflow-hidden bg-night px-4 text-[11px] text-on-night">
      <span
        className={cn(
          'label-mono flex h-[18px] items-center rounded-[4px] px-1.5 text-[9.5px]',
          run.mock ? 'border border-on-night/35 text-on-night' : run.mode === 'fog' ? 'bg-lime text-ink' : 'bg-on-night/15 text-on-night',
        )}
      >
        {kind}
      </span>
      <StatusItem label="state">{run.state}</StatusItem>
      <StatusItem label="job">{run.job_id ?? '—'}</StatusItem>
      <StatusItem label="wall">{formatSeconds(run.total_seconds)}</StatusItem>
      <StatusItem label="up">{formatBytes(run.up_bytes)}</StatusItem>
      <StatusItem label="down">{formatBytes(run.down_bytes)}</StatusItem>
      <span className="ml-auto flex items-center gap-5">
        <StatusItem label="review at">{run.review_at} of 10</StatusItem>
        <StatusItem label="snapshot">Sep 30, 2026</StatusItem>
      </span>
    </footer>
  )
}

/** Shown where another role's component will go. Replace the component file, not this one. */
export function Placeholder({ title, owner, children }: { title: string; owner: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-ink/25 p-5">
      <div className="label-mono text-ink-muted">Placeholder · {owner}</div>
      <div className="display mt-2 text-[22px]">{title}</div>
      {children && <div className="mt-2 text-[13px] leading-relaxed text-ink-muted">{children}</div>}
    </div>
  )
}
