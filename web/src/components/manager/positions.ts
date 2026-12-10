// Reading one manager's own positions. Only the manager view imports this: the pension view never
// touches positions. data/managers.json names the fields label, security and value_usd.
import type { Position } from '@/lib/run'

const text = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null)

export function positionLabel(p: Position): string {
  return text(p.label) ?? p.name ?? p.ticker ?? text(p.security) ?? '—'
}

export function positionSecurity(p: Position): string {
  return text(p.security) ?? ''
}

export function positionValue(p: Position): number | null {
  return typeof p.value_usd === 'number' ? p.value_usd : null
}

/** Money in billions with one decimal, per STYLE.md. Millions under $1B. */
export function formatUsd(usd: number | null): string {
  if (usd === null) return '—'
  if (usd >= 1e9) return `$${(usd / 1e9).toFixed(1)}B`
  return `$${Math.round(usd / 1e6)}M`
}
