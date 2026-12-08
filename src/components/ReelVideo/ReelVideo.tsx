import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'

import { STAGE_VIEW_HEIGHT, useStageFrameRequest } from '@/components/WebGLStage'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'

import { ReelScene } from './scene'
import { ReelSurface } from './surface'

// Pointer smoothing (1/s), and how fast the lift fades in / out on hover
const POINTER_RATE = 14
const HOVER_IN_RATE = 6
const HOVER_OUT_RATE = 3
/** How fast the darkening gradient lightens / returns (1/s), ~0.7s like the CSS it replaced */
const LIGHT_RATE = 5
// Below these the pointer / hover count as settled (panel px / 0-1)
const POINTER_EPSILON = 0.05
const SETTLE_EPSILON = 1e-3

interface ReelVideoProps {
  /**
   * The DOM panel the footage fills: its box (entrance transform included)
   * and inline opacity (GSAP's autoAlpha) are mirrored, its size drives
   * the silhouette. Once the first frame is drawn it gets `data-webgl`, so
   * its own fallback layers step aside (`data-webgl:` /
   * `group-data-webgl:` variants).
   */
  panelRef: RefObject<HTMLElement | null>
  /** The panel's <video>: the texture source and where the footage sits */
  videoRef: RefObject<HTMLVideoElement | null>
  /** The entrance curtain GSAP scales from the right: its scaleX is drawn here */
  wipeRef: RefObject<HTMLElement | null>
}

/** What the DOM looked like this tick, read once and shared with the frame */
interface DomSnapshot {
  rect: DOMRect
  videoRect: DOMRect
  opacity: number
  wipe: number
  focused: boolean
}

const sameBox = (a: DOMRect, b: DOMRect) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height

/** Exponential ease toward a target that snaps once within epsilon */
const approach = (value: number, target: number, rate: number, dt: number, epsilon: number) => {
  const next = value + (target - value) * (1 - Math.exp(-dt * rate))
  return Math.abs(target - next) < epsilon ? target : next
}

/**
 * The reel panel drawn on the shared stage, all of it: the silhouette
 * (lib/cutPanel), footage, darkening gradient and entrance curtain. Under
 * the cursor a honeycomb of logo hexes lifts off the footage, each tile
 * carrying its own patch of it (see shaders.ts); tiles on the edge are
 * pieces of the panel and can reach past it. The DOM keeps the button
 * (click, focus) and the play button, painted above the canvas.
 *
 * Rendered on demand: the stage only draws a frame when the panel moved
 * (scroll, entrance, hover zoom), the curtain or video changed, or tiles
 * are still moving. A still page costs the video's frame rate, not the
 * display's.
 */
export function ReelVideo({ panelRef, videoRef, wipeRef }: ReelVideoProps) {
  const groupRef = useRef<Group>(null)
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])
  const [scene] = useState(() => new ReelScene())
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const surface = useMemo(() => (size ? new ReelSurface(size.width, size.height) : null), [size])
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  const root = useThree((state) => state.scene)

  const pointer = useRef({
    clientX: 0,
    clientY: 0,
    present: false,
    moved: false,
    x: 0,
    y: 0,
    hover: 0,
    light: 0,
  })
  const onScreen = useRef(false)
  const focused = useRef(false)
  // This tick's DOM read, and the state last drawn, to tell when to render
  const snapshot = useRef<DomSnapshot | null>(null)
  const drawn = useRef<{ snapshot: DomSnapshot | null; onScreen: boolean; busy: boolean }>({
    snapshot: null,
    onScreen: false,
    busy: false,
  })

  useEffect(() => () => scene.dispose(), [scene])

  useEffect(() => {
    if (!surface) return
    scene.setSurface(surface)
    return () => surface.dispose()
  }, [scene, surface])

  // Compile both programs ahead of time (in parallel where supported), so
  // the reel scrolling into view doesn't stall a frame on shader compiles
  useEffect(() => {
    const group = groupRef.current
    if (!group || !surface) return
    gl.compileAsync(group, camera, root).catch((error: unknown) => console.error(error))
  }, [gl, camera, root, surface])

  // Layout size (transforms excluded); the surface is rebuilt only on resize
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const measure = () => {
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      if (!width || !height) return
      setSize((previous) =>
        previous?.width === width && previous.height === height ? previous : { width, height },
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

  // Keyboard focus lightens the footage like hover does (no lift: that
  // follows the cursor)
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const onFocus = () => {
      focused.current = panel.matches(':focus-visible')
    }
    const onBlur = () => {
      focused.current = false
    }
    panel.addEventListener('focus', onFocus)
    panel.addEventListener('blur', onBlur)
    return () => {
      panel.removeEventListener('focus', onFocus)
      panel.removeEventListener('blur', onBlur)
    }
  }, [panelRef])

  useIsomorphicLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: panel,
        // Lifted edge tiles can reach a few px past the panel
        start: 'top bottom+=40',
        end: 'bottom top-=40',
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
    const wipe = wipeRef.current
    const current: DomSnapshot = {
      rect: panel.getBoundingClientRect(),
      videoRect: video.getBoundingClientRect(),
      opacity: inline === '' ? 1 : Number(inline),
      // GSAP keeps transforms cached, so this is no style read
      wipe: wipe ? Number(gsap.getProperty(wipe, 'scaleX')) : 0,
      focused: focused.current,
    }
    snapshot.current = current

    const newFrame = scene.pollVideo(video, performance.now())
    const previous = last.snapshot
    const changed =
      !previous ||
      !sameBox(previous.rect, current.rect) ||
      !sameBox(previous.videoRect, current.videoRect) ||
      previous.opacity !== current.opacity ||
      previous.wipe !== current.wipe ||
      previous.focused !== current.focused
    const p = pointer.current
    const pointerMoved = p.moved && (p.hover > 0 || p.light > 0 || isOver(p, current.rect))
    p.moved = false
    return !last.onScreen || newFrame || changed || pointerMoved || last.busy
  })

  useFrame((state, delta) => {
    const group = groupRef.current
    const panel = panelRef.current
    const video = videoRef.current
    const dom = snapshot.current
    if (!group?.visible || !panel || !video || !size || !surface || !dom) return
    const last = drawn.current
    last.onScreen = true
    last.snapshot = dom

    // Map panel px onto the stage: rect is the transformed box (GSAP's
    // entrance y/scale included), size the untransformed one
    const { width, height } = size
    const { rect } = dom
    const scale = rect.width / width
    const unitsPerPx = STAGE_VIEW_HEIGHT / state.size.height
    group.position.set(
      (rect.left + rect.width / 2 - state.size.width / 2) * unitsPerPx,
      (state.size.height / 2 - rect.top - rect.height / 2) * unitsPerPx,
      0,
    )
    group.scale.setScalar(scale * unitsPerPx)

    // Pointer in panel px. Smoothed values snap once close, so a still
    // cursor lets rendering stop
    const dt = Math.min(delta, 1 / 20)
    const p = pointer.current
    const x = (p.clientX - rect.left) / scale - width / 2
    const y = height / 2 - (p.clientY - rect.top) / scale
    const over = isOver(p, rect)
    // Tiles only lift once the curtain is gone; entering snaps the smoothed
    // pointer, so the lift doesn't sweep in from where the cursor last left
    const lifting = over && dom.wipe === 0
    if (lifting && p.hover < 0.01) {
      p.x = x
      p.y = y
    }
    p.x = approach(p.x, x, POINTER_RATE, dt, POINTER_EPSILON)
    p.y = approach(p.y, y, POINTER_RATE, dt, POINTER_EPSILON)
    const hoverTarget = lifting ? 1 : 0
    p.hover = approach(p.hover, hoverTarget, lifting ? HOVER_IN_RATE : HOVER_OUT_RATE, dt, SETTLE_EPSILON)
    const lightTarget = over || dom.focused ? 1 : 0
    p.light = approach(p.light, lightTarget, LIGHT_RATE, dt, SETTLE_EPSILON)

    const ready = scene.sync(
      {
        rect,
        width,
        height,
        opacity: dom.opacity,
        videoRect: dom.videoRect,
        wipe: dom.wipe,
        light: p.light,
      },
      video,
    )
    if (ready && !panel.hasAttribute('data-webgl')) panel.setAttribute('data-webgl', '')

    surface.update(p.x, p.y, p.hover, dt)

    const pointerSettled = p.hover === 0 || (p.x === x && p.y === y)
    last.busy =
      surface.moving || p.hover !== hoverTarget || p.light !== lightTarget || !pointerSettled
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
