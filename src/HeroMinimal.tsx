import { GrainGradient } from "@paper-design/shaders-react"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { content } from "./content"
import "./hero-minimal.css"

const WORDMARK = "Ashwin"
const MONO_GLYPHS = "<>{}/_#@$&"

function toHex(color: string, fallback: string): string {
  const trimmed = color.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`
  }
  const rgb = trimmed.match(/\d+/g)
  if (rgb && rgb.length >= 3) {
    const hex = rgb
      .slice(0, 3)
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0"))
      .join("")
    return `#${hex}`
  }
  return fallback
}

function mix(a: string, b: string, t: number): string {
  const ha = toHex(a, "#000000").slice(1)
  const hb = toHex(b, "#000000").slice(1)
  const ch = (idx: number) => {
    const va = parseInt(ha.slice(idx, idx + 2), 16)
    const vb = parseInt(hb.slice(idx, idx + 2), 16)
    return Math.round(va + (vb - va) * t)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${ch(0)}${ch(2)}${ch(4)}`
}

function readThemeState(): { paper: string; blue: string } {
  if (typeof window === "undefined") {
    return { paper: "#EDE3CC", blue: "#1E3A9F" }
  }
  const styles = getComputedStyle(document.documentElement)
  const dark = document.documentElement.dataset.theme === "dark"
  return {
    paper: toHex(styles.getPropertyValue("--paper"), dark ? "#0C0B0A" : "#EDE3CC"),
    blue: toHex(styles.getPropertyValue("--blue"), "#1E3A9F"),
  }
}

function createGrainTileUrl(): string {
  if (typeof document === "undefined") return ""
  const tile = document.createElement("canvas")
  tile.width = 320
  tile.height = 320
  const tileContext = tile.getContext("2d")
  if (!tileContext) return ""
  const image = tileContext.createImageData(tile.width, tile.height)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    const r = Math.random()
    if (r > 0.78) {
      const tone = 18 + Math.random() * 34
      data[i] = tone
      data[i + 1] = tone - 2
      data[i + 2] = tone - 4
      data[i + 3] = 48 + Math.random() * 52
    } else if (r < 0.22) {
      const tone = 228 + Math.random() * 26
      data[i] = tone
      data[i + 1] = tone - 4
      data[i + 2] = tone - 10
      data[i + 3] = 28 + Math.random() * 32
    } else {
      data[i + 3] = 0
    }
  }
  tileContext.putImageData(image, 0, 0)
  return tile.toDataURL("image/png")
}

function formatIST(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)
}

export function HeroMinimal() {
  const sectionRef = useRef<HTMLElement>(null)
  const [tileUrl, setTileUrl] = useState<string>("")
  const [themeState, setThemeState] = useState(() => readThemeState())
  const [timeIST, setTimeIST] = useState<string>(() => formatIST(new Date()))
  const [inView, setInView] = useState<boolean>(true)
  const [hidden, setHidden] = useState<boolean>(() =>
    typeof document !== "undefined" ? document.hidden : false,
  )
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  )

  useEffect(() => {
    setTileUrl(createGrainTileUrl())
  }, [])

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.01 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const syncColors = () => setThemeState(readThemeState())
    syncColors()
    const observer = new MutationObserver(syncColors)
    const options: MutationObserverInit = {
      attributes: true,
      attributeFilter: ["class", "data-theme", "style"],
    }
    observer.observe(document.documentElement, options)
    observer.observe(document.body, options)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onChange = () => setReduced(query.matches)
    onChange()
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    const onVis = () => setHidden(document.hidden)
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => setTimeIST(formatIST(new Date())), 15_000)
    return () => window.clearInterval(id)
  }, [])

  const resumeLink = content.links.find((l) => l.label === "Résumé")

  return (
    <section ref={sectionRef} className="hm" aria-label="Ashwin — Design and Engineering">
      <div className="hm-bg" aria-hidden="true">
        <GrainGradient
          style={{ width: "100%", height: "100%" }}
          minPixelRatio={1}
          maxPixelCount={640 * 360}
          colorBack={themeState.paper}
          colors={[
            mix(themeState.blue, themeState.paper, 0.45),
            mix(themeState.blue, themeState.paper, 0.2),
            mix(themeState.blue, themeState.paper, 0.72),
          ]}
          softness={0.86}
          intensity={0.55}
          noise={0.08}
          shape="wave"
          speed={reduced || !inView || hidden ? 0 : 0.22}
          scale={1.25}
          rotation={18}
          offsetX={0.22}
          offsetY={0.08}
        />
      </div>

      {/* Fine sand grain scoped strictly to the first page */}
      <div
        className="hm-grain"
        aria-hidden="true"
        style={tileUrl ? { backgroundImage: `url(${tileUrl})` } : undefined}
      />

      {/* Hairline registration ticks */}
      <div className="hm-ticks" aria-hidden="true">
        <span className="hm-tick hm-tick--tl" />
        <span className="hm-tick hm-tick--tr" />
        <span className="hm-tick hm-tick--bl" />
        <span className="hm-tick hm-tick--br" />
      </div>

      <header className="hm-meta">
        <p className="hm-meta-item">Folio 01 · Portfolio / 2026</p>
        <p className="hm-meta-item hm-meta-mid">Kochi, IN · {timeIST} IST</p>
        <p className="hm-meta-item hm-meta-right">
          <span className="hm-badge">Jan 2027 · Japan</span>
        </p>
        <div className="hm-rule" aria-hidden="true" />
      </header>

      <div className="hm-main">
        <div className="hm-kicker-row">
          <span className="hm-plate">Plate 01 — Research &amp; Systems</span>
          <span className="hm-coords" aria-hidden="true">
            9.93° N, 76.27° E → 35.43° N, 133.33° E
          </span>
        </div>

        <h1 className="hm-wordmark" aria-label={WORDMARK}>
          {Array.from(WORDMARK).map((char, index) => {
            const monoGlyph = MONO_GLYPHS[index % MONO_GLYPHS.length]
            return (
              <span key={`${char}-${index}`} className="hm-mask" aria-hidden="true">
                <span className="hm-char" style={{ "--i": index } as CSSProperties}>
                  <span className="hm-serif">{char}</span>
                  <span className="hm-mono">{monoGlyph}</span>
                </span>
              </span>
            )
          })}
        </h1>

        <div className="hm-rule hm-rule--mid" aria-hidden="true" />

        <div className="hm-sub">
          <div className="hm-lead">
            <p className="hm-tagline">
              <span className="hm-tagline-design">Design</span>
              <span className="hm-bar" aria-hidden="true" />
              <span className="hm-tagline-eng">Engineering</span>
            </p>
            <p className="hm-motto">I research, I ship, next stop Japan.</p>
          </div>
          <p className="hm-copy">
            Final-year IT student building interfaces and machine-learning systems. Research at
            IIT Palakkad and NIT Calicut. Interning in Tottori, Japan from January.
          </p>
        </div>
      </div>

      <footer className="hm-foot">
        <p className="hm-stats">
          <span className="hm-stat">CGPA 8.95</span>
          <span className="hm-stat">2 research labs</span>
          <span className="hm-stat">3 internships</span>
          <span className="hm-stat">Batch of 2027</span>
        </p>
        <nav className="hm-actions" aria-label="Primary actions">
          {resumeLink?.href ? (
            <a className="hm-action-link" href={resumeLink.href}>
              Résumé
            </a>
          ) : null}
          <a className="hm-cta" href="#project-receipts">
            <span>Selected work</span>
            <span className="hm-cta-line" aria-hidden="true" />
          </a>
        </nav>
      </footer>
    </section>
  )
}
