// Motion helpers shared by the effects in fx.tsx and by the views.
import { useEffect, useRef } from 'react'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Sets --fx and --fy (0 to 100) on the element, easing toward the cursor, so a CSS background can
 * drift with the mouse. Returns the props to spread on the element.
 */
export function useFollowMouse<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const target = useRef({ x: 0.85, y: 0.3 })
  const pos = useRef({ x: 0.85, y: 0.3 })
  const raf = useRef(0)

  const loop = () => {
    const el = ref.current
    if (!el) return
    pos.current.x += (target.current.x - pos.current.x) * 0.08
    pos.current.y += (target.current.y - pos.current.y) * 0.08
    el.style.setProperty('--fx', `${(pos.current.x * 100).toFixed(2)}%`)
    el.style.setProperty('--fy', `${(pos.current.y * 100).toFixed(2)}%`)
    const still = Math.abs(target.current.x - pos.current.x) + Math.abs(target.current.y - pos.current.y) < 0.001
    raf.current = still ? 0 : requestAnimationFrame(loop)
  }
  const kick = () => {
    if (!raf.current) raf.current = requestAnimationFrame(loop)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return {
    ref,
    onPointerMove: (e: React.PointerEvent<T>) => {
      if (prefersReducedMotion()) return
      const r = e.currentTarget.getBoundingClientRect()
      target.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
      kick()
    },
    onPointerLeave: () => {
      target.current = { x: 0.85, y: 0.3 }
      kick()
    },
  }
}
