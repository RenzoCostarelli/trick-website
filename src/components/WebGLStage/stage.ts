import { createContext, useContext, useEffect, useId, useMemo } from 'react'

/*
 * World-unit convention shared by every scene on the stage: at z = 0 the
 * camera sees exactly STAGE_VIEW_HEIGHT units from the bottom of the
 * viewport to the top, whatever its pixel size. So 1 unit = 10% of the
 * viewport height, and `STAGE_VIEW_HEIGHT / viewportHeightPx` converts CSS
 * pixels to world units on that plane. Things further away (negative z)
 * look smaller by STAGE_CAMERA_Z / (STAGE_CAMERA_Z - z).
 */
export const STAGE_VIEW_HEIGHT = 10
export const STAGE_CAMERA_Z = 20
export const STAGE_FOV = (2 * Math.atan(STAGE_VIEW_HEIGHT / 2 / STAGE_CAMERA_Z) * 180) / Math.PI

export interface StageApi {
  /** Scenes report whether they're on screen; the stage only renders while one is */
  setActive: (key: string, active: boolean) => void
}

export const StageContext = createContext<StageApi | null>(null)

/**
 * Returns a setter that marks the calling scene as visible or not. Inactive
 * scenes should also hide their objects: when the last one goes inactive
 * the stage renders one more (empty) frame and then stops.
 */
export function useStageActivity(): (active: boolean) => void {
  const stage = useContext(StageContext)
  if (!stage) throw new Error('useStageActivity must be used inside <WebGLStage>')
  const key = useId()

  useEffect(() => () => stage.setActive(key, false), [stage, key])

  return useMemo(() => (active: boolean) => stage.setActive(key, active), [stage, key])
}
