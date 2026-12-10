// One result: how many of ten positions two managers share. A count and two names. Never a stock.
import { Badge } from '@/components/ui/badge'
import { CURRENT_MANAGERS_LABEL, MANAGER_ROLE_LABEL } from '@/lib/run'
import type { RunPair, RunState } from '@/lib/run'
import { cn } from '@/lib/utils'

export function PairCard({
  nameA, nameB, pair, reviewAt, includesCandidate, runState,
}: {
  nameA: string
  nameB: string
  pair: RunPair | undefined
  reviewAt: number
  includesCandidate: boolean
  runState: RunState
}) {
  const count = pair ? pair.count : null
  const review = count !== null && count >= reviewAt

  return (
    <article
      className={cn(
        'flex min-w-0 flex-col rounded-xl border bg-paper-raised p-4',
        review && 'border-coral/70',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-muted">{includesCandidate ? MANAGER_ROLE_LABEL.candidate : CURRENT_MANAGERS_LABEL}</span>
        {/* the rule only judges pairs that include the candidate */}
        {count !== null && includesCandidate &&
          (review ? (
            <Badge className="bg-coral text-paper-raised">Review</Badge>
          ) : (
            <Badge variant="outline" className="text-ink-muted">Fine</Badge>
          ))}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        {count !== null ? (
          <span className={cn('display text-[44px] tabular-nums', review && 'text-coral')}>
            {count}
          </span>
        ) : (
          <span
            className={cn('h-[52px] w-[38px] rounded-md', runState === 'running' ? 'bg-ink/15 dot-grid' : 'bg-ink/[0.08]')}
            aria-label="Count not ready"
          />
        )}
        <span className="text-lg text-ink-muted">of 10</span>
      </div>

      {/* ten places, filled from the left: this shows how many, and deliberately not which */}
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-[2px]',
              count !== null && i < count ? (review ? 'bg-coral' : 'bg-violet') : 'bg-paper-sunk',
            )}
          />
        ))}
      </div>

      <div className="mt-3 text-[14px] leading-snug font-medium">
        {nameA} <span className="font-normal text-ink-muted">and</span> {nameB}
      </div>
      <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">
        {count !== null
          ? null
          : runState === 'running'
            ? 'The count is on its way.'
            : runState === 'failed'
              ? 'The check ended before this count was ready.'
              : 'Run the check to see the count.'}
      </p>
    </article>
  )
}
