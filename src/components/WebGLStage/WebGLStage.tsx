import { type ReactNode, type RefObject, useEffect, useMemo, useRef } from 'react'
import { advance, Canvas, useThree } from '@react-three/fiber'

import { gsap } from '@/lib/gsap'

import { STAGE_CAMERA_Z, STAGE_FOV, type StageApi, StageContext } from './stage'

/**
 * Renders from gsap.ticker instead of R3F's own requestAnimationFrame, so
 * Lenis scrolling, GSAP tweens and the WebGL frame all advance in the same
 * tick, in that order: scenes that track DOM sections never lag a frame
 * behind the scroll position. Frames are skipped entirely while no scene
 * is on screen.
 */
function StageLoop({ active }: { active: RefObject<Set<string>> }) {
  const get = useThree((state) => state.get)

  useEffect(() => {
    let rendering = false
    const tick = (time: number) => {
      const anyActive = active.current.size > 0
      // After the last scene goes inactive, render once more so the canvas
      // is cleared instead of freezing on its final frame.
      if (!anyActive && !rendering) return
      rendering = anyActive
      advance(time, false, get())
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [active, get])

  return null
}

interface WebGLStageProps {
  children: ReactNode
}

/**
 * The page's single WebGL canvas: fixed behind the DOM for as long as the
 * page is mounted, shared by every 3D scene on it. One context, one render
 * loop and one set of compiled shaders, instead of a canvas per section.
 *
 * It's pointer-events-none so the DOM above stays fully interactive; scenes
 * listen to window pointer events themselves (pass R3F an `eventSource` if
 * a scene ever needs mesh-level raycast events).
 */
export function WebGLStage({ children }: WebGLStageProps) {
  const active = useRef(new Set<string>())

  const api = useMemo<StageApi>(
    () => ({
      setActive: (key, isActive) => {
        if (isActive) active.current.add(key)
        else active.current.delete(key)
      },
    }),
    [],
  )

  return (
    <StageContext value={api}>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh">
        <Canvas
          frameloop="never"
          dpr={[1, 2]}
          // The canvas is fixed, so page scroll never moves it
          resize={{ scroll: false }}
          // Shapes are antialiased analytically in their shaders, no MSAA needed
          gl={{ antialias: false, alpha: true, stencil: false, powerPreference: 'high-performance' }}
          camera={{ fov: STAGE_FOV, near: 0.1, far: 200, position: [0, 0, STAGE_CAMERA_Z] }}
        >
          <StageLoop active={active} />
          {children}
        </Canvas>
      </div>
    </StageContext>
  )
}
