// The application frame: left rail ("View as"), top bar, and the placeholder block that the
// other UI role replaces. Part of the scaffold, owned by the Pension UI role.
import { Briefcase, Gauge, Globe, Landmark, Waves } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Manager, Run, RunSource } from '@/lib/run'
import { MANAGER_ROLE_LABEL, MODE_LABEL, PRODUCT_NAME } from '@/lib/run'
import { cn } from '@/lib/utils'

export type ViewAs = 'pension' | string
export type Screen = 'check' | 'story'

/**
 * The Umbra mark: a solid disc in front of a ring, with a clear gap between them.
 * The disc is the shadow, the ring is the light behind it. One color, no outline tricks.
 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-[22px]', className)} aria-hidden="true">
      <defs>
        <mask id="umbra-mark-gap" maskUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#fff" />
          <circle cx="8.1" cy="15.6" r="8.5" fill="#000" />
        </mask>
      </defs>
      <circle cx="13.6" cy="10.6" r="7.3" fill="none" stroke="currentColor" strokeWidth="2.5" mask="url(#umbra-mark-gap)" />
      <circle cx="8.1" cy="15.6" r="6.3" fill="currentColor" />
    </svg>
  )
}

/** One icon per fund, taken from its name. A fund this list does not know gets the plain fund icon. */
const FUND_ICON: Record<string, LucideIcon> = { altimeter: Gauge, tiger: Globe, coatue: Waves }

/** One short role line for the rail. The team's full wording is the tooltip. */
const RAIL_ROLE: Record<Manager['role'], string> = {
  candidate: 'Being considered',
  current: 'Already invested',
}

function RailItem({
  active, onSelect, title, tag, hint, badge,
}: { active: boolean; onSelect: () => void; title: string; tag: string; hint?: string; badge: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      title={hint}
      onClick={onSelect}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors',
        active ? 'bg-paper-sunk' : 'hover:bg-paper',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-md text-[12px] font-semibold transition-colors',
          active ? 'bg-violet text-white' : 'border bg-paper-raised text-ink-muted group-hover:text-ink',
        )}
      >
        {badge}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[13.5px] leading-tight font-medium text-ink">{title}</span>
        <span className="truncate text-[12px] leading-tight text-ink-muted">{tag}</span>
      </span>
    </button>
  )
}

export function Rail({
  managers, viewAs, onViewAs,
}: { managers: Manager[]; viewAs: ViewAs; onViewAs: (v: ViewAs) => void }) {
  return (
    <aside className="min-w-0 border-b bg-paper-raised pb-3 lg:border-r lg:border-b-0">
      {/* the same height as the top bar, so the two lines meet */}
      <div className="flex h-[52px] items-center gap-2 px-4 lg:border-b">
        <Mark className="shrink-0 text-ink" />
        <span className="text-[16px] leading-none font-semibold tracking-[-0.02em]">{PRODUCT_NAME}</span>
      </div>

      <div className="px-2 pt-1 lg:pt-4">
        <div className="px-2 pb-1.5 text-[12px] font-medium text-ink-muted">View as</div>
        <div role="radiogroup" aria-label="View as" className="grid grid-cols-2 gap-0.5 sm:grid-cols-4 lg:grid-cols-1">
          <RailItem
            active={viewAs === 'pension'}
            onSelect={() => onViewAs('pension')}
            title="Pension"
            tag="Investment committee"
            badge={<Landmark className="size-3.5" strokeWidth={2} />}
          />
          {managers.map((m) => {
            const Icon = FUND_ICON[m.id] ?? Briefcase
            return (
              <RailItem
                key={m.id}
                active={viewAs === m.id}
                onSelect={() => onViewAs(m.id)}
                title={m.name}
                tag={RAIL_ROLE[m.role]}
                hint={MANAGER_ROLE_LABEL[m.role]}
                badge={<Icon className="size-3.5" strokeWidth={2} />}
              />
            )
          })}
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
