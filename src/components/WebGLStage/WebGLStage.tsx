import { type ReactNode, type RefObject, useEffect, useMemo, useRef } from 'react'
import { advance, Canvas, useThree } from '@react-three/fiber'

import { gsap } from '@/lib/gsap'

import { STAGE_CAMERA_Z, STAGE_FOV, type StageApi, StageContext } from './stage'

/**
 * Renders from gsap.ticker instead of R3F's own requestAnimationFrame, so
 * Lenis scrolling, GSAP tweens and the WebGL frame all advance in the same
 * tick, in that order: scenes that track DOM sections never lag a frame
 * behind the scroll position. Frames are skipped entirely while no scene
 * is active and no on-demand scene asked for one (see stage.ts).
 */
interface StageLoopProps {
  active: RefObject<Set<string>>
  requests: RefObject<Set<() => boolean>>
}

function StageLoop({ active, requests }: StageLoopProps) {
  const get = useThree((state) => state.get)

  useEffect(() => {
    let wasActive = false
    const tick = (time: number) => {
      const anyActive = active.current.size > 0
      let needed = anyActive
      // Every check runs, even once a frame is already needed: they compare
      // against what they last drew and must see every tick
      for (const needsFrame of requests.current) {
        if (needsFrame()) needed = true
      }
      // After the last active scene goes inactive, render once more so the
      // canvas is cleared instead of freezing on its final frame (on-demand
      // scenes ask for their own clearing frame)
      const clearing = wasActive && !anyActive
      wasActive = anyActive
      if (!needed && !clearing) return
      advance(time, false, get())
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [active, requests, get])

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
  const requests = useRef(new Set<() => boolean>())

  const api = useMemo<StageApi>(
    () => ({
      setActive: (key, isActive) => {
        if (isActive) active.current.add(key)
        else active.current.delete(key)
      },
      addFrameRequest: (check) => {
        requests.current.add(check)
        return () => {
          requests.current.delete(check)
        }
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
          <StageLoop active={active} requests={requests} />
          {children}
        </Canvas>
      </div>
    </StageContext>
  )
}
