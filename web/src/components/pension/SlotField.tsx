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
  ['rgba(232,236,255,0.12)', 0.52],
  ['rgba(232,236,255,0.6)', 0.7],
  ['#a9d5ff', 0.82],
  ['#a897ff', 0.93],
  ['#f5abdf', 1],
]
const IDLE = 'rgba(232,236,255,0.1)'

export function SlotField({
  seed, state, cols = 44, rows = 7, className,
}: { seed: string; state: SlotFieldState; cols?: number; rows?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0

    const draw = () => {
      const width = canvas.clientWidth
      if (width === 0) return
      const cell = width / cols
      const height = cell * rows
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)
      const random = mulberry32(hash(seed) + (state === 'working' ? frame * 7919 : 0))
      const r = cell * 0.34
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = random()
          ctx.fillStyle = state === 'idle' ? IDLE : SEALED.find(([, share]) => v <= share)![0]
          ctx.beginPath()
          ctx.arc(x * cell + cell / 2, y * cell + cell / 2, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    let timer = 0
    if (state === 'working' && !reduced) {
      timer = window.setInterval(() => {
        frame += 1
        draw()
      }, 95)
    }
    return () => {
      observer.disconnect()
      window.clearInterval(timer)
    }
  }, [seed, state, cols, rows])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={
        state === 'sealed'
          ? 'Encrypted file. Only the pension’s secret key can unlock it.'
          : state === 'working'
            ? 'The manager is encrypting the file.'
            : 'File is not encrypted yet.'
      }
      className={cn('block w-full', className)}
    />
  )
}
