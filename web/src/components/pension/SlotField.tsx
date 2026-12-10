// A field of dots: one encrypted file as anyone without the key sees it. An encrypted file holds
// 32,768 slots; this draws a sample of them. The pattern is noise seeded from the file's fingerprint.
// It carries no information about the positions, by construction: it never reads them.
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

export type SlotFieldState = 'idle' | 'working' | 'sealed'

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// colour, cumulative share
const SEALED: [string, number][] = [
  ['rgba(245,245,243,0.12)', 0.52],
  ['rgba(245,245,243,0.55)', 0.7],
  ['#bdbdba', 0.82],
  ['#dededb', 0.93],
  ['#ffffff', 1],
]
const IDLE = 'rgba(245,245,243,0.1)'

/** How many slots an encrypted file holds. Each drawn dot stands for an equal share of them. */
const FILE_SLOTS = 32768

export function SlotField({
  seed, state, cols = 44, rows = 7, className, highlightSlot = null,
}: {
  seed: string
  state: SlotFieldState
  cols?: number
  rows?: number
  className?: string
  /** A stock ID (slot in the file) to light up, for the manager hovering its own position. */
  highlightSlot?: number | null
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  // where the cursor is over the field, in canvas pixels; null when it is elsewhere
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lit = highlightSlot === null ? -1 : Math.min(cols * rows - 1, Math.floor((highlightSlot / FILE_SLOTS) * cols * rows))
    let raf = 0
    let width = 0
    let cell = 0

    const size = () => {
      width = canvas.clientWidth
      if (width === 0) return
      cell = width / cols
      const height = cell * rows
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.height = `${height}px`
    }

    const draw = (now: number) => {
      if (width === 0) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, cell * rows)
      const frame = state === 'working' && !reduced ? Math.floor(now / 95) : 0
      const random = mulberry32(hash(seed) + frame * 7919)
      const r = cell * 0.34
      const p = reduced ? null : pointer.current
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = random()
          const cx = x * cell + cell / 2
          const cy = y * cell + cell / 2
          // a ripple that spreads out from the cursor and fades with distance
          let wave = 0
          if (p) {
            const d = Math.hypot(cx - p.x, cy - p.y) / cell
            wave = Math.exp(-d / 3.2) * (0.55 + 0.45 * Math.sin(d * 1.3 - now * 0.007))
          }
          ctx.fillStyle = state === 'idle' ? IDLE : SEALED.find(([, share]) => v <= share)![0]
          ctx.beginPath()
          ctx.arc(cx, cy, r * (1 + 0.75 * wave), 0, Math.PI * 2)
          ctx.fill()
          if (wave > 0.05) {
            ctx.fillStyle = `rgba(255,255,255,${(0.45 * wave).toFixed(3)})`
            ctx.fill()
          }
        }
      }
      if (lit >= 0) {
        const cx = (lit % cols) * cell + cell / 2
        const cy = Math.floor(lit / cols) * cell + cell / 2
        const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now * 0.006)
        ctx.save()
        ctx.shadowColor = '#ffffff'
        ctx.shadowBlur = cell * (1.2 + pulse)
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        ctx.strokeStyle = `rgba(255,255,255,${(0.9 - 0.6 * pulse).toFixed(3)})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(cx, cy, r * (2.4 + 1.6 * pulse), 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    // Animate only while something moves: the cursor is over the field, a slot is lit, or it is encrypting.
    const animating = () => !reduced && (pointer.current !== null || lit >= 0 || state === 'working')
    const loop = (now: number) => {
      draw(now)
      raf = animating() ? requestAnimationFrame(loop) : 0
    }
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(loop)
    }

    size()
    draw(performance.now())
    wake.current()
    const observer = new ResizeObserver(() => {
      size()
      draw(performance.now())
    })
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      wake.current = () => {}
    }
  }, [seed, state, cols, rows, highlightSlot])

  return (
    <canvas
      ref={ref}
      role="img"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        pointer.current = { x: e.clientX - box.left, y: e.clientY - box.top }
        wake.current()
      }}
      onPointerLeave={() => {
        pointer.current = null
        wake.current()
      }}
      aria-label={
        state === 'sealed'
          ? 'Encrypted file. Only the pension’s secret key can unlock it.'
          : state === 'working'
            ? 'The hedge fund is encrypting the file.'
            : 'File is not encrypted yet.'
      }
      className={cn('block w-full', className)}
    />
  )
}
