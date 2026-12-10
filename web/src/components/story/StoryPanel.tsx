// The "Story" screen (PLAN.md, "Manager UI and story", task 3): the three-point timeline and the
// "Who benefits" table. It fills the main workspace when the top bar is set to Story.
//
// The 65.3% and 49.9% figures were recomputed from data/managers.json (value of the six shared
// positions over each manager's reported long stock holdings).
import { CountUp, Depth, Reveal, Tilt } from '@/components/fx/fx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Run } from '@/lib/run'
import { MANAGER_ROLE_LABEL, PRODUCT_NAME } from '@/lib/run'
import { cn } from '@/lib/utils'

import { OverlapHistory } from './OverlapHistory'

export interface StoryPanelProps {
  run: Run
  managers: Manager[]
}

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
    body: 'When both hedge funds hold the same stock, a drop in its price can hurt both investments.',
    tone: 'selloff',
  },
  {
    date: 'November 16, 2026',
    title: 'The reports go public',
    body: 'Anyone can now count the stocks the hedge funds share. The price drop was 11 days earlier.',
    tone: 'public',
  },
]

const DOT: Record<Moment['tone'], string> = {
  private: 'bg-night',
  selloff: 'bg-coral',
  public: 'border-2 border-ink bg-paper',
}

const SIDES: { side: string; gets: string; gives: string }[] = [
  {
    side: 'Pension',
    gets: 'Check for shared stocks before deciding whether to invest. Review a proposed investment if 6 or more of the top 10 stocks are the same.',
    gives: 'A public key the hedge funds use to encrypt their lists.',
  },
  {
    side: MANAGER_ROLE_LABEL.candidate,
    gets: 'A low count shows that its top holdings differ from those of a hedge fund the pension already invests with.',
    gives: 'An encrypted stock list.',
  },
  {
    side: MANAGER_ROLE_LABEL.current,
    gets: 'Helps the pension check for shared stocks while keeping its own holdings private.',
    gives: 'An encrypted stock list.',
  },
]

function Timeline() {
  return (
    <section aria-label="Timeline" className="rounded-xl border bg-paper-raised px-6 pt-5 pb-6">
      <div className="label-mono text-ink-muted">What happened</div>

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
          [6, 0, ' of 10', 'stocks appear in both top 10 lists.'],
          [65.3, 1, '%', 'of Altimeter’s reported stock value was in those 6 stocks.'],
          [49.9, 1, '%', 'of Tiger Global’s reported stock value was in those 6 stocks.'],
        ] as const
      ).map(([n, decimals, suffix, t], i) => (
        <Reveal key={t} delay={i * 110}>
          <Tilt className="h-full rounded-xl border bg-paper-raised p-5">
            <Depth z={40}>
              <div className="display text-[48px] leading-none tabular-nums">
                <CountUp value={n} decimals={decimals} suffix={suffix} duration={1100} />
              </div>
            </Depth>
            <Depth z={16}>
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink-muted">{t}</p>
            </Depth>
          </Tilt>
        </Reveal>
      ))}
      <p className="col-span-full -mt-1 text-[12.5px] text-ink-muted">
        The public reports came out on November 16 and show what each hedge fund held on September 30.
      </p>
    </section>
  )
}

function WhyEachSide() {
  return (
    <section aria-label="Who benefits" className="rounded-xl border bg-paper-raised">
      <div className="px-6 pt-5">
        <h3 className="display text-[26px]">Who benefits</h3>
      </div>
      <div className="px-3 pt-3 pb-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="label-mono w-[22%] text-ink-muted">Who</TableHead>
              <TableHead className="label-mono text-ink-muted">Benefit</TableHead>
              <TableHead className="label-mono w-[28%] whitespace-normal text-ink-muted">What they share</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SIDES.map((s) => (
              <TableRow key={s.side} className="align-top">
                <TableCell className="py-3.5 text-[14px] font-semibold whitespace-normal wrap-anywhere">{s.side}</TableCell>
                <TableCell className="py-3.5 text-[13.5px] leading-relaxed whitespace-normal">{s.gets}</TableCell>
                <TableCell className="py-3.5 text-[13.5px] leading-relaxed whitespace-normal text-ink-muted">
                  {s.gives}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

export function StoryPanel(_props: StoryPanelProps) {
  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-4 py-5 sm:px-8 sm:py-8">
      <Reveal>
      <header>
        <p className="label-mono text-ink-muted">Fall 2026</p>
        <h2 className="display mt-3 max-w-[900px] text-[32px] text-balance sm:text-[42px]">
          Two hedge funds held the same stocks. The public found out weeks later.
        </h2>
      </header>
      </Reveal>
      <Reveal delay={80}><Timeline /></Reveal>
      <Stakes />
      <Reveal><OverlapHistory /></Reveal>
      <Reveal><WhyEachSide /></Reveal>
    </div>
  )
}
