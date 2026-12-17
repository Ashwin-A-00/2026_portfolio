import { useEffect, useRef } from "react"
import { content } from "./content"
import { onFrame, scrollToTarget } from "./lib/scroll-engine"
import { clamp } from "./lib/scroll-math"
import type { Theme } from "./theme"

export function TopBar({
  theme,
  onToggle,
}: {
  theme: Theme
  onToggle: () => void
}) {
  const progressRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let last = -1
    let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const measure = () => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    }

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null
    resizeObserver?.observe(document.documentElement)
    window.addEventListener("resize", measure)

    const unsub = onFrame(() => {
      const el = progressRef.current
      if (!el) return
      const next = maxScroll <= 0 ? 1 : clamp(window.scrollY / maxScroll)
      if (Math.abs(next - last) < 0.0005) return
      last = next
      el.style.transform = `scaleX(${next})`
    })

    return () => {
      unsub()
      resizeObserver?.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  return (
    <header className="bar">
      <div className="bar-row">
        <p className="bar-name">{content.name}</p>
        <p className="bar-issue">{content.issue}</p>
        <nav className="bar-links" aria-label="Contact">
          {content.links.map((link) => {
            const isHome = link.label === "Résumé"
            const label = isHome ? "Home" : link.label
            const external = /^https?:\/\//.test(link.href)
            return (
              <a
                key={link.label}
                href={link.href}
                data-link={link.label}
                onClick={
                  isHome
                    ? (event) => {
                        event.preventDefault()
                        scrollToTarget(0)
                      }
                    : undefined
                }
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {label}
              </a>
            )
          })}
          <button type="button" className="theme-toggle" onClick={onToggle}>
            {theme === "dark" ? content.themeToLight : content.themeToDark}
          </button>
        </nav>
      </div>
      <div className="progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>
    </header>
  )
}
