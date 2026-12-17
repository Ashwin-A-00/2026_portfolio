import { useEffect } from "react"
import FooterPoster from "./components/footer-poster"
import { HeroMinimal } from "./HeroMinimal"
import { Japan } from "./Japan"
import { Projects } from "./Projects"
import { TopBar } from "./TopBar"
import { content } from "./content"
import { startScroll } from "./lib/scroll-engine"
import { useTheme } from "./theme"

export default function App() {
  const { theme, toggleTheme } = useTheme()

  useEffect(() => startScroll(), [])

  return (
    <>
      <TopBar theme={theme} onToggle={toggleTheme} />
      <main>
        <HeroMinimal />
        <Projects />
        {content.showJapan ? <Japan /> : null}
      </main>
      <FooterPoster />
    </>
  )
}
