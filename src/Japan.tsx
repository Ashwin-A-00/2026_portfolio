import { JapanLily } from "./components/japan-lily"
import { content } from "./content"

export function Japan() {
  return <JapanLily fontFamily={content.japan.fontFamily} sceneScroll={0.9} />
}
