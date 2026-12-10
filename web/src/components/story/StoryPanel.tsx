// The "Story" screen (PLAN.md, "Manager UI and story", task 3): the three-point timeline and the
// "Why each side wants this" table. It fills the main workspace when the top bar is set to Story.
//
// The 65.3% and 49.9% figures were recomputed from data/managers.json (value of the six shared
// positions over each manager's reported long stock holdings).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Manager, Run } from '@/lib/run'
import { cn } from '@/lib/utils'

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
    title: 'Quarter ends. Positions are private.',
    body: 'Altimeter and Tiger Global share six of their ten largest positions. Nobody outside the two firms can see it.',
    tone: 'private',
  },
  {
    date: 'November 5, 2026',
    title: 'Crowded trades sell off.',
    body: 'Positions held by many of the same managers fall together. A pension paying both managers is exposed twice.',
    tone: 'selloff',
  },
  {
    date: 'November 16, 2026',
    title: 'The filings become public.',
    body: 'Forty-seven days after quarter end, anyone can count the overlap. By then the selloff is eleven days old.',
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
    gets: 'It sees crowding before the funding vote, not 45 days after quarter end. It stops paying two sets of fees for the same six stocks. The committee gets a rule it can apply: 6 or more shared positions means a diversification review.',
    gives: 'Nothing. It never needed the positions, only the count.',
  },
  {
    side: 'Manager seeking the money',
    gets: 'It stays on the shortlist without handing over its book. A low count is a sales point it can now prove: "we add something you do not already own."',
    gives: 'One number per pair it approved. No stock names, no sizes.',
  },
  {
    side: 'Manager already paid',
    gets: 'Its client asked, and saying yes costs one number. A manager that refuses looks like the redundant one.',
    gives: 'The same single number.',
  },
]

function Timeline() {
  return (
    <section aria-label="Timeline" className="rounded-2xl border bg-paper-raised px-6 pt-5 pb-6">
      <div className="label-mono text-ink-muted">What happened this autumn</div>

      <div className="relative mt-6">
        {/* the line, with the window in which Umbra could answer marked in lime */}
        <div className="absolute top-[7px] right-[16.66%] left-[16.66%] h-px bg-ink/20" aria-hidden="true" />
        <div className="absolute top-[5px] left-[16.66%] h-[5px] w-[33.33%] rounded-full bg-lime" aria-hidden="true" />

        <ol className="relative grid grid-cols-3">
          {MOMENTS.map((m) => (
            <li key={m.date} className="flex flex-col items-center px-4 text-center">
              <span className={cn('size-[15px] rounded-full', DOT[m.tone])} aria-hidden="true" />
              <div className="label-mono mt-4 text-ink-muted">{m.date}</div>
              <div className="display mt-2 text-[21px] leading-tight text-balance">{m.title}</div>
              <p className="mt-2 max-w-[34ch] text-[13px] leading-relaxed text-ink-muted">{m.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-xl bg-night px-4 py-3 text-on-night">
        <span className="h-[5px] w-8 shrink-0 rounded-full bg-lime" aria-hidden="true" />
        <p className="text-[13.5px] leading-snug">
          <span className="font-semibold">With Umbra</span>, the committee can have the count right after September 30,
          while the positions are still private, and before the selloff.
        </p>
      </div>
    </section>
  )
}

function Stakes() {
  return (
    <section aria-label="The overlap" className="grid grid-cols-3 gap-4">
      {[
        ['6 of 10', 'of Altimeter’s and Tiger Global’s ten largest positions were the same.'],
        ['65.3%', 'of Altimeter’s reported long stock holdings sat in those six.'],
        ['49.9%', 'of Tiger Global’s reported long stock holdings sat in the same six.'],
      ].map(([n, t]) => (
        <div key={n} className="rounded-2xl border bg-paper-raised p-5">
          <div className="display text-[48px] leading-none tabular-nums">{n}</div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-ink-muted">{t}</p>
        </div>
      ))}
      <p className="col-span-3 -mt-1 text-[12.5px] text-ink-muted">
        From the September 30 filings, public on November 16. They show quarter-end holdings only, not what either
        manager held on November 5.
      </p>
    </section>
  )
}

function WhyEachSide() {
  return (
    <section aria-label="Why each side wants this" className="rounded-2xl border bg-paper-raised">
      <div className="px-6 pt-5">
        <h3 className="display text-[26px]">Why each side says yes</h3>
        <p className="mt-1 text-[13px] text-ink-muted">Everyone gives up at most one number.</p>
      </div>
      <div className="px-3 pt-3 pb-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="label-mono w-[22%] text-ink-muted">Side</TableHead>
              <TableHead className="label-mono text-ink-muted">What it gets</TableHead>
              <TableHead className="label-mono w-[28%] text-ink-muted">What it gives up</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SIDES.map((s) => (
              <TableRow key={s.side} className="align-top">
                <TableCell className="py-3.5 text-[14px] font-semibold whitespace-normal">{s.side}</TableCell>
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
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-8 py-8">
      <header>
        <p className="label-mono text-ink-muted">The story · autumn 2026</p>
        <h2 className="display mt-3 max-w-[900px] text-[42px] text-balance">
          The overlap was there on September 30. <em>Nobody could see it until November 16.</em>
        </h2>
      </header>
      <Timeline />
      <Stakes />
      <WhyEachSide />
    </div>
  )
}
