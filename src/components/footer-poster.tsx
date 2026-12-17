import { useEffect, useState } from "react"
import StrobeDivaFooter, { type StrobeColumn, type StrobeFigure, type StrobePalette } from "./strobe-footer"

/**
 * FooterPoster: the site's closing poster. A photocopied cut-out of Ashwin at his
 * laptop in front of a blue sun, a giant distressed ASHWIN wordmark, link columns
 * tracked small in the flanks. Colours follow the site's --paper / --ink / --blue,
 * in light and dark. The engine is strobe-footer.tsx.
 */

const FIGURE: StrobeFigure = {
  src: "/art/ashwin-typing.webp",
  alt: "Ashwin typing at a laptop, printed as a black and white photocopy",
  ratio: 1248 / 832,
  crop: [0.06, 0.12, 0.89, 0.985],
  head: [0.605, 0.258],
  backdrop: "light",
  tone: 0.4,
  front: true,
  grow: 0.02,
  hot: [0.433, 0.8, 0.2],
  arms: [
    {
      pivot: [0.553, 0.799],
      outline: [[0.3077, 0.7284], [0.3365, 0.7188], [0.3766, 0.7188], [0.4046, 0.7356], [0.4327, 0.7548], [0.4808, 0.7596], [0.5288, 0.7644], [0.5529, 0.7812], [0.5545, 0.8293], [0.5208, 0.8413], [0.4728, 0.8558], [0.4247, 0.8678], [0.3926, 0.8630], [0.3766, 0.8365], [0.3526, 0.8221], [0.3245, 0.8125], [0.3093, 0.7692]],
    },
  ],
}

const COLUMNS: StrobeColumn[] = [
  {
    title: "Index",
    links: [
      { label: "Projects", href: "#project-receipts" },
      { label: "Research", href: "#project-receipts" },
      { label: "Experience", href: "#project-receipts" },
    ],
  },
  {
    title: "Elsewhere",
    links: [
      { label: "GitHub", href: "https://github.com/Ashwin-A-00", external: true },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/ashwina00/", external: true },
      { label: "Portfolio", href: "https://portfolio-topaz-one-44.vercel.app", external: true },
    ],
  },
]

const FALLBACK: StrobePalette = {
  paper: "#EDE3CC",
  ink: "#14110F",
  accent: "#1E3A9F",
  figure: "#14110F",
  figureLight: "#F6F1E6",
  word: "#EDE3CC",
}

function readPalette(): StrobePalette {
  const css = getComputedStyle(document.documentElement)
  const get = (name: string, fallback: string) => {
    const v = css.getPropertyValue(name).trim()
    return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : fallback
  }
  const paper = get("--paper", FALLBACK.paper)
  return {
    paper,
    ink: get("--ink", FALLBACK.ink),
    accent: get("--blue", FALLBACK.accent),
    figure: "#14110F",
    figureLight: "#F6F1E6",
    word: paper,
  }
}

/** Re-reads the theme colours whenever the page flips between light and dark. */
function useSitePalette(): StrobePalette {
  const [pal, setPal] = useState<StrobePalette>(FALLBACK)
  useEffect(() => {
    const update = () => setPal(readPalette())
    update()
    const mo = new MutationObserver(update)
    mo.observe(document.documentElement, { attributes: true })
    mo.observe(document.body, { attributes: true })
    return () => mo.disconnect()
  }, [])
  return pal
}

export default function FooterPoster() {
  const palette = useSitePalette()
  return (
    <StrobeDivaFooter
      wordmark="ASHWIN"
      sealText="Ashwin · Design | Engineering ·"
      established="2027"
      labels={{ established: "Batch of" }}
      barcode="993762"
      columns={COLUMNS}
      copyright="© 2026 Ashwin · Kochi 9.93° N, 76.27° E"
      legalLinks={[]}
      legal={false}
      figure={FIGURE}
      arms={5}
      fanStep={-4.2}
      palette={palette}
      grit={0.55}
      height="100svh"
    />
  )
}
