import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactElement } from "react"
import { createPortal } from "react-dom"
import { scrollToTarget } from "../lib/scroll-engine"

export type RibbonWork = {
  id: string
  src: string
  title: string
  kind?: string
  tag?: string
  hook?: string
  what?: string
  role?: string
  stack?: readonly string[]
  links?: readonly { label: string; href: string }[]
  receiptHref?: string
}

type RibbonLink = { label: string; href: string }
type RibbonCta = { label: string; href: string }

export interface ProjectsRibbonProps {
  height?: string
  screens?: number
  greeting: string
  name: string
  portrait?: string
  portraitAlt?: string
  projects: RibbonWork[]
  brand: string
  links: readonly RibbonLink[]
  cta?: RibbonCta
  count: string
  bio: string
  scrollHint?: string
  navLabel: string
  background: string
  foreground: string
  autoPlay?: boolean
  fontHref?: string | null
  className?: string
}

const PHASE = {
  bio: [0, 0.06],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.53, 0.63],
  gridStagger: 0.026,
  gridScroll: [0.76, 0.88],
  exit: [0.88, 1],
  exitStagger: 0.012,
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
}
const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 }
const AUTO = { play: 10000, hold: 2400, rewind: 3400, rest: 1600 }
const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const segment = (progress: number, start: number, end: number) => clamp01((progress - start) / (end - start))
const easeInOut = (value: number) => value < 0.5 ? 4 * value ** 3 : 1 - ((-2 * value + 2) ** 3) / 2
const easeOut = (value: number) => 1 - (1 - value) ** 3
const easeIn = (value: number) => value ** 3
const easeSine = (value: number) => 0.5 - 0.5 * Math.cos(Math.PI * value)
const pixels = (value: number) => `${value.toFixed(2)}px`

function helix(progress: number) {
  const t = segment(progress, PHASE.helix[0], PHASE.helix[1])
  return { rise: easeSine(t) * 0.35 + t * 0.65, spin: -0.85 * Math.PI + t * 2.1 * Math.PI, t }
}

function autoProgress(milliseconds: number) {
  const cycle = AUTO.play + AUTO.hold + AUTO.rewind + AUTO.rest
  const time = ((milliseconds % cycle) + cycle) % cycle
  if (time < AUTO.play) return easeSine(time / AUTO.play)
  if (time < AUTO.play + AUTO.hold) return 1
  if (time < AUTO.play + AUTO.hold + AUTO.rewind) return 1 - easeSine((time - AUTO.play - AUTO.hold) / AUTO.rewind)
  return 0
}

const CSS = [
  ".pr-root{position:relative;width:100%;isolation:isolate}",
  ".pr-stage{position:sticky;top:0;width:100%;overflow:hidden;color:var(--pr-fg);background:var(--pr-bg);--pr-g:clamp(16px,2.2vw,32px);font-family:var(--caption)}",
  ".pr-view{position:absolute;inset:0;perspective-origin:50% 50%}",
  ".pr-scene,.pr-screw,.pr-group{position:absolute;width:0;height:0;transform-style:preserve-3d}",
  ".pr-scene{left:50%;top:50%}.pr-screw,.pr-group{left:0;top:0}",
  ".pr-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden}",
  ".pr-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:var(--pr-display);font-weight:500;line-height:1}",
  ".pr-char{display:inline-block}",
  ".pr-port{position:absolute;left:0;top:0;overflow:hidden;background:var(--ink)}",
  ".pr-port img{width:100%;height:100%;object-fit:cover}",
  ".pr-nav{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(var(--pr-g)*.7) var(--pr-g);background:var(--pr-bg);font-size:12px;line-height:1.2}",
  ".pr-nav a{color:inherit;text-decoration:none}",
  ".pr-nav a:hover{opacity:.68}",
  ".pr-links{position:absolute;left:50%;display:flex;gap:.7em;transform:translateX(-50%);white-space:nowrap}",
  ".pr-links span{opacity:.6}",
  ".pr-japan{display:none}",
  ".pr-foot{position:absolute;left:0;right:0;bottom:0;z-index:4;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:var(--pr-g)}",
  ".pr-bio{margin:0;max-width:28em;font-family:var(--body);font-size:clamp(14px,1.3vw,19px);line-height:1.28}",
  ".pr-hint,.pr-count{font-size:12px;line-height:1.2}",
  ".pr-count{position:absolute;left:0;top:0;z-index:3;white-space:nowrap}",
  ".pr-grid{position:absolute;inset:0;z-index:5;pointer-events:none}",
  ".pr-card{position:absolute;left:0;top:0;opacity:0;color:inherit;text-decoration:none;pointer-events:auto}",
  ".pr-card-img{position:relative;overflow:hidden;background:var(--paper)}",
  ".pr-card-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}",
  ".pr-card{--e:cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column;cursor:pointer}",
  ".pr-media{position:relative;flex:none}",
  ".pr-card-img img{transition:transform 700ms var(--e),filter 700ms var(--e)}",
  ".pr-cap p{margin:0}",
  ".pr-kind{font-family:var(--caption);font-size:10.5px;letter-spacing:.05em;color:var(--blue)}",
  "html[data-theme=dark] .pr-kind{color:var(--accent)}",
  ".pr-name{font-family:var(--display);font-size:18px;line-height:1.1;color:var(--ink)}",
  ".pr-hook,.pr-what{font-family:var(--body);color:var(--ink)}",
  ".pr-hook{font-family:var(--display);font-style:italic;font-weight:500;font-size:clamp(15px,1.3vw,18px);line-height:1.22}",
  ".pr-what{font-size:clamp(12.5px,1vw,13.5px);line-height:1.45;color:color-mix(in srgb,var(--ink) 88%,transparent)}",
  ".pr-role{font-family:var(--caption);font-size:11px;line-height:1.35;color:color-mix(in srgb,var(--ink) 84%,transparent)}",
  ".pr-role span{display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.1em;color:color-mix(in srgb,var(--ink) 72%,transparent);margin-bottom:2px}",
  ".pr-stack{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none}",
  ".pr-stack li{padding:3px 7px;border:1px solid color-mix(in srgb,var(--ink) 32%,transparent);background:color-mix(in srgb,var(--paper) 86%,transparent);font-family:var(--caption);font-size:10.5px;line-height:1.2;color:var(--ink)}",
  ".pr-out{display:flex;flex-wrap:wrap;gap:8px;padding-top:2px}",
  ".pr-out a{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;background:var(--blue);border:1px solid var(--blue);font-family:var(--caption);font-size:11px;letter-spacing:.03em;color:var(--on-blue);text-decoration:none;transition:opacity 180ms ease}",
  ".pr-out a:hover{opacity:.84}",
  ".pr-card:focus-visible,.pr-out a:focus-visible,.pr-close:focus-visible{outline:2px solid var(--blue);outline-offset:3px}",
  ".pr-cap{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:10px 0 0;color:var(--ink);font-size:11px;line-height:1.35}",
  ".pr-over{position:absolute;inset:0;z-index:2;box-sizing:border-box;overflow:hidden;background:var(--paper);border:1px solid color-mix(in srgb,var(--ink) 28%,transparent);opacity:0;visibility:hidden;pointer-events:none;transition:opacity 350ms var(--e),visibility 0s linear 350ms}",
  ".pr-over::after{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,color-mix(in srgb,var(--paper) 82%,transparent) 0%,color-mix(in srgb,var(--paper) 92%,transparent) 100%)}",
  ".pr-dots{position:absolute;inset:0;width:100%;height:100%;display:block;color:var(--ink);image-rendering:pixelated;opacity:.22}",
  "html[data-theme=dark] .pr-dots{opacity:.18}",
  ".pr-rows{position:relative;z-index:1;box-sizing:border-box;height:100%;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;gap:7px;padding:clamp(10px,1.2vw,16px);overflow:auto;scrollbar-width:none}",
  ".pr-rows::-webkit-scrollbar{display:none}",
  ".pr-rows p{margin:0;max-width:100%}",
  ".pr-over-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding-bottom:5px;border-bottom:1px solid color-mix(in srgb,var(--ink) 20%,transparent)}",
  ".pr-over-title{font-family:var(--display);font-size:clamp(15px,1.35vw,19px);line-height:1.1;color:var(--ink)}",
  ".pr-over-kind{font-family:var(--caption);font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:color-mix(in srgb,var(--ink) 78%,transparent);white-space:nowrap}",
  ".pr-close{display:none;margin-left:auto;padding:2px 7px;border:1px solid color-mix(in srgb,var(--ink) 32%,transparent);background:transparent;color:var(--ink);font-family:var(--caption);font-size:12px;line-height:1.2;cursor:pointer}",
  ".pr-rows>*{opacity:0;transform:translateY(8px);transition:opacity 150ms ease,transform 150ms ease}",
  "@media(hover:hover){.pr-card:hover,.pr-card:focus-within{z-index:6}.pr-card:hover .pr-card-img img{transform:scale(1.04)}.pr-card:hover .pr-over,.pr-card:focus-within .pr-over{opacity:1;visibility:visible;pointer-events:auto;transition:opacity 350ms var(--e),visibility 0s}.pr-card:hover .pr-rows>*,.pr-card:focus-within .pr-rows>*{opacity:1;transform:none;transition:opacity 500ms var(--e) calc(120ms + var(--i) * 70ms),transform 500ms var(--e) calc(120ms + var(--i) * 70ms)}}",
  ".pr-card.is-open{z-index:20}.pr-card.is-open .pr-card-img img{transform:scale(1.04)}.pr-card.is-open .pr-over{opacity:1;visibility:visible;pointer-events:auto;transition:opacity 350ms var(--e),visibility 0s}.pr-card.is-open .pr-rows>*{opacity:1;transform:none;transition:opacity 500ms var(--e) calc(120ms + var(--i) * 70ms),transform 500ms var(--e) calc(120ms + var(--i) * 70ms)}",
  "@media(max-width:719px){.pr-sheet-layer{position:fixed;inset:0;z-index:50;background:rgba(12,11,10,.28)}.pr-over--sheet{position:fixed;top:auto;left:0;right:0;bottom:0;max-height:70svh;overflow:auto;padding:20px;background:var(--paper);color:var(--ink);border:0;border-top:1px solid currentColor;z-index:50;opacity:1;visibility:visible;pointer-events:auto}.pr-over--sheet .pr-over-head{align-items:center;white-space:normal}.pr-over--sheet .pr-over-kind,.pr-hint{white-space:normal}.pr-over--sheet .pr-close{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:0 0 44px;padding:0;font-size:18px}.pr-over--sheet .pr-rows{height:auto;padding:0;overflow:visible;gap:10px}.pr-over--sheet .pr-rows>*{opacity:1;transform:none}}",
  ".pr-root[data-ready=true] .pr-char{animation:pr-rise .7s cubic-bezier(.16,1,.3,1) both}",
  ".pr-root[data-ready=true] .pr-port{animation:pr-port .8s cubic-bezier(.16,1,.3,1) .32s both}",
  ".pr-root[data-ready=true] .pr-fade{animation:pr-fade .7s ease-out .55s both}",
  ".pr-root:not([data-ready=true]) .pr-view,.pr-root:not([data-ready=true]) .pr-count,.pr-root:not([data-ready=true]) .pr-fade{visibility:hidden}",
  "@keyframes pr-rise{from{transform:translateY(60%);opacity:0}to{transform:none;opacity:1}}",
  "@keyframes pr-port{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}",
  "@keyframes pr-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@media(max-width:719px){.pr-links{display:none}.pr-foot{flex-wrap:wrap;align-items:flex-start}.pr-bio{max-width:21em}.pr-japan{display:inline-flex;align-items:center;color:inherit;text-decoration:none;font-size:12px;line-height:1.2;white-space:nowrap}.pr-japan:hover{opacity:.68}}",
  "@media(prefers-reduced-motion:reduce){.pr-root[data-ready=true] .pr-char,.pr-root[data-ready=true] .pr-port,.pr-root[data-ready=true] .pr-fade{animation:none}.pr-card,.pr-card *{transition-duration:1ms!important;transition-delay:0s!important}.pr-rows>*,.pr-card-img img{transform:none!important}}",
].join("")

const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
]

function DotField({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !src) return
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return
    const W = 176
    const H = 117
    canvas.width = W
    canvas.height = H
    let tone: Float32Array | null = null
    const paint = () => {
      if (!tone) return
      const parts = (getComputedStyle(canvas).color.match(/\d+(\.\d+)?/g) ?? ["20", "17", "15"]).map(Number)
      const frame = ctx.createImageData(W, H)
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const index = y * W + x
          const threshold = (BAYER_8[(y & 7) * 8 + (x & 7)] + 0.5) / 64
          if (tone[index] < threshold) {
            frame.data[index * 4] = parts[0]
            frame.data[index * 4 + 1] = parts[1]
            frame.data[index * 4 + 2] = parts[2]
            frame.data[index * 4 + 3] = 240
          }
        }
      }
      ctx.putImageData(frame, 0, 0)
    }
    const image = new Image()
    image.decoding = "async"
    image.onload = () => {
      const ratio = W / H
      const naturalRatio = image.naturalWidth / Math.max(1, image.naturalHeight)
      const sw = naturalRatio > ratio ? image.naturalHeight * ratio : image.naturalWidth
      const sh = naturalRatio > ratio ? image.naturalHeight : image.naturalWidth / ratio
      ctx.clearRect(0, 0, W, H)
      ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H)
      const data = ctx.getImageData(0, 0, W, H).data
      const next = new Float32Array(W * H)
      for (let index = 0; index < W * H; index++) {
        const luminance = data[index * 4 + 3] < 32 ? 1 : (0.299 * data[index * 4] + 0.587 * data[index * 4 + 1] + 0.114 * data[index * 4 + 2]) / 255
        next[index] = Math.min(1, Math.max(0, (luminance - 0.5) * 1.35 + 0.5))
      }
      tone = next
      ctx.clearRect(0, 0, W, H)
      paint()
    }
    image.src = src
    const observer = new MutationObserver(paint)
    const filter = { attributes: true, attributeFilter: ["class", "data-theme"] }
    observer.observe(document.documentElement, filter)
    observer.observe(document.body, filter)
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    query.addEventListener("change", paint)
    return () => {
      observer.disconnect()
      query.removeEventListener("change", paint)
    }
  }, [src])
  return <canvas ref={ref} className="pr-dots" aria-hidden="true" />
}

function overlayItems(work: RibbonWork, onClose?: () => void) {
  const tagLine = [work.kind, work.tag].filter(Boolean).join(" · ")
  const items: { key: string; node: ReactElement }[] = []
  const push = (key: string, node: ReactElement) => items.push({ key, node })
  if (work.title || tagLine) {
    push(
      "head",
      <div className="pr-over-head">
        {work.title ? <span className="pr-over-title">{work.title}</span> : null}
        {tagLine ? <span className="pr-over-kind">{tagLine}</span> : null}
        <button
          type="button"
          className="pr-close"
          aria-label={`Close ${work.title}`}
          onClick={(event) => {
            event.stopPropagation()
            if (onClose) onClose()
            else event.currentTarget.closest(".pr-card")?.classList.remove("is-open")
          }}
        >
          ×
        </button>
      </div>,
    )
  }
  if (work.hook) push("hook", <p className="pr-hook">{work.hook}</p>)
  if (work.what) push("what", <p className="pr-what">{work.what}</p>)
  if (work.role) push("role", <p className="pr-role"><span>Role</span>{work.role}</p>)
  if (work.stack?.length) push("stack", <ul className="pr-stack">{work.stack.map((item) => <li key={item}>{item}</li>)}</ul>)
  if (work.links?.length) push("links", <div className="pr-out">{work.links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}</div>)
  return items
}

function WorkOverlay({ work, sheet = false, onClose }: { work: RibbonWork; sheet?: boolean; onClose?: () => void }) {
  return (
    <div
      className={`pr-over${sheet ? " pr-over--sheet" : ""}`}
      role={sheet ? "dialog" : undefined}
      aria-modal={sheet ? true : undefined}
      aria-label={sheet ? `${work.title} details` : undefined}
    >
      <DotField src={work.src} />
      <div className="pr-rows">
        {overlayItems(work, onClose).map((row, index) => (
          <div key={row.key} className="pr-row" style={{ "--i": index } as CSSProperties}>{row.node}</div>
        ))}
      </div>
    </div>
  )
}

export function ProjectsRibbon({
  height = "100svh",
  screens = 3,
  greeting,
  name,
  portrait,
  portraitAlt,
  projects,
  brand,
  links,
  cta,
  count,
  bio,
  scrollHint = "Scroll to explore",
  navLabel,
  background,
  foreground,
  autoPlay = false,
  fontHref = null,
  className = "",
}: ProjectsRibbonProps) {
  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<HTMLDivElement>(null)
  const screwRef = useRef<HTMLDivElement>(null)
  const firstLineRef = useRef<HTMLDivElement>(null)
  const secondLineRef = useRef<HTMLDivElement>(null)
  const portraitRef = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 719px)").matches : false,
  )
  const [openSheet, setOpenSheet] = useState<number | null>(null)
  const tiles = projects.slice(0, 6)
  const ribbon = projects.length
    ? Array.from({ length: Math.min(12, Math.max(12, projects.length)) }, (_, index) => projects[index % projects.length]).reverse()
    : []

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener("change", update)
    let active = true
    const ready = () => active && setReady(true)
    const timeout = window.setTimeout(ready, 2500)
    document.fonts.ready.then(ready)
    return () => {
      active = false
      query.removeEventListener("change", update)
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    const query = window.matchMedia("(max-width: 719px)")
    const update = () => {
      setMobile(query.matches)
      if (!query.matches) setOpenSheet(null)
    }
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      grid.querySelectorAll<HTMLElement>(".pr-card.is-open").forEach((card) => {
        if (!card.contains(target)) card.classList.remove("is-open")
      })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpenSheet(null)
      grid.querySelectorAll<HTMLElement>(".pr-card.is-open").forEach((card) => card.classList.remove("is-open"))
      const active = document.activeElement
      if (active instanceof HTMLElement && active.closest(".pr-card")) active.blur()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [])

  const onCardClick = (event: ReactMouseEvent<HTMLElement>, index: number) => {
    const target = event.target
    if (target instanceof Element && target.closest("a, button.pr-close")) return
    if (mobile || window.matchMedia("(max-width: 719px)").matches) {
      setOpenSheet((current) => (current === index ? null : index))
      return
    }
    const card = event.currentTarget
    const willOpen = !card.classList.contains("is-open")
    gridRef.current?.querySelectorAll(".pr-card.is-open").forEach((el) => el.classList.remove("is-open"))
    if (willOpen) card.classList.add("is-open")
    else card.blur()
  }

  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const view = viewRef.current
    const group = groupRef.current
    const screw = screwRef.current
    const firstLine = firstLineRef.current
    const secondLine = secondLineRef.current
    const portraitElement = portraitRef.current
    const countElement = countRef.current
    const foot = footRef.current
    const grid = gridRef.current
    if (!ready || !root || !stage || !view || !group || !screw || !firstLine || !secondLine || !countElement || !foot || !grid) return

    const slices = Array.from(screw.children) as HTMLDivElement[]
    const cards = Array.from(grid.children) as HTMLElement[]
    const cardParts = cards.map((card) => ({
      card,
      image: card.querySelector<HTMLElement>(".pr-card-img"),
      caption: card.querySelector<HTMLElement>(".pr-cap"),
    }))
    const widthCache = { width: 0, height: 0, stageHeight: 0, radius: 0, cardWidth: 0, cardHeight: 0, pitch: 0, delta: 0, perspective: 0, headZ: 0, firstX: 0, secondX: 0, columns: 3, tileWidth: 0, tileHeight: 0, gapX: 0, slots: [] as Array<{ x: number; y: number }>, gridHeight: 0, gridTop: 0, gutter: 0 }
    const sliceCount = HELIX.slices
    const fontMetrics = document.createElement("canvas").getContext("2d")
    let visible = false
    let raf = 0
    let current = 0
    let goal = 0
    let last = performance.now()
    const began = last
    const shade = new Float32Array(slices.length).fill(-1)

    const layout = () => {
      const width = stage.clientWidth
      const height = stage.clientHeight
      if (!width || !height) return
      const mobile = width < 720
      const gutter = parseFloat(getComputedStyle(foot).paddingLeft) || 24
      widthCache.width = width
      widthCache.height = height
      widthCache.stageHeight = stage.offsetHeight
      widthCache.gutter = gutter

      const unit = Math.max(Math.min(width, height * 1.6), height * 0.62)
      widthCache.cardWidth = unit * 0.4
      widthCache.cardHeight = widthCache.cardWidth / 1.5
      widthCache.delta = (Math.PI * 2) / HELIX.perTurn
      widthCache.radius = widthCache.cardWidth / widthCache.delta
      widthCache.pitch = widthCache.cardHeight * HELIX.pitch
      widthCache.perspective = unit * 1.05
      view.style.perspective = pixels(widthCache.perspective)
      const sliceWidth = 2 * widthCache.radius * Math.sin(widthCache.delta / sliceCount / 2)
      const rise = (widthCache.pitch * (widthCache.delta / sliceCount)) / (Math.PI * 2)
      const skew = (Math.atan2(rise, sliceWidth) * 180) / Math.PI

      for (let index = 0; index < slices.length; index++) {
        const back = index % 2
        const turn = Math.floor(index / (2 * sliceCount))
        const segmentIndex = Math.floor(index / 2) % sliceCount
        const angle = turn * widthCache.delta + (segmentIndex + 0.5) * (widthCache.delta / sliceCount)
        const y = -(widthCache.pitch * angle) / (Math.PI * 2)
        const slice = slices[index]
        slice.style.width = pixels(sliceWidth + 2)
        slice.style.height = pixels(widthCache.cardHeight)
        slice.style.backgroundSize = `${pixels(sliceWidth * sliceCount)} ${pixels(widthCache.cardHeight)}`
        slice.style.backgroundPosition = `${pixels(1 - (back ? sliceCount - 1 - segmentIndex : segmentIndex) * sliceWidth)} 0px`
        slice.style.transform = `rotateY(${(angle * 180 / Math.PI).toFixed(3)}deg) translate3d(${pixels(-sliceWidth / 2 - 1)},${pixels(y - widthCache.cardHeight / 2 + rise / 2)},${pixels(widthCache.radius)}) skewY(${-skew.toFixed(3)}deg)${back ? ` translateX(${pixels(sliceWidth + 2)}) rotateY(180deg)` : ""}`
      }

      const z = -widthCache.radius * 0.45
      widthCache.headZ = z
      const perspectiveScale = widthCache.perspective / (widthCache.perspective - z)
      firstLine.style.fontSize = "100px"
      secondLine.style.fontSize = "100px"
      const firstWidth = firstLine.offsetWidth
      const secondWidth = secondLine.offsetWidth
      const lead = firstLine.querySelector<HTMLElement>("[data-lead]")
      const secondOffset = lead ? lead.offsetWidth / 100 : 0.5
      const textContext = fontMetrics
      if (textContext) {
        textContext.font = getComputedStyle(firstLine).font
      }
      const textMetrics = textContext?.measureText("Hg")
      const cap = textMetrics?.actualBoundingBoxAscent ? textMetrics.actualBoundingBoxAscent / 100 : 0.82
      const baseline = textMetrics?.fontBoundingBoxAscent ? textMetrics.fontBoundingBoxAscent / 100 : 0.9
      const portraitWidth = portraitElement ? cap * 0.8 : 0
      const lineGap = portraitElement ? 0.06 : 0
      const baselineGap = cap * 0.1
      const blockWidth = Math.max(firstWidth / 100 + lineGap + portraitWidth, secondOffset + secondWidth / 100)
      const blockHeight = cap * 2 + baselineGap
      const fit = Math.min((mobile ? 0.9 : 0.8) * width / blockWidth, (mobile ? 0.36 : 0.47) * height / blockHeight)
      const capHeight = cap * fit
      const left = -(blockWidth * fit) / 2 + (mobile ? 0 : width * 0.015)
      const top = height * (mobile ? -0.08 : -0.06) - (blockHeight * fit) / 2
      const place = (element: HTMLElement, x: number, capTop: number) => {
        element.style.fontSize = pixels(fit / perspectiveScale)
        element.dataset.x = String(x / perspectiveScale)
        element.dataset.y = String((capTop - baseline * fit + capHeight) / perspectiveScale)
      }
      place(firstLine, left, top)
      place(secondLine, left + secondOffset * fit, top + capHeight + baselineGap * fit)
      widthCache.firstX = left
      widthCache.secondX = left + secondOffset * fit
      if (portraitElement) {
        portraitElement.style.width = pixels(portraitWidth * fit / perspectiveScale)
        portraitElement.style.height = pixels(capHeight / perspectiveScale)
        portraitElement.dataset.x = String((left + (firstWidth / 100 + lineGap) * fit) / perspectiveScale)
        portraitElement.dataset.y = String(top / perspectiveScale)
      }
      const countHeight = countElement.offsetHeight
      const secondBaseline = top + capHeight * 2 + baselineGap * fit
      countElement.style.left = pixels(width / 2 + left)
      countElement.style.top = pixels(height / 2 + secondBaseline + (mobile ? 22 : -countHeight))

      const columns = mobile ? 2 : 3
      const gapX = mobile ? 12 : Math.round(gutter * 0.9)
      const gapY = mobile ? 22 : Math.round(gutter * 1.2)
      const navHeight = stage.querySelector<HTMLElement>(".pr-nav")?.offsetHeight ?? 36
      widthCache.columns = columns
      const tileWidth = (width - 2 * gutter - (columns - 1) * gapX) / columns
      const tileHeight = tileWidth / 1.5
      widthCache.tileWidth = tileWidth
      widthCache.tileHeight = tileHeight
      widthCache.gapX = gapX
      let capBlock = 22
      cardParts.forEach(({ card, image, caption }) => {
        if (!image) return
        image.style.width = pixels(tileWidth)
        image.style.height = pixels(tileHeight)
        card.style.width = pixels(tileWidth)
        if (caption) capBlock = Math.max(capBlock, caption.offsetHeight)
      })
      const rows = Math.ceil(tiles.length / columns)
      widthCache.gridHeight = rows * (tileHeight + capBlock) + (rows - 1) * gapY
      widthCache.gridTop = navHeight + (mobile ? 12 : gutter * 0.6)
      widthCache.slots = tiles.map((_, index) => ({
        x: gutter + (index % columns) * (tileWidth + gapX),
        y: Math.floor(index / columns) * (tileHeight + capBlock + gapY),
      }))
      draw(true)
    }

    const draw = (force = false) => {
      const progress = current
      const { width, height } = widthCache
      if (!width) return
      const calm = reduced
      const headlineT = easeInOut(segment(progress, PHASE.split[0], PHASE.split[1]))
      const calmOut = calm ? 1 - segment(progress, PHASE.calmOut[0], PHASE.calmOut[1]) : 1
      const shift = width * 0.95
      const perspectiveScale = widthCache.perspective / (widthCache.perspective - widthCache.headZ)
      const setHeadline = (element: HTMLElement, displacement: number) => {
        const x = Number(element.dataset.x) + displacement / perspectiveScale
        const y = Number(element.dataset.y)
        element.style.transform = `translate3d(${pixels(x)},${pixels(y)},${pixels(widthCache.headZ)})`
        element.style.opacity = calm ? String(calmOut) : headlineT >= 1 ? "0" : "1"
      }
      setHeadline(firstLine, calm ? 0 : headlineT * shift)
      if (portraitElement) setHeadline(portraitElement, calm ? 0 : headlineT * shift)
      setHeadline(secondLine, calm ? 0 : -headlineT * shift)
      const bioProgress = calm ? 1 - calmOut : segment(progress, PHASE.bio[0], PHASE.bio[1])
      foot.style.opacity = String(1 - bioProgress)
      foot.style.transform = `translateY(${pixels(bioProgress * 40)})`
      const countProgress = calm ? 1 - calmOut : segment(progress, PHASE.split[0], PHASE.split[0] + 0.08)
      countElement.style.opacity = String(1 - countProgress)
      countElement.style.transform = `translateX(${pixels(-countProgress * 30)})`

      const motionProgress = calm ? 0.35 : progress
      const helixPose = helix(motionProgress)
      if (!calm && helixPose.t > 0 && helixPose.t < 1) {
        group.style.visibility = "visible"
        group.style.opacity = "1"
        const span = (widthCache.pitch * ((ribbon.length - 1) * widthCache.delta)) / (Math.PI * 2)
        const reach = height / 2 + span / 2 + widthCache.cardHeight * 1.6
        const rise = reach - helixPose.rise * 2 * reach
        const turnY = -(widthCache.pitch * helixPose.spin) / (Math.PI * 2)
        const centre = -(span / 2) + turnY
        group.style.transform = `translate3d(${pixels(-width * 0.04)},${pixels(rise - centre)},${pixels(-widthCache.radius)}) rotateZ(${HELIX.tiltZ}deg) rotateX(${HELIX.tiltX}deg)`
        screw.style.transform = `rotateY(${(helixPose.spin * 180 / Math.PI).toFixed(3)}deg) translateY(${pixels(turnY)})`
        for (let index = 0; index < slices.length; index++) {
          const turnIndex = Math.floor(index / (2 * sliceCount))
          const segmentIndex = Math.floor(index / 2) % sliceCount
          const angle = turnIndex * widthCache.delta + (segmentIndex + 0.5) * (widthCache.delta / sliceCount) + helixPose.spin
          const facing = index % 2 ? -Math.cos(angle) : Math.cos(angle)
          if (facing < -0.05) continue
          const brightness = 0.66 + 0.34 * Math.max(0, facing)
          if (force || Math.abs(brightness - shade[index]) > 0.03) {
            shade[index] = brightness
            slices[index].style.filter = `brightness(${brightness.toFixed(3)})`
          }
        }
      } else {
        group.style.visibility = calm ? "visible" : "hidden"
        group.style.opacity = calm ? "0.28" : "1"
        if (calm) {
          const span = (widthCache.pitch * ((ribbon.length - 1) * widthCache.delta)) / (Math.PI * 2)
          group.style.transform = `translate3d(${pixels(-width * 0.04)},${pixels(height * 0.32 + span * 0.12)},${pixels(-widthCache.radius)}) rotateZ(${HELIX.tiltZ}deg) rotateX(${HELIX.tiltX}deg)`
          screw.style.transform = "rotateY(-34deg)"
        }
      }

      const gridProgress = calm ? segment(progress, PHASE.calmIn[0], PHASE.calmIn[1]) : easeInOut(segment(progress, PHASE.gridScroll[0], PHASE.gridScroll[1]))
      const available = height - widthCache.gridTop - widthCache.gutter
      const landY = height * 0.4
      const endY = widthCache.gridHeight <= available
        ? widthCache.gridTop + (available - widthCache.gridHeight) / 2
        : height - widthCache.gutter - widthCache.gridHeight
      const baseY = landY + (endY - landY) * gridProgress
      for (let index = 0; index < cardParts.length; index++) {
        const { card, image, caption } = cardParts[index]
        const slot = widthCache.slots[index]
        const gridStart = PHASE.grid[0] + index * PHASE.gridStagger
        const gridEnd = gridStart + (PHASE.grid[1] - PHASE.grid[0])
        const exitStart = PHASE.exit[0] + index * PHASE.exitStagger
        const exitT = calm ? 0 : easeIn(segment(progress, exitStart, exitStart + (PHASE.exit[1] - PHASE.exit[0] - (cardParts.length - 1) * PHASE.exitStagger)))
        const landed = calm ? gridProgress : easeOut(segment(progress, gridStart, gridEnd)) * (1 - exitT)
        card.style.pointerEvents = landed < 0.999 ? "none" : ""
        if (!slot || landed <= 0) {
          card.style.opacity = "0"
          continue
        }
        if (!image || !caption) continue
        if (calm) {
          card.style.opacity = String(landed)
          card.style.transform = `translate(${pixels(slot.x)},${pixels(baseY + slot.y)})`
          caption.style.opacity = "1"
          continue
        }
        const remainder = 1 - landed
        const grow = 1 + 0.4 * remainder
        const cardWidth = widthCache.tileWidth
        const cardHeight = widthCache.tileHeight
        const row = Math.floor(index / widthCache.columns)
        const column = index % widthCache.columns
        const x = slot.x
        const y = baseY + slot.y
        const fromX = row > 0 ? x : column === 0 ? -cardWidth * grow * 1.05 : column === widthCache.columns - 1 ? width + cardWidth * 0.05 : x
        const fromY = row > 0 ? height + cardHeight * 0.1 : column === 0 || column === widthCache.columns - 1 ? y : -cardHeight * grow * 1.05
        card.style.opacity = String(Math.min(1, landed * 3))
        card.style.transform = `translate(${pixels(x + (fromX - x) * remainder)},${pixels(y + (fromY - y) * remainder)}) perspective(${pixels(widthCache.perspective)}) rotateX(${(remainder * 16).toFixed(2)}deg) scale(${grow.toFixed(4)})`
        caption.style.opacity = String(segment(landed, 0.8, 1))
      }
    }

    const target = () => {
      const rect = root.getBoundingClientRect()
      const travel = rect.height - (widthCache.stageHeight || stage.offsetHeight)
      return travel > 0 ? clamp01(-rect.top / travel) : 0
    }
    let auto = autoPlay && !reduced && target() < 0.002
    let autoTime = -1
    const wake = () => {
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const stopAuto = () => {
      if (auto) {
        auto = false
        goal = target()
      }
    }
    const onUser = () => stopAuto()
    const onScroll = () => {
      if (auto && Math.abs(target()) > 0.002) stopAuto()
      wake()
    }
    const onResize = () => {
      layout()
      wake()
    }
    const tick = (now: number) => {
      const delta = Math.min(64, now - last)
      last = now
      if (auto) {
        if (now - began > 1400) {
          if (autoTime < 0) autoTime = now
          goal = autoProgress(now - autoTime)
        } else goal = 0
      } else goal = target()
      if (reduced) current = goal
      else current += (goal - current) * (1 - Math.exp(-delta / (auto ? 40 : 110)))
      const settled = !auto && Math.abs(goal - current) < 0.00005
      if (settled) current = goal
      draw()
      raf = visible && (auto || !settled) ? requestAnimationFrame(tick) : 0
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) {
        wake()
      } else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    })
    observer.observe(root)
    window.addEventListener("wheel", onUser, { passive: true })
    window.addEventListener("touchstart", onUser, { passive: true })
    window.addEventListener("keydown", onUser)
    window.addEventListener("scroll", onScroll, { passive: true })
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(stage)
    layout()
    current = auto ? 0 : target()
    draw(true)
    root.setAttribute("data-ready", "true")
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener("wheel", onUser)
      window.removeEventListener("touchstart", onUser)
      window.removeEventListener("keydown", onUser)
      window.removeEventListener("scroll", onScroll)
    }
  }, [ready, reduced, autoPlay, greeting, name, portrait, ribbon.length, tiles.length])

  const letters = (text: string, delay: number) => Array.from(text).map((letter, index) => (
    <span key={index} className="pr-char" style={{ animationDelay: `${delay + index * 0.045}s` }}>{letter}</span>
  ))
  const firstWord = greeting.split(" ")[0]
  const restWords = greeting.slice(firstWord.length)
  const sheetWork = openSheet !== null ? tiles[openSheet] ?? null : null

  return (
    <section
      ref={rootRef}
      className={`pr-root${className ? ` ${className}` : ""}`}
      id="projects"
      style={{ height: `calc(${height} * ${screens + 1})`, "--pr-bg": background, "--pr-fg": foreground, "--pr-display": "var(--display)" } as React.CSSProperties}
      aria-label={`${greeting} ${name}`}
    >
      {fontHref ? <link rel="stylesheet" href={fontHref} /> : null}
      <style>{CSS}</style>
      <div ref={stageRef} className="pr-stage" style={{ height, width: "100%" }}>
        <div ref={viewRef} className="pr-view">
          <div className="pr-scene">
            <h1 ref={firstLineRef} className="pr-line" style={{ margin: 0 }} aria-label={`${greeting} ${name}`}>
              <span data-lead="" style={{ display: "inline-block" }}>{letters(firstWord + " ", 0.08)}</span>
              {letters(restWords.trimStart(), 0.08 + (firstWord.length + 1) * 0.045)}
            </h1>
            {portrait ? (
            <div ref={portraitRef} className="pr-port">
                <img
                  src={portrait}
                  alt={portraitAlt}
                  width={480}
                  height={600}
                  style={{ maxWidth: "none" }}
                  draggable={false}
                  onLoad={(event) => {
                    event.currentTarget.decode().catch((error: unknown) => {
                      if (import.meta.env.DEV) console.warn(`[work image] Could not decode ${portrait}`, error)
                    })
                  }}
                  onError={() => {
                    if (import.meta.env.DEV) console.warn(`[work image] Request failed: ${portrait}`)
                  }}
                />
            </div>
            ) : null}
            <div ref={secondLineRef} className="pr-line" aria-hidden="true">{letters(name, 0.3)}</div>
            <div ref={groupRef} className="pr-group" aria-hidden="true" style={{ visibility: "hidden" }}>
              <div ref={screwRef} className="pr-screw">
                {ribbon.flatMap((work, index) => Array.from({ length: HELIX.slices * 2 }, (_, slice) => (
                  <div key={`${index}-${slice}`} className="pr-slice" style={{ backgroundImage: `url(${JSON.stringify(work.src)})` }} />
                )))}
              </div>
            </div>
          </div>
        </div>

        <div ref={countRef} className="pr-count"><span className="pr-fade">{count}</span></div>
        <div ref={gridRef} className="pr-grid">
          {tiles.map((work, index) => {
            const tagLine = [work.kind, work.tag].filter(Boolean).join(" · ")
            const sheetOpen = mobile && openSheet === index
            const content = (
              <>
                <div className="pr-media">
                  <div className="pr-card-img"><img src={work.src} alt="" width={720} height={480} loading="lazy" draggable={false} /></div>
                  {!sheetOpen ? <WorkOverlay work={work} /> : null}
                </div>
                <div className="pr-cap">
                  {tagLine ? <p className="pr-kind">{tagLine}</p> : null}
                  {work.title ? <p className="pr-name">{work.title}</p> : null}
                </div>
              </>
            )
            const label = [work.title, work.kind].filter(Boolean).join(" · ")
            return work.receiptHref && !work.links?.length
              ? <a key={work.id} className="pr-card" href={work.receiptHref} onClick={(event) => { event.preventDefault(); scrollToTarget(work.receiptHref!); onCardClick(event, index) }} aria-label={`View receipt for ${work.title}`}>{content}</a>
              : <div key={work.id} className="pr-card" tabIndex={0} aria-label={label} onClick={(event) => onCardClick(event, index)}>{content}</div>
          })}
        </div>

        <div ref={footRef} className="pr-foot">
          <p className="pr-bio pr-fade">{bio}</p>
          <span className="pr-hint pr-fade">{scrollHint}</span>
          <a className="pr-japan pr-fade" href={links[0]?.href ?? "#japan"}>{links[0]?.label ?? "Japan"} ↓</a>
        </div>

        <nav className="pr-nav pr-fade" aria-label={navLabel}>
          <a href="#projects">{brand}</a>
          <div className="pr-links">
            {links.map((link, index) => <Fragment key={link.label}>{index > 0 ? <span aria-hidden="true">/</span> : null}<a href={link.href}>{link.label}</a></Fragment>)}
          </div>
          {cta?.href ? <a href={cta.href}>{cta.label}</a> : <span aria-hidden="true" />}
        </nav>
      </div>
      {mobile && sheetWork
        ? createPortal(
            <div
              className="pr-sheet-layer"
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) setOpenSheet(null)
              }}
            >
              <WorkOverlay work={sheetWork} sheet onClose={() => setOpenSheet(null)} />
            </div>,
            document.body,
          )
        : null}
    </section>
  )
}