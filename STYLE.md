# Umbra: UI style guide

Two people and their coding agents build this UI at the same time. Every screen must look like one person made it. Follow this file exactly. If something is not covered, copy the nearest pattern here and do not invent a new one.

The demo runs on one Mac connected to a projector. Design for that: one page, light theme, large numbers, 1280×720 and up. No mobile layout.

## Stack

| Piece | Choice |
|---|---|
| App | Vite, React, TypeScript, in `web/` |
| Styling | Tailwind CSS, classes only |
| Components | shadcn/ui, base color **neutral**, CSS variables on |
| Icons | `lucide-react` only |
| Fonts | The system fonts Tailwind already uses: `font-sans` and `font-mono`. No font downloads. |
| Charts | None. Bars are `div`s with a width. |

**Setup is done once, by the Pension UI role.** Follow the shadcn install page for Vite at https://ui.shadcn.com/docs/installation/vite, then add these components and commit them: `button card badge table tabs progress alert separator skeleton tooltip`. Set the Vite dev server to proxy `/api` to `http://localhost:8787`.

Nobody else runs the shadcn setup or adds a component. If you need one that is not in the list, ask the Pension UI role to add it.

## Hard rules

1. Use shadcn components for every card, button, badge, table, tab, alert and progress bar. Do not hand-build them from `div`s.
2. Use Tailwind classes only. No `.css` files beyond the one the setup creates, no inline `style` except a bar's `width`.
3. Colors come from the theme tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border`) and the four meaning colors below. No other colors, no hex codes, no gradients.
4. Light theme only. No dark mode, no theme switch.
5. No emoji, no illustrations, no stock images, no logos of the real managers.
6. No new npm dependency.
7. Components get their data from `useRun()` and `useManagers()` in `web/src/lib/run.ts`. No `fetch` inside a component.
8. The pension view never shows which stocks two managers share.

## The four meaning colors

Each color means one thing everywhere. Do not use it for anything else.

| Meaning | Text | Soft background | Border | Used for |
|---|---|---|---|---|
| Encrypted or private | `text-indigo-700` | `bg-indigo-50` | `border-indigo-200` | Lock icons, "Private" and "Encrypted" badges, the manager's own list, the Run button (`bg-indigo-600 hover:bg-indigo-700 text-white`) |
| Matches, done | `text-emerald-700` | `bg-emerald-50` | `border-emerald-200` | A finished step, "Matches the plaintext answer" |
| Needs review | `text-amber-700` | `bg-amber-50` | `border-amber-200` | A count at or above the rule, the decision banner |
| Failed | `text-red-700` | `bg-red-50` | `border-red-200` | A failed step or run |

Everything else is neutral: black text, grey secondary text, white cards, grey borders.

## Type

| Use | Classes |
|---|---|
| Page heading (the committee's question) | `text-3xl font-semibold tracking-tight` |
| Card title | `text-lg font-semibold` |
| Small label above a value | `text-sm font-medium text-muted-foreground` |
| Body | `text-base` |
| Secondary text | `text-sm text-muted-foreground` |
| The count in a result card | `text-7xl font-semibold tabular-nums` with "of 10" beside it in `text-2xl text-muted-foreground` |
| Any other number | add `tabular-nums` |
| Job IDs, fingerprints, byte counts | `font-mono text-sm` |

Nothing on the page is smaller than `text-sm`. It has to be readable from the back of the room.

## Layout

- Page: `mx-auto max-w-6xl px-6 py-8 space-y-6`.
- Grids: `grid gap-6`, with `md:grid-cols-3` for the three manager cards and the three result cards.
- Every block is a shadcn `Card` with `CardHeader` and `CardContent`. Do not put a card inside a card.
- Default card padding, default radius, default shadow. Do not change them.
- Motion: the `Progress` bar, `Skeleton`, and `transition-colors` on buttons. Nothing else moves.

## Words

Use the same word for the same thing on every screen.

| Say | Do not say |
|---|---|
| manager | fund, GP, hedge fund (in labels) |
| pension | LP, allocator, investor |
| evaluator | server, operator, cloud |
| the Fog | FPGA, hardware, backend |
| shared top-ten positions | overlap score, intersection, similarity |
| encrypted file | ciphertext |
| plaintext answer | ground truth, expected (the proof panel may add "plaintext twin" once, because the judges use that phrase) |
| Review | Warning, Alert, Flag |

- Sentence case everywhere: "Run encrypted check", not "Run Encrypted Check".
- Short, plain sentences. No exclamation marks.
- The product name is **Umbra**. Keep it in one constant in `web/src/lib/run.ts` and import it.

## Number formats

| Kind | Format | Example |
|---|---|---|
| Count | whole number, "of 10" | 6 of 10 |
| Time | seconds with one decimal under 100 s | 9.8 s |
| Size | MiB with one decimal | 2.0 MiB |
| Money | billions with one decimal | $2.3B |
| Error | two significant figures | 0.00031 |
| Date | month, day, year | November 5, 2026 |

Put the formatters in `web/src/lib/run.ts` and use them. Do not format numbers inside components.

## Patterns to reuse

**Step row.** One row per step: status icon, label, time on the right in `tabular-nums`.

| State | Icon (lucide) | Color |
|---|---|---|
| waiting | `Circle` | `text-muted-foreground` |
| running | `Loader2` with `animate-spin` | `text-indigo-700` |
| done | `CheckCircle2` | `text-emerald-700` |
| failed | `XCircle` | `text-red-700` |

**Result card.** Title is the two manager names joined by "and". The count is the large number. Below it, a `Badge`: amber "Review" at or above the rule, otherwise neutral "Below the rule". While the run is in progress, show a `Skeleton` in place of the number.

**Manager card.** Name, role (`Candidate` or `Current manager`) as a neutral `Badge`, and one line of state with a `Lock` icon: "Encrypted on this machine, 2.0 MiB".

**Mode badge.** `Fog` in indigo, `Simulator` neutral, `Replay` amber. Always visible beside the job ID.

**Decision banner.** A shadcn `Alert` in the amber colors with the text "Review the proposed allocation." and one line saying which pair triggered it.

**Private list.** In a manager's own view, a `Table` of its ten positions with an indigo "Private" badge in the card header and the line "Only this manager can see this list."

## Files

- One component per file, `PascalCase.tsx`, inside your role's folder under `web/src/components/`.
- Props are typed. No `any`.
- `web/src/components/ui/` is generated by shadcn. Do not edit it.

## Done means

A piece of UI is done when it looks right at 1280×720 and 1920×1080 at 100% zoom, it works on the mock run from start to finish, the browser console shows no errors, and it uses only the patterns in this file.
