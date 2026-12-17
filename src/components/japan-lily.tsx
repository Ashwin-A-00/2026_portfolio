import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { content } from "../content"
import { scrollToTarget, snapTo } from "../lib/scroll-engine"
import "./japan-lily.css"

type Point3 = [number, number, number]
type Curve = { points: Point3[]; base: Point3; width: number; kind: "petal" | "stamen" | "stem"; phase: number }
type Camera = { spin: number; elevation: number; size: number; x: number; y: number; stem: number }

const CAMERAS: Camera[] = [
  { spin: 0.2, elevation: 9, size: 0.86, x: 0, y: 0.3, stem: 1 },
  { spin: 1.4, elevation: 88, size: 0.9, x: 0, y: 0, stem: 0 },
  { spin: 2.3, elevation: 12, size: 0.27, x: 0, y: 0.4, stem: 0.3 },
  { spin: 3.1, elevation: -30, size: 0.86, x: 0, y: -0.65, stem: 0.06 },
  { spin: 4.1, elevation: 16, size: 1.02, x: 0.66, y: 0.2, stem: 1 },
  { spin: 5, elevation: -74, size: 0.86, x: 0, y: 0.58, stem: 0.04 },
]
const TALL_CAMERAS: Partial<Camera>[] = [
  { size: 0.9, y: 0.36 },
  { size: 0.9 },
  { size: 0.34, y: 0.44 },
  { size: 0.95, y: -0.42 },
  { size: 0.86, x: 0.5, y: 0.46 },
  { size: 0.96, y: 0.58 },
]
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const smooth = (value: number) => value * value * (3 - 2 * value)
const lerp = (a: number, b: number, amount: number) => a + (b - a) * amount
const normalize = (point: Point3): Point3 => {
  const length = Math.hypot(...point) || 1
  return [point[0] / length, point[1] / length, point[2] / length]
}
const add = (a: Point3, b: Point3): Point3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (point: Point3, amount: number): Point3 => [point[0] * amount, point[1] * amount, point[2] * amount]
const cross = (a: Point3, b: Point3): Point3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

function createFlower(): Curve[] {
  const curves: Curve[] = []
  for (let flower = 0; flower < 6; flower++) {
    const angle = (flower / 6) * Math.PI * 2
    const radial: Point3 = [Math.cos(angle), 0, Math.sin(angle)]
    const axis = normalize([radial[0] * 0.86, 0.52, radial[2] * 0.86])
    const side = normalize(cross(axis, [0, 1, 0]))
    const other = cross(axis, side)
    const base: Point3 = [radial[0] * 0.13, 0.08, radial[2] * 0.13]
    for (let petal = 0; petal < 6; petal++) {
      const turn = (petal / 6) * Math.PI * 2 + flower * 0.7
      const direction = add(scale(side, Math.cos(turn)), scale(other, Math.sin(turn)))
      const points: Point3[] = [base]
      let point = base
      for (let step = 1; step <= 42; step++) {
        const t = step / 42
        const bend = 0.48 + 2.55 * Math.pow(t, 1.2)
        point = add(point, scale(add(scale(direction, Math.sin(bend)), scale(axis, Math.cos(bend))), 1.6 / 42))
        points.push(point)
      }
      curves.push({ points, base, width: 0.075, kind: "petal", phase: flower * 0.8 + petal })
      const stamen: Point3[] = [base]
      point = base
      const end = normalize(add(scale(radial, 0.88), [0, -0.4, 0]))
      for (let step = 1; step <= 34; step++) {
        const t = step / 34
        point = add(point, scale(normalize(add(scale(axis, 1 - t), scale(end, t))), 2.05 / 34))
        stamen.push(point)
      }
      curves.push({ points: stamen, base, width: 0.012, kind: "stamen", phase: flower + petal * 0.3 })
    }
  }
  const stem: Point3[] = []
  for (let step = 0; step <= 38; step++) {
    const t = step / 38
    stem.push([Math.sin(t * 2.2) * 0.06, 0.04 - t * 4.5, Math.sin(t * 1.3) * 0.03])
  }
  curves.push({ points: stem, base: [0, 0, 0], width: 0.04, kind: "stem", phase: 0 })
  return curves
}

const VERTEX_SHADER = `
attribute vec2 a_position;
attribute float a_light;
varying float v_light;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); v_light = a_light; }
`
const FRAGMENT_SHADER = `
precision mediump float;
varying float v_light;
uniform vec3 u_chrome;
void main() {
  vec3 deep = vec3(0.06, 0.115, 0.36);
  vec3 blue = vec3(0.118, 0.227, 0.62);
  float tone = smoothstep(0.06, 0.96, v_light);
  float highlight = smoothstep(0.68, 1.0, v_light) * 0.52;
  gl_FragColor = vec4(mix(mix(deep, blue, tone), u_chrome, highlight), 1.0);
}
`

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const result = gl.createShader(type)
  if (!result) return null
  gl.shaderSource(result, source)
  gl.compileShader(result)
  if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
    gl.deleteShader(result)
    return null
  }
  return result
}

function colorChannels(color: string): [number, number, number] {
  const channels = color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number)
  return channels?.length === 3
    ? [channels[0] / 255, channels[1] / 255, channels[2] / 255]
    : [246 / 255, 241 / 255, 230 / 255]
}

function frameCamera(progress: number, tall: boolean): Camera {
  const at = clamp(progress) * (CAMERAS.length - 1)
  const index = Math.min(CAMERAS.length - 2, Math.floor(at))
  const t = smooth(at - index)
  const from = { ...CAMERAS[index], ...(tall ? TALL_CAMERAS[index] : {}) }
  const to = { ...CAMERAS[index + 1], ...(tall ? TALL_CAMERAS[index + 1] : {}) }
  return {
    spin: lerp(from.spin, to.spin, t),
    elevation: lerp(from.elevation, to.elevation, t),
    size: lerp(from.size, to.size, t),
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    stem: lerp(from.stem, to.stem, t),
  }
}

function project(point: Point3, curve: Curve, camera: Camera, spin: number, width: number, height: number, bloom: number, time: number, sway: boolean) {
  const flowerPoint: Point3 = curve.kind === "stem"
    ? [point[0], point[1] < 0 ? point[1] * camera.stem : point[1], point[2]]
    : [
        curve.base[0] + (point[0] - curve.base[0]) * bloom,
        curve.base[1] + (point[1] - curve.base[1]) * bloom,
        curve.base[2] + (point[2] - curve.base[2]) * bloom,
      ]
  const turn = camera.spin + spin
  const rx = flowerPoint[0] * Math.cos(turn) - flowerPoint[2] * Math.sin(turn)
  const rz = flowerPoint[0] * Math.sin(turn) + flowerPoint[2] * Math.cos(turn)
  const elevation = camera.elevation * Math.PI / 180
  const y = flowerPoint[1] * Math.cos(elevation) - rz * Math.sin(elevation)
  const z = flowerPoint[1] * Math.sin(elevation) + rz * Math.cos(elevation)
  const scaleFactor = Math.min(width, height) * 0.19 * camera.size
  const swayX = sway ? Math.sin(time * 0.65 + point[1]) * 0.012 : 0
  const swayY = sway ? Math.cos(time * 0.52 + point[2]) * 0.008 : 0
  return {
    x: width / 2 + camera.x * width * 0.5 + (rx + swayX) * scaleFactor,
    y: height / 2 - camera.y * height * 0.5 - (y + swayY) * scaleFactor,
    depth: z,
  }
}

export function JapanLily({ fontFamily = content.japan.fontFamily, sceneScroll = 0.9 }: { fontFamily?: string; sceneScroll?: number }) {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fallbackRef = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const coverFirstRef = useRef<HTMLSpanElement>(null)
  const coverLastRef = useRef<HTMLSpanElement>(null)
  const flankFirstRef = useRef<HTMLSpanElement>(null)
  const flankLastRef = useRef<HTMLSpanElement>(null)
  const [morph, setMorph] = useState<{
    start: [{ x: number; y: number }, { x: number; y: number }]
    end: [{ x: number; y: number }, { x: number; y: number }]
    scale: number
  } | null>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current
    const first = coverFirstRef.current
    const last = coverLastRef.current
    const flankFirst = flankFirstRef.current
    const flankLast = flankLastRef.current
    if (!stage || !first || !last || !flankFirst || !flankLast) return

    const measure = () => {
      const origin = stage.getBoundingClientRect()
      const point = (el: HTMLSpanElement) => {
        const rect = el.getBoundingClientRect()
        return { x: rect.left - origin.left, y: rect.top - origin.top }
      }
      const coverSize = parseFloat(getComputedStyle(first).fontSize)
      const flankSize = parseFloat(getComputedStyle(flankFirst).fontSize)
      setMorph({
        start: [point(first), point(last)],
        end: [point(flankFirst), point(flankLast)],
        scale: coverSize > 0 ? flankSize / coverSize : 1,
      })
    }
    measure()
    document.fonts?.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    const fallbackCanvas = fallbackRef.current
    if (!section || !stage || !canvas || !fallbackCanvas) return
    const curves = createFlower()
    const maxVertices = curves.reduce((sum, c) => sum + Math.max(0, c.points.length - 1) * 18, 0)
    const vertexData = new Float32Array(maxVertices)
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true })
    const vertex = gl && shader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fragment = gl && shader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    const program = gl && vertex && fragment ? gl.createProgram() : null
    let buffer: WebGLBuffer | null = null
    let chromeUniform: WebGLUniformLocation | null = null
    let positionAttribute = -1
    let lightAttribute = -1
    let glReady = false
    if (gl && vertex && fragment && program) {
      gl.attachShader(program, vertex)
      gl.attachShader(program, fragment)
      gl.linkProgram(program)
      glReady = gl.getProgramParameter(program, gl.LINK_STATUS)
      if (glReady) {
        gl.useProgram(program)
        buffer = gl.createBuffer()
        positionAttribute = gl.getAttribLocation(program, "a_position")
        lightAttribute = gl.getAttribLocation(program, "a_light")
        chromeUniform = gl.getUniformLocation(program, "u_chrome")
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      }
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
    }
    canvas.hidden = !glReady
    fallbackCanvas.hidden = glReady
    const context = fallbackCanvas.getContext("2d")
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reduced = reducedQuery.matches
    let visible = false
    let bloomedAt = 0
    let frameId = 0
    let last = performance.now()
    let elapsed = 0
    let spin = 0
    let velocity = 0
    let drag: { pointerId: number; x: number } | null = null
    let pointerX = 0
    let pointerY = 0
    let targetX = 0
    let targetY = 0
    let width = 1
    let height = 1
    let dpr = 1
    let stageRect: DOMRect | null = null
    let progress = 0
    let displayProgress = 0
    let activeFrame = -1
    let lockUntil = 0
    let entryLockUntil = 0
    let prevRectTop = section.getBoundingClientRect().top
    let scheduleRender = () => {}
    let chromeColor = [246 / 255, 241 / 255, 230 / 255] as [number, number, number]
    let chromeCssColor = "#F6F1E6"

    const measure = () => {
      const rect = (glReady ? canvas : fallbackCanvas).getBoundingClientRect()
      stageRect = stage.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      fallbackCanvas.width = Math.round(width * dpr)
      fallbackCanvas.height = Math.round(height * dpr)
    }
    const onScroll = () => {
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight
      const travel = Math.max(1, section.offsetHeight - vh)
      const now = performance.now()
      const movingDown = rect.top < prevRectTop - 1

      // Entry gate: any scroll (wheel, PageDown, trackpad) entering #japan from above locks onto Frame 1 first
      if (!reduced && movingDown && prevRectTop > 4 && rect.top <= vh * 0.92 && now >= lockUntil) {
        lockUntil = now + 900
        entryLockUntil = now + 900
        if (Math.abs(rect.top) > 4) {
          snapTo(rect.top + window.scrollY, 0.7)
        }
      }
      prevRectTop = rect.top

      const rawProgress = clamp(-rect.top / travel)
      const lockedToCover = !reduced && now < entryLockUntil && activeFrame <= 0
      const scrollProgress = lockedToCover ? 0 : rawProgress
      const next = lockedToCover ? 0 : Math.min(5, Math.floor(scrollProgress * 5 + 0.08))
      progress = reduced ? next / 5 : scrollProgress
      if (next !== activeFrame) {
        activeFrame = next
        setActive(next)
      }
      scheduleRender()
    }
    const onPointerMove = (event: PointerEvent) => {
      const rect = stageRect ?? stage.getBoundingClientRect()
      targetX = ((event.clientX - rect.left) / rect.width) * 2 - 1
      targetY = ((event.clientY - rect.top) / rect.height) * 2 - 1
      if (drag?.pointerId === event.pointerId) {
        velocity += (event.clientX - drag.x) * 0.004
        drag.x = event.clientX
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (reduced) return
      if (event.pointerType === "mouse" && event.button !== 0) return
      if ((event.target as HTMLElement).closest("a, button")) return
      drag = { pointerId: event.pointerId, x: event.clientX }
      stage.setPointerCapture?.(event.pointerId)
    }
    const onPointerUp = (event: PointerEvent) => {
      if (drag?.pointerId === event.pointerId) drag = null
    }
    const onReducedChange = (event: MediaQueryListEvent) => {
      reduced = event.matches
      setReducedMotion(reduced)
      onScroll()
    }
    const handleStep = (down: boolean, event: Event) => {
      const now = performance.now()
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight
      const travel = Math.max(1, section.offsetHeight - vh)
      const sectionTop = rect.top + window.scrollY

      if (now < lockUntil) {
        event.preventDefault()
        event.stopPropagation()
        return
      }

      const snapFrame = (frameIndex: number) => {
        event.preventDefault()
        event.stopPropagation()
        lockUntil = now + 950
        if (frameIndex === 0) entryLockUntil = now + 950
        snapTo(sectionTop + (travel * frameIndex) / 5, 1.05)
      }

      // Entering from the previous (tickets) section: one downscroll fills the screen with Frame 1
      if (down && rect.top > 4 && rect.top <= vh + 24) {
        snapFrame(0)
        return
      }

      // Re-entering from the footer below: one upscroll returns to Frame 6
      if (!down && rect.bottom < vh - 4 && rect.bottom >= -24) {
        snapFrame(5)
        return
      }

      // Inside the pinned release section: step one frame per scroll gesture
      if (rect.top <= 4 && rect.bottom >= vh - 4) {
        const currentFrame = Math.max(0, activeFrame)
        if (down && currentFrame < 5) {
          snapFrame(currentFrame + 1)
        } else if (!down && currentFrame > 0) {
          snapFrame(currentFrame - 1)
        }
      }
    }
    const onWheel = (event: WheelEvent) => {
      if (reduced || event.ctrlKey || Math.abs(event.deltaY) < 4) return
      handleStep(event.deltaY > 0, event)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (reduced) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return
      if (event.key === "PageDown" || event.key === "ArrowDown" || (event.key === " " && !event.shiftKey)) {
        handleStep(true, event)
      } else if (event.key === "PageUp" || event.key === "ArrowUp" || (event.key === " " && event.shiftKey)) {
        handleStep(false, event)
      }
    }

    const draw = (now: number) => {
      frameId = 0
      if (!visible || document.hidden) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      displayProgress = reduced
        ? progress
        : displayProgress + (progress - displayProgress) * (1 - Math.exp(-dt * 5.2))
      const camera = frameCamera(displayProgress, height > width * 1.05)
      pointerX += (targetX - pointerX) * (1 - Math.exp(-dt * 2.8))
      pointerY += (targetY - pointerY) * (1 - Math.exp(-dt * 2.8))
      if (!reduced) {
        elapsed += dt
        spin += velocity + dt * 0.022
        velocity *= Math.exp(-dt * 3.0)
      } else {
        velocity = 0
      }
      const bloom = reduced ? 1 : smooth(clamp((now - bloomedAt) / 2800))
      const turn = spin + (reduced ? 0 : pointerX * 0.09)
      camera.elevation += reduced ? 0 : pointerY * 3.0
      if (gl && glReady && buffer) {
        let vIdx = 0
        const invW = 2 / width
        const invH = 2 / height
        const minDim = Math.min(width, height) * 0.19 * camera.size
        for (const curve of curves) {
          const limit = curve.kind === "petal" ? Math.max(2, Math.floor(curve.points.length * bloom)) : curve.points.length
          const halfWidth = Math.max(0.55, curve.width * minDim)
          for (let index = 0; index < limit - 1; index++) {
            const first = project(curve.points[index], curve, camera, turn, width, height, bloom, elapsed, !reduced)
            const second = project(curve.points[index + 1], curve, camera, turn, width, height, bloom, elapsed, !reduced)
            const dx = second.x - first.x
            const dy = second.y - first.y
            const length = Math.hypot(dx, dy) || 1
            const ox = (-dy / length) * halfWidth
            const oy = (dx / length) * halfWidth
            const light = clamp(0.42 + Math.abs(dx / length) * 0.34 + Math.sin(index * 0.28 + curve.phase) * 0.22 + first.depth * 0.04)
            const x1a = (first.x - ox) * invW - 1
            const y1a = 1 - (first.y - oy) * invH
            const x1b = (first.x + ox) * invW - 1
            const y1b = 1 - (first.y + oy) * invH
            const x2a = (second.x - ox) * invW - 1
            const y2a = 1 - (second.y - oy) * invH
            const x2b = (second.x + ox) * invW - 1
            const y2b = 1 - (second.y + oy) * invH
            vertexData[vIdx++] = x1a; vertexData[vIdx++] = y1a; vertexData[vIdx++] = light
            vertexData[vIdx++] = x1b; vertexData[vIdx++] = y1b; vertexData[vIdx++] = light
            vertexData[vIdx++] = x2a; vertexData[vIdx++] = y2a; vertexData[vIdx++] = light
            vertexData[vIdx++] = x1b; vertexData[vIdx++] = y1b; vertexData[vIdx++] = light
            vertexData[vIdx++] = x2b; vertexData[vIdx++] = y2b; vertexData[vIdx++] = light
            vertexData[vIdx++] = x2a; vertexData[vIdx++] = y2a; vertexData[vIdx++] = light
          }
        }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, vertexData.subarray(0, vIdx), gl.DYNAMIC_DRAW)
        gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 12, 0)
        gl.enableVertexAttribArray(positionAttribute)
        gl.vertexAttribPointer(lightAttribute, 1, gl.FLOAT, false, 12, 8)
        gl.enableVertexAttribArray(lightAttribute)
        if (chromeUniform) gl.uniform3f(chromeUniform, ...chromeColor)
        gl.drawArrays(gl.TRIANGLES, 0, vIdx / 3)
      } else if (context) {
        context.setTransform(dpr, 0, 0, dpr, 0, 0)
        context.clearRect(0, 0, width, height)
        context.lineCap = "round"
        context.strokeStyle = "#1E3A9F"
        for (const curve of curves) {
          context.beginPath()
          curve.points.forEach((point, index) => {
            const projected = project(point, curve, camera, turn, width, height, bloom, elapsed, !reduced)
            if (index === 0) context.moveTo(projected.x, projected.y)
            else context.lineTo(projected.x, projected.y)
          })
          context.lineWidth = Math.max(1, curve.width * Math.min(width, height) * 0.38 * camera.size)
          context.stroke()
          context.globalAlpha = 0.38
          context.strokeStyle = chromeCssColor
          context.lineWidth = Math.max(0.5, context.lineWidth * 0.28)
          context.stroke()
          context.globalAlpha = 1
          context.strokeStyle = "#1E3A9F"
        }
      }
      if (!reduced) frameId = requestAnimationFrame(draw)
    }
    scheduleRender = () => {
      if (visible && !document.hidden && !frameId) frameId = requestAnimationFrame(draw)
    }
    const updateTheme = () => {
      chromeCssColor = getComputedStyle(stage).color
      chromeColor = colorChannels(chromeCssColor)
      scheduleRender()
    }
    const themeObserver = new MutationObserver(updateTheme)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
    updateTheme()
    const onResize = () => {
      measure()
      scheduleRender()
    }
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(stage)
    measure()
    setReducedMotion(reduced)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("wheel", onWheel, { passive: false, capture: true })
    window.addEventListener("keydown", onKeyDown, { passive: false, capture: true })
    window.addEventListener("resize", onResize)
    stage.addEventListener("pointermove", onPointerMove)
    stage.addEventListener("pointerdown", onPointerDown)
    stage.addEventListener("pointerup", onPointerUp)
    stage.addEventListener("pointercancel", onPointerUp)
    reducedQuery.addEventListener("change", onReducedChange)
    onScroll()
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !bloomedAt) bloomedAt = performance.now()
      last = performance.now()
      if (visible) scheduleRender()
      if (!visible || document.hidden) {
        cancelAnimationFrame(frameId)
        frameId = 0
      }
    }, { threshold: 0.01 })
    observer.observe(section)
    const visibilityChange = () => {
      last = performance.now()
      if (document.hidden) {
        cancelAnimationFrame(frameId)
        frameId = 0
      } else scheduleRender()
    }
    document.addEventListener("visibilitychange", visibilityChange)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      themeObserver.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("wheel", onWheel, { capture: true })
      window.removeEventListener("keydown", onKeyDown, { capture: true })
      window.removeEventListener("resize", onResize)
      stage.removeEventListener("pointermove", onPointerMove)
      stage.removeEventListener("pointerdown", onPointerDown)
      stage.removeEventListener("pointerup", onPointerUp)
      stage.removeEventListener("pointercancel", onPointerUp)
      reducedQuery.removeEventListener("change", onReducedChange)
      document.removeEventListener("visibilitychange", visibilityChange)
      if (gl) {
        if (buffer) gl.deleteBuffer(buffer)
        if (program) gl.deleteProgram(program)
      }
    }
  }, [])

  const japan = content.japan
  const jumpToFrame = (index: number) => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return
    const top = section.getBoundingClientRect().top + window.scrollY + (section.offsetHeight - window.innerHeight) * index / 5
    scrollToTarget(top)
  }

  return (
    <section
      ref={sectionRef}
      className="japan-lily"
      id="japan"
      aria-label={japan.ariaLabel}
      style={{ "--jl-display": fontFamily, "--jl-scene-height": `${100 * (1 + 5 * sceneScroll)}svh` } as React.CSSProperties}
    >
      <div ref={stageRef} className="japan-lily__stage">
        <div className="japan-lily__grain" aria-hidden="true" />
        <canvas ref={canvasRef} className="japan-lily__flower" aria-hidden="true" />
        <canvas ref={fallbackRef} className="japan-lily__flower japan-lily__flower--fallback" aria-hidden="true" />
        <div className="japan-lily__counter" aria-live="polite">{String(active + 1).padStart(2, "0")} / {japan.frameCount}</div>
        <nav className={`japan-lily__nav${active === 2 ? " japan-lily__nav--hidden" : ""}`} aria-label={japan.navLabel} aria-hidden={active === 2} inert={active === 2}>
          {japan.frames.map((frame, index) => (
            <button key={frame.nav} type="button" aria-label={frame.nav} aria-current={active === index ? "step" : undefined} onClick={() => jumpToFrame(index)}>
              <span className="japan-lily__tick" aria-hidden="true" />
              <span className="japan-lily__nav-label">{frame.nav}</span>
            </button>
          ))}
        </nav>

        <div className={`japan-lily__frame japan-lily__cover${active === 0 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 0}>
          {japan.cover.floats.map((item) => (
            <p key={item.position} className={`japan-lily__float japan-lily__float--${item.position}${"prominent" in item && item.prominent ? " japan-lily__float--prominent" : ""}${"blue" in item && item.blue ? " japan-lily__float--blue" : ""}`}>{item.text}</p>
          ))}
          <div className="japan-lily__cover-hero">
            <h2 className={`japan-lily__yonago${active >= 1 ? " is-split" : ""}`} aria-label={japan.cover.title}>
              {Array.from(japan.cover.title).map((letter, index) => (
                <span
                  ref={index === 0 ? coverFirstRef : index === japan.cover.title.length - 1 ? coverLastRef : undefined}
                  className={`japan-lily__letter japan-lily__letter--${index}`}
                  key={`${letter}-${index}`}
                >{letter}</span>
              ))}
            </h2>
            <p className="japan-lily__cover-role">{japan.cover.role}</p>
            <p className="japan-lily__cover-jp" lang="ja">{japan.cover.jp}</p>
          </div>
        </div>

        <div className={`japan-lily__frame japan-lily__crown${active === 1 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 1}>
          <h2 className="japan-lily__flanks" aria-label={japan.cover.title}>
            <span ref={flankFirstRef}>{japan.cover.title.slice(0, 1)}</span><span ref={flankLastRef}>{japan.cover.title.slice(-1)}</span>
          </h2>
        </div>

        <div className={`japan-lily__morph${active === 1 ? " is-active" : ""}`} aria-hidden="true">
          {morph ? ([0, 1] as const).map((i) => {
            const pos = active >= 1 ? morph.end[i] : morph.start[i]
            return <span key={i} style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${active >= 1 ? morph.scale : 1})` }}>{i === 0 ? japan.cover.title.slice(0, 1) : japan.cover.title.slice(-1)}</span>
          }) : null}
        </div>

        <div className={`japan-lily__frame japan-lily__facts${active === 2 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 2}>
          <div className="japan-lily__facts-grid">
            <div className="japan-lily__facts-col japan-lily__facts-col--left">
              {japan.facts.left.map((line) => <p key={line}>{line}</p>)}
            </div>
            <div className="japan-lily__facts-col japan-lily__facts-col--centre">
              <p className="japan-lily__facts-toa">{japan.facts.centre.word}</p>
              <p className="japan-lily__facts-software">{japan.facts.centre.sub}</p>
              <p>{japan.facts.centre.place}</p>
            </div>
            <div className="japan-lily__facts-col japan-lily__facts-col--right">
              {japan.facts.right.map((line) => <p key={line}>{line}</p>)}
            </div>
          </div>
          <p className="japan-lily__facts-bottom">{japan.facts.bottom}</p>
        </div>

        <div className={`japan-lily__frame japan-lily__route${active === 3 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 3}>
          <h2>{japan.route.lines.map((line) => <span key={line}>{line}</span>)}</h2>
          {"caption" in japan.route && typeof japan.route.caption === "string" ? <p>{japan.route.caption}</p> : null}
        </div>

        <div className={`japan-lily__frame japan-lily__bloom${active === 4 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 4}>
          <h2>{japan.bloom.lines.map((line) => <span key={line}>{line}</span>)}</h2>
          {"caption" in japan.bloom && typeof japan.bloom.caption === "string" ? <p>{japan.bloom.caption}</p> : null}
        </div>

        <div className={`japan-lily__frame japan-lily__close${active === 5 ? " is-active" : ""}`} aria-hidden={!reducedMotion && active !== 5}>
          <p className="japan-lily__close-line"><span>{japan.close.company}</span><i aria-hidden="true">·</i><span className="japan-lily__pin-word">{japan.close.place}<svg className="japan-lily__map-mark" viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="92" pathLength="1" /><path d="M18 110h184M110 110v92" pathLength="1" /></svg></span><i aria-hidden="true">·</i><span>{japan.close.year}</span></p>
        </div>
      </div>
    </section>
  )
}
