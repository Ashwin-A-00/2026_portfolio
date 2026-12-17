import Lenis from "lenis"
import { pinProgress } from "./scroll-math"

type FrameCallback = (time: number) => void
type DriveCallback = (p: number, rect: DOMRect, vh: number) => void

const subscribers = new Set<FrameCallback>()
let lenis: Lenis | null = null

/** Start once at app start. Returns a stop function. */
export function startScroll(): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (!reduced) {
    lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 1,
    })
  }

  let raf = 0
  const loop = (time: number) => {
    lenis?.raf(time)
    subscribers.forEach((fn) => fn(time))
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  return () => {
    cancelAnimationFrame(raf)
    lenis?.destroy()
    lenis = null
  }
}

export function onFrame(fn: FrameCallback): () => void {
  subscribers.add(fn)
  return () => {
    subscribers.delete(fn)
  }
}

/**
 * Run render(p) for one pinned section only while it is on screen
 * and only when its progress moved.
 */
export function drive(section: HTMLElement, render: DriveCallback): () => void {
  let last = -1
  return onFrame(() => {
    const { p, rect, vh } = pinProgress(section)
    if (rect.bottom < 0 || rect.top > vh) return
    if (Math.abs(p - last) < 0.00005) return
    last = p
    render(p, rect, vh)
  })
}

/** In-page links go through Lenis so they glide instead of jumping. */
export function scrollToTarget(hashOrY: string | number): void {
  const target =
    typeof hashOrY === "number" ? hashOrY : document.querySelector<HTMLElement>(hashOrY)
  if (target == null) return
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.6 })
  } else if (typeof target === "number") {
    window.scrollTo({ top: target })
  } else {
    target.scrollIntoView()
  }
}

/** Snap to an exact Y position, locking Lenis wheel momentum during the glide. */
export function snapTo(y: number, duration = 0.85): void {
  if (lenis) {
    lenis.scrollTo(y, { duration, lock: true })
  } else {
    window.scrollTo({ top: y, behavior: "smooth" })
  }
}
