// The one place the web app learns about a run and about the managers.
//
//   useRun()       polls GET /api/run twice a second. If the Engine's API is not reachable, it plays
//                  data/mock_run.json step by step instead. It also exposes start(mode).
//   useManagers()  GET /api/managers, with data/managers.json as the fallback.
//
// Rule from PLAN.md: nothing here ever carries which stocks two managers share. A pair is a count.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import managersFile from '../../../data/managers.json'
import mockRunFile from '../../../data/mock_run.json'

export type RunMode = 'fog' | 'sim' | 'replay'
export type RunState = 'idle' | 'running' | 'done' | 'failed'
export type StepState = 'waiting' | 'running' | 'done' | 'failed'
export type StepId = 'keygen' | 'encrypt' | 'send' | 'compute' | 'decrypt'

/** One part of a step's time. Only the compute step of a Fog run has parts, and they add up to its seconds. */
export interface RunStepPart {
  label: string
  /** A few words for a tight row. The label is the full sentence. */
  short: string
  seconds: number
}

export interface RunStep {
  id: StepId
  who: string
  label: string
  state: StepState
  seconds: number | null
  parts?: RunStepPart[]
}

export interface RunManager {
  id: string
  ciphertext_bytes: number | null
  fingerprint: string | null
}

export interface RunPair {
  a: string
  b: string
  decrypted: number
  count: number
  twin: number
  abs_error: number
  match: boolean
  /** The largest single slot the pension saw for this pair. Shows that one slot on its own is noise. */
  largest_slot?: number
}

export interface Run {
  /** true only for the mock file. A live run omits it. */
  mock?: boolean
  mode: RunMode
  state: RunState
  error?: string | null
  job_id: string | null
  steps: RunStep[]
  managers: RunManager[]
  up_bytes: number | null
  down_bytes: number | null
  total_seconds: number | null
  pairs: RunPair[]
  review_at: number
}

export interface Position {
  rank?: number
  name?: string
  ticker?: string
  slot?: number
  [key: string]: unknown
}

export interface Manager {
  id: string
  name: string
  role: 'candidate' | 'current'
  /** Private to that manager. The pension view must never render these. */
  positions: Position[]
}

/** Where the run on screen comes from: the Engine's API, or the mock file played back locally. */
export type RunSource = 'api' | 'mock'

/** The product name. Every screen imports it from here. */
export const PRODUCT_NAME = 'Umbra'

export const MANAGER_ROLE_LABEL: Record<Manager['role'], string> = {
  candidate: 'Hedge fund being considered',
  current: 'Hedge fund we already invest with',
}
export const CURRENT_MANAGERS_LABEL = 'Hedge funds we already invest with'

export const STEP_ORDER: StepId[] = ['keygen', 'encrypt', 'send', 'compute', 'decrypt']

// ---- reading the files defensively: the shape is agreed, the spelling of a key may differ ------------

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null)
const pick = (o: Raw, ...keys: string[]): unknown => keys.map((k) => o[k]).find((v) => v !== undefined && v !== null)

export function normalizeRun(raw: unknown): Run | null {
  if (!isObj(raw) || !Array.isArray(raw.steps)) return null
  const steps = raw.steps.filter(isObj).map((s, i): RunStep => {
    const id = (str(pick(s, 'id', 'step', 'name', 'key')) ?? STEP_ORDER[i] ?? 'keygen') as StepId
    const parts = (Array.isArray(s.parts) ? s.parts : []).filter(isObj).flatMap((p): RunStepPart[] => {
      const label = str(p.label)
      const seconds = num(p.seconds)
      return label !== null && seconds !== null ? [{ label, short: str(p.short) ?? label, seconds }] : []
    })
    return {
      id,
      who: str(s.who) ?? '',
      label: str(s.label) ?? id,
      state: (str(s.state) ?? 'waiting') as StepState,
      seconds: num(s.seconds),
      ...(parts.length > 0 ? { parts } : {}),
    }
  })
  const managers = (Array.isArray(raw.managers) ? raw.managers : []).filter(isObj).map(
    (m): RunManager => ({
      id: str(m.id) ?? '',
      ciphertext_bytes: num(m.ciphertext_bytes),
      fingerprint: str(m.fingerprint),
    }),
  )
  const pairs = (Array.isArray(raw.pairs) ? raw.pairs : []).filter(isObj).map((p): RunPair => {
    const decrypted = num(p.decrypted) ?? 0
    const count = num(p.count) ?? Math.round(decrypted)
    const twin = num(p.twin) ?? count
    return {
      a: str(p.a) ?? '',
      b: str(p.b) ?? '',
      decrypted,
      count,
      twin,
      abs_error: num(p.abs_error) ?? Math.abs(decrypted - twin),
      match: typeof p.match === 'boolean' ? p.match : count === twin,
      largest_slot: num(p.largest_slot) ?? undefined,
    }
  })
  return {
    mock: raw.mock === true ? true : undefined,
    mode: (str(raw.mode) ?? 'sim') as RunMode,
    state: (str(raw.state) ?? 'idle') as RunState,
    error: str(raw.error),
    job_id: str(raw.job_id),
    steps,
    managers,
    up_bytes: num(raw.up_bytes),
    down_bytes: num(raw.down_bytes),
    total_seconds: num(raw.total_seconds),
    pairs,
    review_at: num(raw.review_at) ?? 6,
  }
}

export function normalizeManagers(raw: unknown): Manager[] {
  let list: unknown[] = []
  if (Array.isArray(raw)) list = raw
  else if (isObj(raw) && Array.isArray(raw.managers)) list = raw.managers
  else if (isObj(raw)) list = Object.entries(raw).filter(([, v]) => isObj(v)).map(([id, v]) => ({ id, ...(v as Raw) }))
  const managers = list.filter(isObj).map((m): Manager => {
    const id = str(pick(m, 'id', 'key', 'slug')) ?? ''
    const role = (str(pick(m, 'role', 'kind', 'type', 'status')) ?? '').toLowerCase()
    const positions = pick(m, 'positions', 'top10', 'top_ten', 'holdings')
    return {
      id,
      name: str(pick(m, 'short', 'name', 'label', 'display_name')) ?? id,
      role: role.includes('candidate') ? 'candidate' : 'current',
      positions: Array.isArray(positions) ? (positions.filter(isObj) as Position[]) : [],
    }
  })
  // candidate first, then the managers the pension already pays
  return managers.filter((m) => m.id).sort((a, b) => Number(b.role === 'candidate') - Number(a.role === 'candidate'))
}

// ---- mock playback --------------------------------------------------------------------------------

const MOCK_TEMPLATE: Run = normalizeRun(mockRunFile) ?? {
  mock: true, mode: 'sim', state: 'idle', job_id: null, steps: [], managers: [],
  up_bytes: null, down_bytes: null, total_seconds: null, pairs: [], review_at: 6,
}

/** The mock run as it would look `elapsedMs` after Run was pressed. `null` means not started. */
export function mockFrame(template: Run, mode: RunMode, elapsedMs: number | null): Run {
  const durations = template.steps.map((s) => Math.max(350, (s.seconds ?? 1) * 1000))
  let before = 0
  let allDone = elapsedMs !== null
  const doneIds = new Set<StepId>()
  const steps = template.steps.map((s, i): RunStep => {
    const start = before
    before += durations[i]
    if (elapsedMs === null || elapsedMs < start) {
      allDone = false
      return { ...s, state: 'waiting', seconds: null }
    }
    if (elapsedMs < before) {
      allDone = false
      return { ...s, state: 'running', seconds: null }
    }
    doneIds.add(s.id)
    return { ...s, state: 'done' }
  })
  const encrypted = doneIds.has('encrypt')
  return {
    ...template,
    mock: true,
    mode,
    state: elapsedMs === null ? 'idle' : allDone ? 'done' : 'running',
    error: null,
    job_id: doneIds.has('send') ? template.job_id : null,
    steps,
    managers: template.managers.map((m) => (encrypted ? m : { ...m, ciphertext_bytes: null, fingerprint: null })),
    up_bytes: doneIds.has('send') ? template.up_bytes : null,
    down_bytes: allDone ? template.down_bytes : null,
    total_seconds: allDone ? template.total_seconds : null,
    pairs: allDone ? template.pairs : [],
  }
}

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000), ...init })
  if (!res.ok && res.status !== 409) throw Object.assign(new Error(`${url} answered ${res.status}`), { status: res.status })
  return res.json()
}

// ---- hooks ----------------------------------------------------------------------------------------

export interface UseRun {
  run: Run
  /**
   * 'api' once the Engine has answered on /api/run, 'mock' while the mock file is being played.
   * After the Engine has answered once, the app stays on 'api' until the page is reloaded: a real run
   * on screen is never replaced by mock numbers.
   */
  source: RunSource
  /** false when source is 'api' but the Engine has stopped answering. The run shown is its last answer. */
  online: boolean
  /** Starts a run. On the API this is POST /api/run. Without the API it plays the mock file. */
  start: (mode: RunMode) => void
}

export function useRun(): UseRun {
  const [apiRun, setApiRun] = useState<Run | null>(null)
  const [mock, setMock] = useState<{ mode: RunMode; t0: number } | null>(() =>
    // ?mock=done opens on the finished mock run, handy while building the result and proof screens
    new URLSearchParams(window.location.search).get('mock') === 'done' ? { mode: MOCK_TEMPLATE.mode, t0: -1e12 } : null,
  )
  const [now, setNow] = useState(() => performance.now())
  const [online, setOnline] = useState(false)
  const apiUp = apiRun !== null
  const apiUpRef = useRef(false)
  useEffect(() => {
    apiUpRef.current = apiUp
  }, [apiUp])

  // poll the Engine: twice a second while it answers, every two seconds while it does not
  useEffect(() => {
    let alive = true
    let timer = 0
    let misses = 0
    const poll = async () => {
      let next = 2000
      try {
        const run = normalizeRun(await getJson('/api/run'))
        if (!alive) return
        if (run) {
          misses = 0
          next = 500
          setApiRun(run)
          setOnline(true)
        }
      } catch (err) {
        // a 404 before the Engine ever answered means a static host (the Vercel demo) with no API at all:
        // stop polling there instead of filling the console with a 404 every two seconds
        if ((err as { status?: number }).status === 404 && !apiUpRef.current) return
        // keep the Engine's last answer on screen; only the "online" flag changes, after three misses
        misses += 1
        if (alive && misses >= 3) setOnline(false)
        if (misses < 3) next = 500
      }
      if (alive) timer = window.setTimeout(poll, next)
    }
    poll()
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [])

  const mockRun = useMemo(
    () => mockFrame(MOCK_TEMPLATE, mock?.mode ?? MOCK_TEMPLATE.mode, mock ? now - mock.t0 : null),
    [mock, now],
  )

  // while the mock is playing, redraw ten times a second
  const mockPlaying = !apiUp && mockRun.state === 'running'
  useEffect(() => {
    if (!mockPlaying) return
    const id = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(id)
  }, [mockPlaying])

  const start = useCallback((mode: RunMode) => {
    if (apiUpRef.current) {
      getJson('/api/run', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode }),
      })
        .then((raw) => {
          const run = normalizeRun(raw)
          if (run) setApiRun(run)
        })
        .catch(() => undefined) // the next poll shows the real state
      return
    }
    const t0 = performance.now()
    setNow(t0)
    setMock({ mode, t0 })
  }, [])

  return { run: apiRun ?? mockRun, source: apiUp ? 'api' : 'mock', online: apiUp && online, start }
}

const FALLBACK_MANAGERS = normalizeManagers(managersFile)

export function useManagers(): Manager[] {
  const [managers, setManagers] = useState<Manager[]>(FALLBACK_MANAGERS)
  useEffect(() => {
    let alive = true
    getJson('/api/managers')
      .then((raw) => {
        const list = normalizeManagers(raw)
        if (alive && list.length > 0) setManagers(list)
      })
      .catch(() => undefined) // keep the file copy
    return () => {
      alive = false
    }
  }, [])
  return managers
}

// ---- small helpers shared by every view --------------------------------------------------------------

export function managerName(managers: Manager[], id: string): string {
  return managers.find((m) => m.id === id)?.name ?? id
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
}

export function formatSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—'
  return `${seconds < 10 ? seconds.toFixed(2) : seconds.toFixed(1)} s`
}

export const MODE_LABEL: Record<RunMode, string> = { fog: 'Fog', sim: 'Simulator', replay: 'Replay' }


const STEP_LABEL: Record<StepId, string> = {
  keygen: 'Create the pension’s keys',
  encrypt: 'Encrypt each hedge fund’s list',
  send: 'Send the encrypted lists',
  compute: 'Compare the lists while encrypted',
  decrypt: 'Unlock the counts',
}

export function stepLabel(step: RunStep): string {
  return STEP_LABEL[step.id] ?? step.label
}

export function runFailureMessage(run: Run): string {
  const error = run.error ?? ''
  if (error.startsWith('Another run ')) return 'A check is already running. Wait for it to finish.'
  if (error.startsWith('No saved Fog run')) return 'There’s no saved Fog run to replay yet. Choose another mode.'
  if (error.includes('gave no result within')) return 'A step took too long. Try running the check again.'
  if (error.startsWith('missing program ')) return 'A tool needed for this check is missing. Ask whoever set up this app to check the installation.'
  return 'Try running the check again.'
}
