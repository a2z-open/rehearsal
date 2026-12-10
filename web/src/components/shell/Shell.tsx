// The application frame: left rail ("View as"), top bar, and the placeholder block that the
// other UI role replaces. Part of the scaffold, owned by the Pension UI role.
import type { ReactNode } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Manager, Run, RunSource } from '@/lib/run'
import { MODE_LABEL, PRODUCT_NAME } from '@/lib/run'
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
      <circle cx="22" cy="11" r="10" fill="var(--violet)" clipPath="url(#mark-left)" />
      <circle cx="12" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="22" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function RailItem({
  active, onSelect, title, tag,
}: { active: boolean; onSelect: () => void; title: string; tag?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        'group flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition-colors',
        active ? 'bg-violet-soft text-violet' : 'text-ink hover:bg-paper',
      )}
    >
      <span
        className={cn(
          'size-2 shrink-0 rounded-full border transition-colors',
          active ? 'border-violet bg-violet' : 'border-ink-muted/45 group-hover:border-violet',
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[14px] font-medium">{title}</span>
          {tag && <span className="label-mono shrink-0 text-ink-muted">{tag}</span>}
        </span>
      </span>
    </button>
  )
}

export function Rail({
  managers, viewAs, onViewAs,
}: { managers: Manager[]; viewAs: ViewAs; onViewAs: (v: ViewAs) => void }) {
  return (
    <aside className="min-w-0 border-b bg-paper-raised pb-3 lg:border-r lg:border-b-0">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3 lg:pb-6">
        <Mark className="shrink-0 text-violet" />
        <div>
          <div className="display text-[16px] leading-none font-semibold">{PRODUCT_NAME}</div>
        </div>
      </div>

      <div className="px-2">
        <div className="label-mono px-3 pb-2 text-ink-muted">View as</div>
        <div role="radiogroup" aria-label="View as" className="grid grid-cols-2 gap-0.5 sm:grid-cols-4 lg:grid-cols-1">
          <RailItem
            active={viewAs === 'pension'}
            onSelect={() => onViewAs('pension')}
            title="Pension"
          />
          {managers.map((m) => (
            <RailItem
              key={m.id}
              active={viewAs === m.id}
              onSelect={() => onViewAs(m.id)}
              title={m.name}
              tag={m.role === 'candidate' ? 'Candidate' : 'Current'}
            />
          ))}
        </div>
      </div>

    </aside>
  )
}

export function TopBar({
  title, subtitle, screen, onScreen, source, online, run,
}: { title: string; subtitle: string; screen: Screen; onScreen: (s: Screen) => void; source: RunSource; online: boolean; run: Run }) {
  // Always says, in words, what kind of run the numbers on screen come from.
  const kind = run.state === 'idle'
    ? 'No run yet'
    : run.mock || source === 'mock' ? 'Demo data' : MODE_LABEL[run.mode] ?? run.mode
  const live = source === 'api' && online
  return (
    <header className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-paper-raised px-4 py-2 sm:px-6">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <h1 className="text-[14px] font-medium">{title}</h1>
        <span className="text-[13px] text-ink-muted">{subtitle}</span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <span className="label-mono flex items-center gap-2 text-ink-muted" title="Source of these results">
          <span className={cn('size-1.5 shrink-0 rounded-full', live ? 'bg-ink' : 'border border-ink-muted')} />
          {kind}
          {source === 'api' && !online && ' · connection lost'}
        </span>
        <ToggleGroup
          aria-label="Page"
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
          <ToggleGroupItem value="story" className="px-3">Why it matters</ToggleGroupItem>
        </ToggleGroup>
      </div>
    </header>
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
