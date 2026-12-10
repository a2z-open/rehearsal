// One result: how many of ten positions two managers share. A count and two names. Never a stock.
import { Depth, Tilt } from '@/components/fx/fx'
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
  const review = includesCandidate && count !== null && count >= reviewAt

  return (
    <Tilt
      className={cn(
        'flex h-full min-w-0 flex-col rounded-xl border bg-paper-raised p-4',
        review && 'border-coral/70',
      )}
    >
      <article className="contents">
        <Depth z={10}>
          <p className="text-xs text-ink-muted">{includesCandidate ? MANAGER_ROLE_LABEL.candidate : CURRENT_MANAGERS_LABEL}</p>
          <h4 className="mt-1 text-base font-semibold">{nameA} and {nameB}</h4>
        </Depth>

        {count !== null && (
          <Depth z={40} className="mt-3 flex flex-wrap items-baseline gap-x-2">
            <span className={cn('display text-[44px] tabular-nums', review && 'text-coral')}>
              {count}
            </span>
            <span className="text-sm text-ink-muted">of 10 stocks {count === 1 ? 'overlaps' : 'overlap'}</span>
          </Depth>
        )}

        {/* ten places, filled from the left: this shows how many, and deliberately not which */}
        <Depth z={22} className="mt-3 flex gap-1.5">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-paper-sunk">
                {/* each filled place grows in after the one before it */}
                <span
                  className={cn(
                    'bar-fill block h-full origin-left transition-transform duration-300 ease-out motion-reduce:transition-none',
                    review ? 'bg-coral' : 'bg-violet',
                    count !== null && i < count ? 'scale-x-100' : 'scale-x-0',
                  )}
                  style={{ transitionDelay: count !== null && i < count ? `${150 + i * 70}ms` : '0ms' }}
                />
              </span>
            ))}
          </div>
        </Depth>

        {count !== null && includesCandidate && (
          <Depth z={16} className="mt-3">
            {review ? (
              <Badge className="bg-coral text-paper-raised">Review</Badge>
            ) : (
              <Badge variant="outline" className="text-ink-muted">No review needed</Badge>
            )}
          </Depth>
        )}
        {count !== null && !includesCandidate && (
          <p className="mt-3 text-sm text-ink-muted">This shows the overlap we already have.</p>
        )}
        {count === null && (
          <p className="mt-2 text-sm text-ink-muted">
            {runState === 'failed' ? 'The check stopped before this count was ready.' : 'Waiting for the count.'}
          </p>
        )}
      </article>
    </Tilt>
  )
}
