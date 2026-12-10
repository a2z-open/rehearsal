# Overlap Check: web app

The scaffold for both UI roles. Vite, React, TypeScript, Tailwind v4, shadcn/ui (preset `nova`, Base UI primitives), lucide icons.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. The app calls `/api/*`; Vite forwards that to the Engine on `127.0.0.1:8787`.
If the Engine does not answer, the app plays `../data/mock_run.json` step by step, and says so in the top bar and the status bar.
`http://localhost:5173/?mock=done` opens on the finished mock run.

## Where things are

| Path | Owner | What it is |
| --- | --- | --- |
| `src/lib/run.ts` | Pension UI | Types, `useRun()`, `useManagers()`, formatters |
| `src/App.tsx`, `src/components/shell/` | Pension UI | Window frame: "View as" rail, top bar, Evidence pane, status bar |
| `src/components/pension/` | Pension UI | The pension view |
| `src/components/manager/ManagerView.tsx` | Manager UI and story | Placeholder. Props: `manager`, `run`, `managers` |
| `src/components/proof/ProofPanel.tsx` | Manager UI and story | Placeholder, shown in the right-hand Evidence pane (about 340 px). Props: `run`, `managers` |
| `src/components/story/StoryPanel.tsx` | Manager UI and story | Placeholder, shown when the top bar is set to Story. Props: `run`, `managers` |

Replace the body of a placeholder file. Keep its name and its exported component, and `App.tsx` needs no change.

## Data

`useRun()` returns `{ run, source, online, start }`. `run` has the shape in `PLAN.md`. `source` is `"api"` or `"mock"`.
`start(mode)` sends `POST /api/run` with `{ "mode": "fog" | "sim" | "replay" }`, or plays the mock file when the Engine is offline.
Once the Engine has answered, the app never swaps its run for mock numbers; reload the page to go back to the mock.

Rule: the pension view never shows which stocks are shared. `components/pension/` does not read `manager.positions`.

## Style tokens

Defined in `src/index.css`. Paper (`bg-paper`, `bg-paper-raised`, `text-ink`, `text-ink-muted`) is what the pension may read.
Night (`dark` class on a container, `bg-night`, `bg-night-raised`) is sealed or encrypted.
Signals: `lime` done and primary action, `cobalt` encrypted data, `coral` review.
Type helpers: `display` (serif headline), `label-mono` (small tracked label), `mono-data` (numbers).

## Dependencies added beyond the Vite template

`tailwindcss`, `@tailwindcss/vite`, `shadcn`, `@base-ui/react`, `class-variance-authority`, `cn`, `tw-animate-css`, `lucide-react`,
and three font packages: `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, `@fontsource-variable/newsreader`.
