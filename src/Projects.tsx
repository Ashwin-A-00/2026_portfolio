import { useEffect, useMemo, useRef, useState } from "react"
import QRCode from "qrcode"
import "./receipts-extra.css"
import { content, helixWorks, works, type Work } from "./content"
import { ProjectsRibbon, type RibbonWork } from "./components/projects-ribbon"
import { resolveWorkImage, workPlaceholder } from "./lib/work-images"
import { onFrame } from "./lib/scroll-engine"
import { easeOutCubic, lerp, pinProgress, range, smoothstep } from "./lib/scroll-math"

// 8x8 Bayer threshold matrix normalized 0..63 for thermal halftone dithering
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

const VISIBLE_WORKS = works.filter((work) => !work.draft)
type ReceiptWork = Work & { stat?: string; statLabel?: string; statNote?: string }

// Receipt content lives here so all three share one structure: 4 rows, a big stat, a repo link.
const RECEIPT_WORKS: ReceiptWork[] = [
  {
    ...(VISIBLE_WORKS.find((work) => work.id === "nit-calicut") as Work),
    kind: "Research",
    facts: ["CAPE + working length", "UNet + EfficientNet-B0", "88% accuracy at 27 px", "MAE 0.195 mm"],
    stat: "88%",
    statNote: "ACCURACY @ 27 PX",
    statLabel: "88% accuracy at 27 px",
  },
  {
    ...(VISIBLE_WORKS.find((work) => work.id === "iit-palakkad") as Work),
    kind: "Research",
    facts: [
      "Explainable AI",
      "Counterfactuals: Wachter, DiCE, MCCE",
      "German Credit pipeline",
      "OWL + SHACL",
    ],
    stat: "3",
    statNote: "COUNTERFACTUAL METHODS",
    statLabel: "3 counterfactual methods compared",
  },
  {
    id: "nippon",
    title: "Nippon",
    kind: "Project",
    facts: [
      "Incentive calculator",
      "Tiered payouts",
      "Live officer earnings",
      "React + PostgreSQL",
    ],
    links: [{ label: "GitHub", href: "https://github.com/Ashwin-A-00/Nippon" }],
    stat: "2",
    statNote: "ROLES: ADMIN + OFFICER",
    statLabel: "2 user roles: admin and officer",
  },
]


function HalftoneCover({ src, alt }: { src: string; alt: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false

    const img = new Image()
    img.decoding = "async"
    img.src = src
    img.onload = () => {
      if (cancelled) return
      const w = 184
      const h = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w) || 120
      canvas.width = w
      canvas.height = h

      const ctx = canvas.getContext("2d", { willReadFrequently: true })
      if (!ctx) return

      ctx.drawImage(img, 0, 0, w, h)
      const frame = ctx.getImageData(0, 0, w, h)
      const data = frame.data

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4
          const a = data[idx + 3]
          if (a < 32) {
            data[idx + 3] = 0
            continue
          }
          // Luminance with slight contrast boost for crisp engraving dither
          const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255
          const contrasted = Math.min(1, Math.max(0, (lum - 0.5) * 1.35 + 0.5))
          const threshold = (BAYER_8[(y & 7) * 8 + (x & 7)] + 0.5) / 64

          if (contrasted < threshold) {
            // Pure ink #14110f
            data[idx] = 20
            data[idx + 1] = 17
            data[idx + 2] = 15
            data[idx + 3] = 240
          } else {
            data[idx + 3] = 0
          }
        }
      }

      ctx.putImageData(frame, 0, 0)
    }

    return () => {
      cancelled = true
    }
  }, [src])

  return <canvas ref={canvasRef} className="receipt-halftone" role="img" aria-label={alt} />
}

function MicroChart({ id }: { id: string }) {
  if (id === "nit-calicut") {
    return (
      <svg
        className="receipt-chart"
        viewBox="0 0 180 42"
        fill="none"
        aria-hidden="true"
      >
        <line x1="6" y1="36" x2="174" y2="36" stroke="currentColor" strokeWidth="0.8" />
        <line x1="90" y1="4" x2="90" y2="38" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 2" />
        <path
          d="M 10 36 C 36 36, 54 34, 68 20 C 78 10, 84 6, 90 6 C 96 6, 102 10, 112 20 C 126 34, 144 36, 170 36"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="90" cy="6" r="2.2" fill="currentColor" />
        <line x1="62" y1="14" x2="62" y2="36" stroke="currentColor" strokeWidth="0.7" />
        <line x1="118" y1="14" x2="118" y2="36" stroke="currentColor" strokeWidth="0.7" />
      </svg>
    )
  }

  if (id === "iit-palakkad") {
    return (
      <svg
        className="receipt-chart"
        viewBox="0 0 180 42"
        fill="none"
        aria-hidden="true"
      >
        <line x1="28" y1="21" x2="90" y2="10" stroke="currentColor" strokeWidth="0.9" />
        <line x1="28" y1="21" x2="90" y2="32" stroke="currentColor" strokeWidth="0.9" />
        <line x1="90" y1="10" x2="152" y2="21" stroke="currentColor" strokeWidth="0.9" />
        <line x1="90" y1="32" x2="152" y2="21" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 2" />
        <circle cx="28" cy="21" r="4.5" fill="#f6f1e6" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="90" cy="10" r="4.5" fill="#f6f1e6" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="90" cy="32" r="4.5" fill="#f6f1e6" stroke="currentColor" strokeWidth="1.1" />
        <rect x="147.5" y="16.5" width="9" height="9" fill="currentColor" />
      </svg>
    )
  }

  return (
    <svg
      className="receipt-chart"
      viewBox="0 0 180 42"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M 14 35 H 52 V 25 H 92 V 15 H 132 V 7 H 166"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="14" cy="35" r="2.2" fill="currentColor" />
      <circle cx="52" cy="25" r="2.2" fill="currentColor" />
      <circle cx="92" cy="15" r="2.2" fill="currentColor" />
      <circle cx="132" cy="7" r="2.2" fill="currentColor" />
      <path d="M 161 4 L 167 7 L 161 10" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

const BAR_RECTS = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2].reduce<
  Array<{ x: number; w: number }>
>((acc, w, i) => {
  const prev = acc[i - 1]
  const x = prev ? prev.x + prev.w + (i % 2 === 1 ? 1.5 : 2.5) : 0
  acc.push({ x, w })
  return acc
}, [])

function AbstractBarcode() {
  return (
    <svg className="receipt-barcode" viewBox="0 0 120 18" preserveAspectRatio="none" aria-hidden="true">
      {BAR_RECTS.map(({ x, w }, i) => (
        <rect key={i} x={x} y={0} width={w} height={18} fill="currentColor" />
      ))}
    </svg>
  )
}

function TornEdge({ position }: { position: "top" | "bottom" }) {
  // 24 sawtooth teeth across 240px width
  const teeth = 24
  const step = 240 / teeth
  let d = position === "bottom" ? "M 0 0 L 240 0 L 240 2 " : "M 0 8 L 240 8 L 240 6 "
  if (position === "bottom") {
    for (let i = teeth; i > 0; i--) {
      const xMid = (i - 0.5) * step
      const xLeft = (i - 1) * step
      d += `L ${xMid} 7 L ${xLeft} 1 `
    }
    d += "Z"
  } else {
    for (let i = teeth; i > 0; i--) {
      const xMid = (i - 0.5) * step
      const xLeft = (i - 1) * step
      d += `L ${xMid} 1 L ${xLeft} 7 `
    }
    d += "Z"
  }

  return (
    <svg
      className={`receipt-tear receipt-tear--${position}`}
      viewBox="0 0 240 8"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={d} fill="currentColor" />
    </svg>
  )
}

function RealQrCode({ url }: { url: string }) {
  const { size, path } = useMemo(() => {
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" })
    const count = qr.modules.size
    const data = qr.modules.data
    let d = ""
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (data[y * count + x]) {
          d += `M${x} ${y}h1v1h-1z`
        }
      }
    }
    return { size: count, path: d }
  }, [url])

  return (
    <svg
      className="receipt-qr"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${url}`}
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}

// Collage resting coordinates per receipt (relative to center of stage)
const COLLAGE_POSES = [
  { xPct: -92, yPx: 6, rot: -6 },
  { xPct: 92, yPx: 2, rot: 5 },
  { xPct: 0, yPx: 14, rot: -1.5 },
] as const

const TIMINGS = [
  { printStart: 0.02, printEnd: 0.2, holdEnd: 0.25, driftEnd: 0.36 },
  { printStart: 0.35, printEnd: 0.53, holdEnd: 0.58, driftEnd: 0.69 },
  { printStart: 0.68, printEnd: 0.85, holdEnd: 0.89, driftEnd: 0.99 },
] as const

export function Projects() {
  const sectionRef = useRef<HTMLElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [workImages, setWorkImages] = useState<Record<string, string>>(() =>
    Object.fromEntries(VISIBLE_WORKS.map((work) => [work.id, workPlaceholder(work.id)])),
  )

  useEffect(() => {
    let active = true
    Promise.all(VISIBLE_WORKS.map(async (work) => [work.id, await resolveWorkImage(work)] as const))
      .then((entries) => {
        if (active) setWorkImages(Object.fromEntries(entries))
      })
    return () => {
      active = false
    }
  }, [])

  // Every receipt takes the height of the tallest one so all three match
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const papers = () => Array.from(section.querySelectorAll<HTMLElement>(".receipt-paper"))
    const equalise = () => {
      const list = papers()
      list.forEach((el) => { el.style.minHeight = "" })
      if (window.matchMedia("(max-width: 760px)").matches) return
      const tallest = Math.max(...list.map((el) => el.offsetHeight))
      list.forEach((el) => { el.style.minHeight = `${tallest}px` })
    }
    equalise()
    const raf = requestAnimationFrame(equalise)
    window.addEventListener("resize", equalise)
    document.fonts?.ready.then(equalise)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", equalise)
    }
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const slot = slotRef.current
    if (!section || !slot) return

    const resetStyles = () => {
      slot.dataset.printing = "false"
      itemRefs.current.forEach((el) => {
        if (!el) return
        el.style.opacity = ""
        el.style.transform = ""
        el.style.clipPath = ""
        el.dataset.torn = "true"
      })
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const mobileQuery = window.matchMedia("(max-width: 760px)")

    if (reduced) {
      resetStyles()
      return
    }

    let lastP = -1

    const update = (p: number) => {
      if (mobileQuery.matches) {
        resetStyles()
        return
      }

      let anyPrinting = false

      RECEIPT_WORKS.forEach((_, i) => {
        const el = itemRefs.current[i]
        if (!el) return

        const t = TIMINGS[i]
        const pose = COLLAGE_POSES[i]

        if (p < t.printStart) {
          el.style.opacity = "0"
          el.style.transform = "translate3d(0, -108%, 0)"
          el.style.clipPath = "inset(100% 0 0 0)"
          el.dataset.torn = "false"
          return
        }

        if (p < t.holdEnd) {
          anyPrinting = p < t.printEnd
          const printT = smoothstep(range(p, t.printStart, t.printEnd))
          const yPct = lerp(-100, 0, printT)
          el.style.opacity = "1"
          el.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`
          // Clip anything still above the slot mouth
          el.style.clipPath = `inset(${Math.max(0, -yPct).toFixed(2)}% -24px -24px -24px)`
          el.dataset.torn = "false"
          return
        }

        // Tear off + drift into collage
        const tearT = easeOutCubic(range(p, t.holdEnd, t.holdEnd + 0.045))
        const driftT = smoothstep(range(p, t.holdEnd + 0.02, t.driftEnd))

        const xPct = lerp(0, pose.xPct, driftT)
        const yPx = lerp(0, 8, tearT) + lerp(0, pose.yPx, driftT)
        const rot = lerp(0, pose.rot, driftT)

        el.style.opacity = "1"
        el.style.clipPath = "none"
        el.style.transform = `translate3d(${xPct.toFixed(2)}%, ${yPx.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`
        el.dataset.torn = "true"
      })

      slot.dataset.printing = anyPrinting ? "true" : "false"
    }

    const unsub = onFrame(() => {
      if (mobileQuery.matches) {
        if (lastP !== -2) {
          lastP = -2
          resetStyles()
        }
        return
      }
      const { p, rect, vh } = pinProgress(section)
      if (rect.bottom < 0 || rect.top > vh) return
      if (Math.abs(p - lastP) < 0.00005) return
      lastP = p
      update(p)
    })

    const onResize = () => {
      lastP = -1
    }
    window.addEventListener("resize", onResize)

    return () => {
      unsub()
      window.removeEventListener("resize", onResize)
    }
  }, [])

  const [helixImages, setHelixImages] = useState<Record<string, string>>({})
  useEffect(() => {
    let active = true
    Promise.all(helixWorks.map(async (work) => [work.id, await resolveWorkImage(work)] as const))
      .then((entries) => { if (active) setHelixImages(Object.fromEntries(entries)) })
    return () => { active = false }
  }, [])

  const ribbonWorks: RibbonWork[] = helixWorks.map((work) => ({
    id: work.id,
    src: helixImages[work.id] ?? workPlaceholder(work.id),
    title: work.title,
    kind: work.kind,
    tag: work.tag,
    hook: work.hook,
    what: work.what,
    role: work.role,
    stack: work.stack,
    links: work.links.length ? work.links : undefined,
  }))
  const resumeLink = content.links.find((link) => link.label === "Résumé" && link.href)
  const ribbonCopy = content.projectsRibbon

  return (
    <>
      <ProjectsRibbon
        height="100svh"
        screens={3}
        greeting="Project"
        name="Files"
        projects={ribbonWorks}
        brand={content.name}
        links={ribbonCopy.nav}
        cta={resumeLink ? { label: resumeLink.label, href: resumeLink.href } : undefined}
        count={`( ${helixWorks.length} projects )`}
        bio={content.projectsBio}
        scrollHint={ribbonCopy.scrollHint}
        navLabel={ribbonCopy.navLabel}
        background="var(--paper)"
        foreground="var(--ink)"
        fontHref={null}
      />
      <section
        ref={sectionRef}
        className="projects"
        id="project-receipts"
        aria-labelledby="projects-heading"
      >
        <div className="projects-pin">
          <div className="projects-header">
            <h2 id="projects-heading" className="projects-heading">{content.projectsHeading}</h2>
          </div>
          <div className="projects-stage">
            <div ref={slotRef} className="printer-slot" aria-hidden="true" data-printing="false">
              <div className="printer-slot-bezel">
                <span className="printer-slot-reg">+</span>
                <span className="printer-slot-label">THERMAL FEED // SPECIMEN</span>
                <span className="printer-slot-reg">+</span>
              </div>
              <div className="printer-slot-slit" />
            </div>
            <ol className="receipts-collage">
              {RECEIPT_WORKS.map((work, index) => (
                <ReceiptItem
                  key={work.id}
                  work={work}
                  image={workImages[work.id] ?? workPlaceholder(work.id)}
                  index={index}
                  isActive={activeIndex === index}
                  onSelect={() => setActiveIndex(index)}
                  setRef={(element) => { itemRefs.current[index] = element }}
                />
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  )
}

function ReceiptItem({
  work,
  image,
  index,
  isActive,
  onSelect,
  setRef,
}: {
  work: ReceiptWork
  image: string
  index: number
  isActive: boolean
  onSelect: () => void
  setRef: (el: HTMLLIElement | null) => void
}) {
  const projectLink = work.links[0] ?? { label: "GitHub profile", href: "https://github.com/Ashwin-A-00" }
  const standout = work.stat
  return (
    <li
      ref={setRef}
      id={`project-${work.id}`}
      className="receipt-slot-item"
      data-active={isActive ? "true" : "false"}
      data-index={index}
      style={{ zIndex: isActive ? 30 : 10 + index }}
    >
      <button
        type="button"
        className="receipt-card"
        onClick={onSelect}
        aria-pressed={isActive}
        aria-label={`${work.title} — bring receipt forward`}
      >
        <TornEdge position="top" />

        <div className="receipt-paper">
          <span className="receipt-reg receipt-reg--tl" aria-hidden="true" />
          <span className="receipt-reg receipt-reg--tr" aria-hidden="true" />
          <span className="receipt-reg receipt-reg--bl" aria-hidden="true" />
          <span className="receipt-reg receipt-reg--br" aria-hidden="true" />

          <div className="receipt-micro-band" aria-hidden="true">
            <span>MONO INK // THERMAL STOCK</span>
            <span>⊕</span>
          </div>

          <div className="receipt-head">
            <h3 className="receipt-title">{work.title}</h3>
            <span className="receipt-stamp">{work.kind}</span>
          </div>

          <div className="receipt-rule" aria-hidden="true" />

          <div className="receipt-cover-wrap">
            <HalftoneCover src={image} alt={`Artwork for ${work.title}`} />
            <span className="receipt-crosshair" aria-hidden="true">⊕</span>
          </div>

          <div className="receipt-rule receipt-rule--dashed" aria-hidden="true" />

          <dl className="receipt-rows">
            {work.facts.map((fact, factIndex) => (
              <div key={fact} className="receipt-row">
                <dt className="receipt-dt">{String(factIndex + 1).padStart(2, "0")}</dt>
                <span className="receipt-leader" aria-hidden="true" />
                <dd className="receipt-dd">{fact}</dd>
              </div>
            ))}
          </dl>

          <div className="receipt-chart-wrap" aria-hidden="true">
            <MicroChart id={work.id} />
          </div>

          {standout ? (
            <div className="receipt-stat" aria-label={work.statLabel}>
              <span className="receipt-stat-label" aria-hidden="true">{work.statNote}</span>
              <span className="receipt-stat-value" aria-hidden="true">{standout}</span>
            </div>
          ) : null}

          <div className="receipt-foot">
            <a
              className="receipt-foot-left receipt-scan"
              href={projectLink.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${work.title} on GitHub`}
              onClick={(e) => e.stopPropagation()}
            >
              <AbstractBarcode />
              <span className="receipt-micro-foot">SCAN OR CLICK // {projectLink.label.toUpperCase()}</span>
            </a>
            <a
              className="receipt-qr-link"
              href={projectLink.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${work.title} on GitHub`}
              onClick={(e) => e.stopPropagation()}
            >
              <RealQrCode url={projectLink.href} />
            </a>
          </div>

          <a
            className="receipt-link"
            href={projectLink.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            {projectLink.label} ↗
          </a>
        </div>

        <TornEdge position="bottom" />
      </button>
    </li>
  )
}