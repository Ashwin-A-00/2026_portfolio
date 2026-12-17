import type { Work } from "../content"

const imageCache = new Map<string, Promise<string>>()

export const workPlaceholder = (id: string) => `/art/placeholders/${id}.svg`

function loadImage(src: string): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image()
    image.decoding = "async"
    image.onload = () => {
      image.decode()
        .then(() => resolve(src))
        .catch((error: unknown) => {
          if (import.meta.env.DEV) console.warn(`[work image] Could not decode ${src}`, error)
          resolve("")
        })
    }
    image.onerror = () => {
      if (import.meta.env.DEV) console.warn(`[work image] Request failed: ${src}`)
      resolve("")
    }
    image.src = src
  })
}

export function resolveWorkImage(work: Work): Promise<string> {
  const cached = imageCache.get(work.id)
  if (cached) return cached

  const candidates = work.image ? [work.image] : [`/art/${work.id}.png`, `/art/${work.id}.webp`]
  const placeholder = workPlaceholder(work.id)
  const result = (async () => {
    for (const candidate of candidates) {
      const real = await loadImage(candidate)
      if (real) return real
    }
    const fallback = await loadImage(placeholder)
    if (fallback) return fallback
    if (import.meta.env.DEV) console.error(`[work image] No usable image or placeholder for ${work.id}`)
    return placeholder
  })()
  imageCache.set(work.id, result)
  return result
}
