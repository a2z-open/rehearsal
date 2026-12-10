// Small interactive effects shared by every view: 3D tilt with glare, depth layers inside a tilted
// card, numbers that count up, sections that rise in on scroll, a glow that follows the mouse, and
// text that scrambles while it is being encrypted. Every effect turns itself off for people who ask
// for reduced motion.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { prefersReducedMotion } from './motion'

/**
 * A card that tilts toward the cursor in 3D, with a soft light that follows the mouse.
 * Put <Depth> inside it to lift parts of the card off its surface.
 */
export function Tilt({
  children, className, max = 8, glare = true, style, ...rest
}: { children: ReactNode; className?: string; max?: number; glare?: boolean } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  const set = (rx: number, ry: number, gx: number, gy: number, on: number) => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', `${rx}deg`)
    el.style.setProperty('--ry', `${ry}deg`)
    el.style.setProperty('--gx', `${gx}%`)
    el.style.setProperty('--gy', `${gy}%`)
    el.style.setProperty('--glare', String(on))
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || e.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => set((0.5 - py) * max * 2, (px - 0.5) * max * 2, px * 100, py * 100, 1))
  }
  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current)
    set(0, 0, 50, 50, 0)
  }

  return (
    <div
      {...rest}
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ ...style, ['--rx' as string]: '0deg', ['--ry' as string]: '0deg' } as CSSProperties}
      className={cn('tilt relative', className)}
    >
      {children}
      {glare && <span aria-hidden="true" className="tilt-glare" />}
    </div>
  )
}

/** A layer inside a <Tilt> card, lifted toward the viewer by `z` pixels so it moves against the card. */
export function Depth({ z = 24, className, children }: { z?: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn('[transform-style:preserve-3d]', className)} style={{ transform: `translateZ(${z}px)` }}>
      {children}
    </div>
  )
}

/** Calls back once when the element first scrolls into view. */
function useInView<T extends Element>(onEnter: () => void) {
  const ref = useRef<T>(null)
  const cb = useRef(onEnter)
  useEffect(() => {
    cb.current = onEnter
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          cb.current()
          io.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** A number that counts up from zero the first time it scrolls into view, and again when it changes. */
export function CountUp({
  value, decimals = 0, suffix = '', duration = 900, className,
}: { value: number; decimals?: number; suffix?: string; duration?: number; className?: string }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0))
  const [seen, setSeen] = useState(false)
  const ref = useInView<HTMLSpanElement>(() => setSeen(true))

  useEffect(() => {
    if (!seen || prefersReducedMotion()) return
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(value * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, value, duration])

  return (
    <span ref={ref} className={className} aria-label={`${value.toFixed(decimals)}${suffix}`}>
      <span aria-hidden="true">{(prefersReducedMotion() ? value : shown).toFixed(decimals)}{suffix}</span>
    </span>
  )
}

/** Fades and rises in the first time it scrolls into view. `delay` staggers siblings, in ms. */
export function Reveal({
  children, delay = 0, className, as: Tag = 'div',
}: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'section' | 'li' }) {
  const [shown, setShown] = useState(() => prefersReducedMotion())
  const ref = useInView<HTMLDivElement>(() => setShown(true))
  return (
    <Tag
      ref={ref as never}
      data-shown={shown || undefined}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn('reveal', className)}
    >
      {children}
    </Tag>
  )
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@*+=/<>'

/**
 * Text that scrambles into random characters while `active`, then settles back left to right.
 * It scrambles for at least `minMs` even if `active` is brief, so a fast step is still visible.
 * A change of `burst` starts one scramble too, for steps too quick to be seen as active.
 */
export function Scramble({
  text, active, burst = 0, minMs = 1100,
}: { text: string; active: boolean; burst?: number; minMs?: number }) {
  // the scrambled text while it is scrambling; null shows the real text
  const [out, setOut] = useState<string | null>(null)
  const started = useRef<number | null>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    if ((active || burst > 0) && started.current === null) started.current = performance.now()
    if (started.current === null) return
    let raf = 0
    let settleFrom: number | null = null
    const tick = (now: number) => {
      const elapsed = now - (started.current ?? now)
      if (!active && elapsed >= minMs && settleFrom === null) settleFrom = now
      const settled = settleFrom === null ? 0 : Math.floor(((now - settleFrom) / 450) * text.length)
      if (settled >= text.length) {
        setOut(null)
        started.current = null
        return
      }
      setOut(
        text
          .split('')
          .map((ch, i) => (i < settled || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      )
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, burst, text, minMs])

  return (
    <span aria-label={text}>
      <span aria-hidden="true">{out ?? text}</span>
    </span>
  )
}
