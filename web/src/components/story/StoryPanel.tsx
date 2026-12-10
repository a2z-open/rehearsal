// The 65.3% and 49.9% figures were recomputed from data/managers.json (value of the six shared
// positions over each manager's reported long stock holdings).
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Depth, Reveal, Tilt } from '@/components/fx/fx'
import { PRODUCT_NAME } from '@/lib/run'
import { cn } from '@/lib/utils'

import { OverlapHistory } from './OverlapHistory'

interface Moment {
  date: string
  title: string
  body: string
  tone: 'private' | 'selloff' | 'public'
}

const MOMENTS: Moment[] = [
  {
    date: 'September 30, 2026',
    title: 'The quarter ends',
    body: 'Altimeter and Tiger Global share 6 of their top 10 stocks. Their reports are still private.',
    tone: 'private',
  },
  {
    date: 'November 5, 2026',
    title: 'Stock prices drop',
    body: 'Prices fall while investors are still waiting for the September reports.',
    tone: 'selloff',
  },
  {
    date: 'November 16, 2026',
    title: 'The reports go public',
    body: 'Investors can now see which stocks both funds held on September 30. The reports don’t show what they held on November 5.',
    tone: 'public',
  },
]

const DOT: Record<Moment['tone'], string> = {
  private: 'bg-night',
  selloff: 'bg-coral',
  public: 'border-2 border-ink bg-paper',
}

function Timeline() {
  return (
    <section aria-label="Timeline" className="rounded-xl border bg-paper-raised px-6 pt-5 pb-6">
      <h3 className="display text-[26px]">The public saw the September holdings 47 days later</h3>

      <div className="relative mt-6">
        {/* the line, with the window in which Umbra could answer marked in violet */}
        <div className="absolute hidden sm:block top-[7px] right-[16.66%] left-[16.66%] h-px bg-ink/20" aria-hidden="true" />
        <div className="absolute hidden sm:block top-[5px] left-[16.66%] h-[5px] w-[33.33%] rounded-full bg-violet" aria-hidden="true" />

        <ol className="relative grid gap-5 sm:grid-cols-3 sm:gap-0">
          {MOMENTS.map((m) => (
            <li key={m.date} className="flex flex-col sm:items-center sm:px-2 sm:text-center">
              <span className={cn('size-[15px] rounded-full', DOT[m.tone])} aria-hidden="true" />
              <div className="label-mono mt-2 sm:mt-4 text-ink-muted">{m.date}</div>
              <div className="display mt-2 text-[21px] leading-tight text-balance">{m.title}</div>
              <p className="mt-2 max-w-[34ch] text-[13px] leading-relaxed text-ink-muted">{m.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-lg bg-violet-soft px-4 py-3 text-ink">
        <span className="h-[5px] w-8 shrink-0 rounded-full bg-violet" aria-hidden="true" />
        <p className="text-[13.5px] leading-snug">
          <span className="font-semibold">{PRODUCT_NAME}</span> can count shared stocks before the hedge funds publish their reports.
        </p>
      </div>
    </section>
  )
}

function Stakes() {
  return (
    <section aria-label="The overlap" className="grid gap-4 sm:grid-cols-3">
      {(
        [
          [6, ' of 10', 'stocks appeared in both top 10 lists.'],
          [65.3, '%', 'of Altimeter’s reported stock value was in those 6 stocks.'],
          [49.9, '%', 'of Tiger Global’s reported stock value was in those 6 stocks.'],
        ] as const
      ).map(([n, suffix, t], i) => (
        <Reveal key={t} delay={i * 110}>
          <Tilt className="h-full rounded-xl border bg-paper-raised p-5">
            <Depth z={40}>
              <div className="display text-[48px] leading-none tabular-nums">
                {n}{suffix}
              </div>
            </Depth>
            <Depth z={16}>
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink-muted">{t}</p>
            </Depth>
          </Tilt>
        </Reveal>
      ))}
      <p className="col-span-full -mt-1 text-[12.5px] text-ink-muted">
        These percentages come from public reports. The private check only counts shared stocks.
      </p>
    </section>
  )
}

export function StoryPanel({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-4 py-5 sm:px-8 sm:py-8">
      <header>
        <p className="label-mono text-ink-muted">September 30, 2026</p>
        <h2 className="display mt-3 max-w-[900px] text-[32px] text-balance sm:text-[42px]">
          Six stocks made up a large share of both funds’ reported holdings
        </h2>
        <p className="mt-3 max-w-prose text-ink-muted">
          Those stocks accounted for nearly two thirds of Altimeter’s reported stock value and about half of Tiger Global’s. A drop in their prices could hurt both funds.
        </p>
      </header>
      <Stakes />
      <Reveal><OverlapHistory /></Reveal>
      <Reveal><Timeline /></Reveal>
      <section className="rounded-xl border bg-paper-raised p-5 sm:p-6">
        <h3 className="display text-[26px]">Each hedge fund can keep its list private</h3>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
          Each fund uses the pension’s public key to encrypt its top 10 list. Umbra compares the lists while
          they’re encrypted. The pension unlocks the count for each pair and can flag a proposed investment
          for review without seeing the stock names.
        </p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> Back to the check
        </Button>
      </section>
    </div>
  )
}
