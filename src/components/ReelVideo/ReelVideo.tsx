import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'

import { STAGE_VIEW_HEIGHT, useStageFrameRequest } from '@/components/WebGLStage'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'

import { ReelScene } from './scene'
import { type PanelLayout, parseClipPolygon, ReelSurface } from './surface'

// Pointer smoothing (1/s), and how fast the effect fades in / out on hover
const POINTER_RATE = 14
const HOVER_IN_RATE = 6
const HOVER_OUT_RATE = 3
// Below these the pointer / hover count as settled (panel px / 0-1)
const POINTER_EPSILON = 0.05
const HOVER_EPSILON = 1e-3

interface ReelVideoProps {
  /**
   * The DOM panel the footage fills. Its box (entrance transform included),
   * inline opacity (GSAP's autoAlpha) and clip-path outline are mirrored.
   * Once the first frame is drawn it gets `data-webgl`, so its own
   * background and <video> can step aside (`data-webgl:` /
   * `group-data-webgl:` variants).
   */
  panelRef: RefObject<HTMLElement | null>
  /** The panel's <video>: the texture source and where the footage sits */
  videoRef: RefObject<HTMLVideoElement | null>
}

/** What the DOM looked like this tick, read once and shared with the frame */
interface DomSnapshot {
  rect: DOMRect
  videoRect: DOMRect
  opacity: number
}

const sameBox = (a: DOMRect, b: DOMRect) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height

/**
 * The reel's footage drawn on the shared stage, so it can do what a DOM
 * <video> can't: under the cursor a honeycomb of logo hexes lifts off it,
 * each carrying its own patch of footage (see shaders.ts for the look).
 * The DOM keeps everything else (curtain, overlay, play button), painted
 * above the canvas inside the panel.
 *
 * Rendered on demand: the stage only draws a frame when the panel moved
 * (scroll, entrance, hover zoom), the video has a new frame, or tiles are
 * still moving. A still page costs the video's frame rate, not the
 * display's.
 */
export function ReelVideo({ panelRef, videoRef }: ReelVideoProps) {
  const groupRef = useRef<Group>(null)
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])
  const [scene] = useState(() => new ReelScene())
  const [layout, setLayout] = useState<PanelLayout | null>(null)
  const surface = useMemo(
    () => (layout ? new ReelSurface(layout, Math.min(window.devicePixelRatio, 2)) : null),
    [layout],
  )
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  const root = useThree((state) => state.scene)

  const pointer = useRef({ clientX: 0, clientY: 0, present: false, moved: false, x: 0, y: 0, hover: 0 })
  const onScreen = useRef(false)
  // This tick's DOM read, and the state last drawn, to tell when to render
  const snapshot = useRef<DomSnapshot | null>(null)
  const drawn = useRef<{ snapshot: DomSnapshot | null; onScreen: boolean; busy: boolean }>({
    snapshot: null,
    onScreen: false,
    busy: false,
  })

  useEffect(() => () => scene.dispose(), [scene])

  useEffect(() => {
    scene.setSurface(surface)
    return () => {
      scene.setSurface(null)
      surface?.dispose()
    }
  }, [scene, surface])

  // Compile both programs ahead of time (in parallel where supported), so
  // the reel scrolling into view doesn't stall a frame on shader compiles
  useEffect(() => {
    const group = groupRef.current
    if (!group || !surface) return
    gl.compileAsync(group, camera, root).catch((error: unknown) => console.error(error))
  }, [gl, camera, root, surface])

  // Layout size (transforms excluded) and outline; rebuilt only on resize
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const measure = () => {
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      if (!width || !height) return
      setLayout((previous) =>
        previous?.width === width && previous.height === height
          ? previous
          : { width, height, outline: parseClipPolygon(getComputedStyle(panel).clipPath, width, height) },
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    measure()
    return () => observer.disconnect()
  }, [panelRef])

  useEffect(() => {
    const video = videoRef.current
    const panel = panelRef.current
    if (!video || !panel) return
    scene.setVideo(video)
    return () => {
      scene.setVideo(null)
      panel.removeAttribute('data-webgl')
    }
  }, [panelRef, videoRef, scene])

  useIsomorphicLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: panel,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
          onScreen.current = isActive
          if (groupRef.current) groupRef.current.visible = isActive
        },
      })
    })
    return () => ctx.revert()
  }, [panelRef])

  useEffect(() => {
    if (reducedMotion) return
    const p = pointer.current
    const onPointerMove = (event: PointerEvent) => {
      // Touch would leave tiles stuck up after every tap
      if (event.pointerType !== 'mouse') return
      p.clientX = event.clientX
      p.clientY = event.clientY
      p.present = true
      p.moved = true
    }
    const onPointerLeave = () => {
      p.present = false
      p.moved = true
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [reducedMotion])

  // Runs every tick (after Lenis, before the stage decides to render)
  useStageFrameRequest(() => {
    const last = drawn.current
    snapshot.current = null
    if (!onScreen.current) {
      // One more frame after leaving, so the canvas is cleared
      if (last.onScreen) {
        last.onScreen = false
        return true
      }
      return false
    }

    const panel = panelRef.current
    const video = videoRef.current
    if (!panel || !video || !surface) return false

    const inline = panel.style.opacity
    const current: DomSnapshot = {
      rect: panel.getBoundingClientRect(),
      videoRect: video.getBoundingClientRect(),
      opacity: inline === '' ? 1 : Number(inline),
    }
    snapshot.current = current

    const newFrame = scene.pollVideo(video, performance.now())
    const previous = last.snapshot
    const moved =
      !previous ||
      !sameBox(previous.rect, current.rect) ||
      !sameBox(previous.videoRect, current.videoRect) ||
      previous.opacity !== current.opacity
    const p = pointer.current
    const pointerMoved = p.moved && (p.hover > 0 || isOver(p, current.rect))
    p.moved = false
    return !last.onScreen || newFrame || moved || pointerMoved || last.busy
  })

  useFrame((state, delta) => {
    const group = groupRef.current
    const panel = panelRef.current
    const video = videoRef.current
    const dom = snapshot.current
    if (!group?.visible || !panel || !video || !layout || !surface || !dom) return
    const last = drawn.current
    last.onScreen = true
    last.snapshot = dom

    // Map panel px onto the stage: rect is the transformed box (GSAP's
    // entrance y/scale included), layout the untransformed one
    const { width, height } = layout
    const { rect } = dom
    const scale = rect.width / width
    const unitsPerPx = STAGE_VIEW_HEIGHT / state.size.height
    group.position.set(
      (rect.left + rect.width / 2 - state.size.width / 2) * unitsPerPx,
      (state.size.height / 2 - rect.top - rect.height / 2) * unitsPerPx,
      0,
    )
    group.scale.setScalar(scale * unitsPerPx)

    const ready = scene.sync({ rect, width, height, opacity: dom.opacity, videoRect: dom.videoRect }, video)
    if (ready && !panel.hasAttribute('data-webgl')) panel.setAttribute('data-webgl', '')

    // Pointer in panel px; the effect fades in while it's over the panel.
    // Smoothed values snap once close, so a still cursor lets rendering stop
    const dt = Math.min(delta, 1 / 20)
    const p = pointer.current
    const x = (p.clientX - rect.left) / scale - width / 2
    const y = height / 2 - (p.clientY - rect.top) / scale
    const over = isOver(p, rect)
    // Entering snaps the smoothed pointer, so the lift doesn't sweep in from
    // wherever the cursor last left
    if (over && p.hover < 0.01) {
      p.x = x
      p.y = y
    }
    const follow = 1 - Math.exp(-dt * POINTER_RATE)
    p.x = Math.abs(x - p.x) < POINTER_EPSILON ? x : p.x + (x - p.x) * follow
    p.y = Math.abs(y - p.y) < POINTER_EPSILON ? y : p.y + (y - p.y) * follow
    const hoverTarget = over ? 1 : 0
    const rate = over ? HOVER_IN_RATE : HOVER_OUT_RATE
    p.hover += (hoverTarget - p.hover) * (1 - Math.exp(-dt * rate))
    if (Math.abs(hoverTarget - p.hover) < HOVER_EPSILON) p.hover = hoverTarget

    surface.update(p.x, p.y, p.hover, dt)

    const pointerSettled = p.hover === 0 || (p.x === x && p.y === y)
    last.busy = surface.moving || p.hover !== hoverTarget || !pointerSettled
  })

  return (
    <group ref={groupRef} visible={false}>
      {/* Drawn after the hero hexes, tiles over the footage */}
      <mesh
        geometry={scene.plane}
        material={scene.materials.plane}
        renderOrder={1}
        frustumCulled={false}
      />
      {surface && (
        <mesh
          geometry={surface.tiles}
          material={scene.materials.tiles}
          renderOrder={2}
          frustumCulled={false}
        />
      )}
    </group>
  )
}

function isOver(p: { clientX: number; clientY: number; present: boolean }, rect: DOMRect) {
  return (
    p.present &&
    p.clientX >= rect.left &&
    p.clientX <= rect.right &&
    p.clientY >= rect.top &&
    p.clientY <= rect.bottom
  )
}
