import { cn } from '@/lib/utils'

// Counts from the public reports, checked with twin/twin.py against the June and September data files.
const COMPARISONS = [
  { name: 'Altimeter and Tiger Global', june: 5, september: 6 },
  { name: 'Altimeter and Coatue', june: 2, september: 4 },
  { name: 'Coatue and Tiger Global', june: 6, september: 5 },
]

export function OverlapHistory() {
  return (
    <figure className="rounded-xl border bg-paper-raised p-4 sm:p-6">
      <figcaption>
        <h3 className="display text-[26px]">Altimeter and Tiger Global shared five stocks in June and six in September</h3>
        <p className="mt-2 text-sm text-ink-muted">Shared stocks out of each hedge fund’s top 10, based on public reports.</p>
      </figcaption>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {COMPARISONS.map(({ name, june, september }) => (
          <section key={name} className="min-w-0 rounded-lg border bg-paper p-3">
            <h4 className="text-sm font-semibold">{name}</h4>
            <ul className="mt-3 space-y-2.5">
              {[
                { date: 'June 30', count: june, color: 'bg-cobalt/45' },
                { date: 'September 30', count: september, color: 'bg-violet' },
              ].map(({ date, count, color }) => (
                <li key={date} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1">
                  <span className="text-xs text-ink-muted">{date}</span>
                  <span className="mono-data font-medium">{count} of 10</span>
                  <div aria-hidden="true" className="col-span-2 h-2 rounded-sm bg-violet-soft">
                    <div
                      className={cn('bar-fill h-full origin-left rounded-sm transition-[scale] duration-700 ease-out motion-reduce:transition-none', color)}
                      style={{ width: `${count * 10}%`, transitionDelay: date === 'June 30' ? '200ms' : '450ms' }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        The June count for Altimeter and Tiger Global was cross-checked. The June counts involving Coatue come from its filing and haven’t been cross-checked.
      </p>
    </figure>
  )
}
