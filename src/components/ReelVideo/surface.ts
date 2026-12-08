import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
} from 'three'

import { type CutPanel, createCutPanel, sdCutPanel } from '@/lib/cutPanel'
import { HEX_WIDTH } from '@/lib/hex'
import { mulberry32 } from '@/lib/random'

import { TILE_REACH } from './shaders'

// Tile height relative to the panel width, clamped to a comfortable range
const TILE_PER_WIDTH = 1 / 24
const TILE_MIN = 40
const TILE_MAX = 80
/** Gap between neighbouring tiles, relative to the tile height */
const TILE_GAP = 0.07
/** Radius of the lifted area around the cursor, in tiles */
const LIFT_RADIUS = 2
// Lift response (1/s): rises quickly under the cursor, settles slowly
// behind it, so a moving cursor leaves a short trail
const RISE_RATE = 10
const SETTLE_RATE = 3.5

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1)
  return t * t * (3 - 2 * t)
}

/**
 * Everything sized to one panel layout: the panel's exact silhouette and
 * the tile grid (a honeycomb of logo hexes over the whole panel). Tiles
 * that cross the outline are pieces (hex ∩ panel): they lift like the rest
 * and, being lifted, can reach past the panel's edge. Rebuilt on resize.
 */
export class ReelSurface {
  readonly panel: CutPanel
  readonly tiles: InstancedBufferGeometry
  readonly tile: number
  readonly count: number
  /** True while some tile is still on its way: the scene keeps asking for frames */
  moving = false

  private readonly tileData: Float32Array
  private readonly amplitude: Float32Array
  private readonly lift: Float32Array
  private readonly liftAttribute: InstancedBufferAttribute
  private readonly radius: number

  constructor(width: number, height: number) {
    this.panel = createCutPanel(width, height)
    this.tile = Math.min(Math.max(width * TILE_PER_WIDTH, TILE_MIN), TILE_MAX)
    this.radius = LIFT_RADIUS * this.tile

    this.tileData = layoutHoneycomb(this.panel, this.tile)
    this.count = this.tileData.length / 3

    const random = mulberry32(11)
    this.amplitude = Float32Array.from({ length: this.count }, () => 0.75 + random() * 0.25)
    this.lift = new Float32Array(this.count)

    const quad = new PlaneGeometry(1, 1)
    this.tiles = new InstancedBufferGeometry()
    this.tiles.setIndex(quad.getIndex())
    this.tiles.setAttribute('position', quad.getAttribute('position'))
    this.tiles.instanceCount = this.count
    this.tiles.setAttribute('aTile', new InstancedBufferAttribute(this.tileData, 3))
    this.liftAttribute = new InstancedBufferAttribute(this.lift, 1)
    this.liftAttribute.setUsage(DynamicDrawUsage)
    this.tiles.setAttribute('aLift', this.liftAttribute)
  }

  /**
   * Eases every tile toward its target lift: a dome around the pointer
   * (panel px), scaled by `hover` (0-1) and a fixed per-tile amplitude so
   * the surface isn't perfectly even. Tiles snap once they're within a
   * hair of their target, so a still cursor lets the surface (and the
   * render loop) come to rest. Uploads only when something moved.
   */
  update(pointerX: number, pointerY: number, hover: number, dt: number): void {
    const { tileData, amplitude, lift, radius } = this
    const rise = 1 - Math.exp(-dt * RISE_RATE)
    const settle = 1 - Math.exp(-dt * SETTLE_RATE)
    let changed = false

    for (let i = 0; i < this.count; i++) {
      const current = lift[i]
      if (current === 0 && hover === 0) continue
      const distance = Math.hypot(tileData[i * 3] - pointerX, tileData[i * 3 + 1] - pointerY)
      const target = hover * amplitude[i] * (1 - smoothstep(radius * 0.2, radius, distance))
      let next = current + (target - current) * (target > current ? rise : settle)
      if (Math.abs(target - next) < 1e-3) next = target
      if (next === current) continue
      lift[i] = next
      changed = true
    }

    this.moving = changed
    if (changed) this.liftAttribute.needsUpdate = true
  }

  dispose(): void {
    this.tiles.dispose()
  }
}

/**
 * Pointy-top honeycomb centered on the panel, as (x, y, edge) per tile.
 * The logo shape is a sharp hexagon grown by its corner radius, so it
 * tiles on the lattice of a hexagon whose apothem is half its width (plus
 * half the gap). Every tile whose hex touches the panel is kept; `edge`
 * marks the ones the outline may cut (or that may draw past it), so only
 * those pay for the panel distance in the shader.
 *
 * Rows run top to bottom and left to right: with the light from the
 * top-left, each tile's wall and shadow then only ever fall on tiles drawn
 * after it.
 */
function layoutHoneycomb(panel: CutPanel, tile: number) {
  const apothem = (HEX_WIDTH / 2 + TILE_GAP / 2) * tile
  const colStep = apothem * 2
  const rowStep = apothem * Math.sqrt(3)
  const cols = Math.ceil(panel.width / colStep) + 2
  const rows = Math.ceil(panel.height / rowStep) + 2
  // A hex fits in a circle of radius 0.5 tile; with everything it draws
  // when lifted (cap shift, wall, shadow), in one of 0.5 + reach
  const hexRadius = 0.5 * tile
  const drawRadius = (0.5 + TILE_REACH) * tile

  const data: number[] = []
  for (let row = 0; row < rows; row++) {
    const y = ((rows - 1) / 2 - row) * rowStep
    const shift = row % 2 ? apothem : 0
    for (let col = 0; col < cols; col++) {
      const x = (col - (cols - 1) / 2) * colStep + shift - apothem / 2
      const distance = sdCutPanel(panel, x, y)
      if (distance > hexRadius) continue
      data.push(x, y, distance > -drawRadius ? 1 : 0)
    }
  }
  return new Float32Array(data)
}
