import { useEffect, useState } from "react"

export type Theme = "light" | "dark"

const storageKey = "theme"

function storedTheme(): Theme | null {
  const stored = localStorage.getItem(storageKey)
  return stored === "light" || stored === "dark" ? stored : null
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#0C0B0A" : "#EDE3CC")
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  )
  const [remembered, setRemembered] = useState(() => storedTheme() !== null)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (remembered) return
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const follow = () => setTheme(media.matches ? "dark" : "light")
    media.addEventListener("change", follow)
    return () => media.removeEventListener("change", follow)
  }, [remembered])

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark"
    localStorage.setItem(storageKey, next)
    setRemembered(true)
    setTheme(next)
  }

  return { theme, toggleTheme }
}

export function useScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / max)))
    }
    measure()
    window.addEventListener("scroll", measure, { passive: true })
    window.addEventListener("resize", measure)
    return () => {
      window.removeEventListener("scroll", measure)
      window.removeEventListener("resize", measure)
    }
  }, [])

  return progress
}
