// One result: how many of ten positions two managers share. A count and two names. Never a stock.
import { useEffect, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import type { RunPair, RunState } from '@/lib/run'
import { cn } from '@/lib/utils'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Rolls through digits for a moment, then lands on the decrypted count. Mount it with key={target}. */
function RevealNumber({ target }: { target: number }) {
  const [text, setText] = useState(() => (reducedMotion() ? String(target) : '0'))
  useEffect(() => {
    if (reducedMotion()) return
    let ticks = 0
    const id = window.setInterval(() => {
      ticks += 1
      if (ticks > 9) {
        setText(String(target))
        window.clearInterval(id)
      } else {
        setText(String(Math.floor(Math.random() * 10)))
      }
    }, 48)
    return () => window.clearInterval(id)
  }, [target])
  return <>{text}</>
}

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
        'relative flex flex-col rounded-2xl border bg-paper-raised p-5 transition-colors duration-500',
        review && 'border-coral/70',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="label-mono text-ink-muted">{includesCandidate ? 'Candidate pair' : 'Managers we pay'}</span>
        {count !== null &&
          (review ? (
            <Badge className="animate-rise bg-coral text-paper-raised">Review</Badge>
          ) : (
            <Badge variant="outline" className="animate-rise text-ink-muted">Below the line</Badge>
          ))}
      </div>

      <div className="mt-5 flex h-[84px] items-end gap-2.5">
        {count !== null ? (
          <span className={cn('display text-[104px] leading-[0.8] tabular-nums', review && 'text-coral')}>
            <RevealNumber key={count} target={count} />
          </span>
        ) : (
          <span
            className={cn('h-[76px] w-[54px] rounded-md', runState === 'running' ? 'bg-ink/15 dot-grid' : 'bg-ink/[0.08]')}
            aria-label="Not decrypted yet"
          />
        )}
        <span className="display text-[30px] text-ink-muted italic">of 10</span>
      </div>

      {/* ten places, filled from the left: this shows how many, and deliberately not which */}
      <div className="mt-5 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-2 flex-1 rounded-full transition-colors duration-500',
              count !== null && i < count ? (review ? 'bg-coral' : 'bg-ink') : 'bg-ink/10',
            )}
            style={{ transitionDelay: count !== null ? `${i * 35}ms` : undefined }}
          />
        ))}
      </div>

      <div className="mt-5 text-[15px] leading-snug font-semibold tracking-tight">
        {nameA} <span className="font-normal text-ink-muted">and</span> {nameB}
      </div>
      <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">
        {count !== null
          ? `${count} of each manager’s ten largest positions are the same. Which ones was never decrypted.`
          : runState === 'running'
            ? 'Encrypted. Nobody can read this yet.'
            : runState === 'failed'
              ? 'No count. The run stopped before decryption.'
              : 'Run the check to get this count.'}
      </p>
    </article>
  )
}
