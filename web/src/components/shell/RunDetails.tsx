import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'

export function RunDetails({ children, expandByDefault = false }: { children: ReactNode; expandByDefault?: boolean }) {
  const id = useId()
  const [expanded, setExpanded] = useState<boolean | null>(null)
  const open = expanded ?? expandByDefault

  return (
    <section className="rounded-xl border bg-paper-raised">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setExpanded(!open)}
          className="group flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 text-left font-semibold hover:bg-paper-sunk/50 sm:px-6"
        >
          Run details
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-violet-soft text-violet">
            <ChevronDown aria-hidden="true" className="size-4 transition-transform group-aria-expanded:rotate-180" />
          </span>
        </button>
      </h3>
      <div id={id} hidden={!open} onFocusCapture={() => setExpanded(true)} className="border-t p-3 sm:p-5">
        {open && children}
      </div>
    </section>
  )
}
