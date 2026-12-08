import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  PlaneGeometry,
} from 'three'

import { HEX_WIDTH } from '@/lib/hex'
import { mulberry32 } from '@/lib/random'

import { TILE_REACH } from './shaders'

/** Panel silhouette as 0-1 points (y down), read off its CSS clip-path */
export type PanelOutline = [number, number][]

/**
 * Parses a computed `polygon(...)` clip-path into 0-1 points, so the CSS
 * utility (clip-rounded-mask) stays the only definition of the shape.
 * Returns null for anything else (no clip, shape(), calc()), which falls
 * back to the plain rectangle.
 */
export function parseClipPolygon(clipPath: string, width: number, height: number): PanelOutline | null {
  const match = /^polygon\((.*)\)$/.exec(clipPath.trim())
  if (!match) return null

  const toUnit = (token: string, size: number) => {
    if (token.endsWith('%')) return parseFloat(token) / 100
    if (token.endsWith('px') || token === '0') return parseFloat(token) / size
    return Number.NaN
  }

  const points: PanelOutline = []
  for (const pair of match[1].split(',')) {
    const tokens = pair.trim().split(/\s+/)
    if (tokens.length === 1 && (tokens[0] === 'nonzero' || tokens[0] === 'evenodd')) continue
    if (tokens.length !== 2) return null
    const x = toUnit(tokens[0], width)
    const y = toUnit(tokens[1], height)
    if (Number.isNaN(x) || Number.isNaN(y)) return null
    points.push([x, y])
  }
  return points.length >= 3 ? points : null
}

export interface PanelLayout {
  width: number
  height: number
  outline: PanelOutline | null
}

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
 * Everything sized to one panel layout: the silhouette mask and the tile
 * grid (a honeycomb of logo hexes covering the panel, minus the ones that
 * would draw past its outline). Rebuilt when the panel resizes.
 */
export class ReelSurface {
  readonly mask: CanvasTexture
  readonly tiles: InstancedBufferGeometry
  readonly tile: number
  readonly count: number

  private readonly centers: Float32Array
  private readonly amplitude: Float32Array
  private readonly lift: Float32Array
  private readonly liftAttribute: InstancedBufferAttribute
  private readonly radius: number

  constructor({ width, height, outline }: PanelLayout, pixelRatio: number) {
    const canvas = drawMask(width, height, outline, pixelRatio)
    this.mask = new CanvasTexture(canvas)
    this.mask.minFilter = LinearFilter
    this.mask.generateMipmaps = false

    this.tile = Math.min(Math.max(width * TILE_PER_WIDTH, TILE_MIN), TILE_MAX)
    this.radius = LIFT_RADIUS * this.tile

    const inside = maskSampler(canvas, width, height)
    const centers = layoutHoneycomb(width, height, this.tile, inside)
    this.count = centers.length / 2
    this.centers = centers

    const random = mulberry32(11)
    this.amplitude = Float32Array.from({ length: this.count }, () => 0.75 + random() * 0.25)
    this.lift = new Float32Array(this.count)

    const quad = new PlaneGeometry(1, 1)
    this.tiles = new InstancedBufferGeometry()
    this.tiles.setIndex(quad.getIndex())
    this.tiles.setAttribute('position', quad.getAttribute('position'))
    this.tiles.instanceCount = this.count
    this.tiles.setAttribute('aCenter', new InstancedBufferAttribute(centers, 2))
    this.liftAttribute = new InstancedBufferAttribute(this.lift, 1)
    this.liftAttribute.setUsage(DynamicDrawUsage)
    this.tiles.setAttribute('aLift', this.liftAttribute)
  }

  /** True while some tile is still on its way: the scene keeps asking for frames */
  moving = false

  /**
   * Eases every tile toward its target lift: a dome around the pointer
   * (panel px), scaled by `hover` (0-1) and a fixed per-tile amplitude so
   * the surface isn't perfectly even. Tiles snap once they're within a
   * hair of their target, so a still cursor lets the surface (and the
   * render loop) come to rest. Uploads only when something moved.
   */
  update(pointerX: number, pointerY: number, hover: number, dt: number): void {
    const { centers, amplitude, lift, radius } = this
    const rise = 1 - Math.exp(-dt * RISE_RATE)
    const settle = 1 - Math.exp(-dt * SETTLE_RATE)
    let changed = false

    for (let i = 0; i < this.count; i++) {
      const current = lift[i]
      if (current === 0 && hover === 0) continue
      const distance = Math.hypot(centers[i * 2] - pointerX, centers[i * 2 + 1] - pointerY)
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
    this.mask.dispose()
    this.tiles.dispose()
  }
}

function drawMask(width: number, height: number, outline: PanelOutline | null, pixelRatio: number) {
  const scale = Math.min(pixelRatio, 2048 / width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return canvas

  context.fillStyle = '#fff'
  if (!outline) {
    context.fillRect(0, 0, canvas.width, canvas.height)
    return canvas
  }
  context.beginPath()
  outline.forEach(([x, y], i) => {
    if (i === 0) context.moveTo(x * canvas.width, y * canvas.height)
    else context.lineTo(x * canvas.width, y * canvas.height)
  })
  context.closePath()
  context.fill()
  return canvas
}

/** Tests a point (panel px, centered, y up) against the drawn silhouette */
function maskSampler(canvas: HTMLCanvasElement, width: number, height: number) {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const pixels = context?.getImageData(0, 0, canvas.width, canvas.height).data
  return (x: number, y: number) => {
    if (!pixels) return Math.abs(x) <= width / 2 && Math.abs(y) <= height / 2
    const px = Math.floor(((x + width / 2) / width) * canvas.width)
    const py = Math.floor(((height / 2 - y) / height) * canvas.height)
    if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return false
    return pixels[(py * canvas.width + px) * 4 + 3] > 250
  }
}

/**
 * Pointy-top honeycomb centered on the panel. The logo shape is a sharp
 * hexagon grown by its corner radius, so it tiles on the lattice of a
 * hexagon whose apothem is half its width (plus half the gap). Rows run
 * top to bottom and left to right: with the light from the top-left, each
 * tile's wall and shadow then only ever fall on tiles drawn after it.
 */
function layoutHoneycomb(
  width: number,
  height: number,
  tile: number,
  inside: (x: number, y: number) => boolean,
) {
  const apothem = (HEX_WIDTH / 2 + TILE_GAP / 2) * tile
  const colStep = apothem * 2
  const rowStep = apothem * Math.sqrt(3)
  const cols = Math.ceil(width / colStep) + 1
  const rows = Math.ceil(height / rowStep) + 1
  // Everything a tile draws must stay inside the panel's outline
  const reach = (0.5 + TILE_REACH) * tile
  const probes = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2
    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const
  })

  const centers: number[] = []
  for (let row = 0; row < rows; row++) {
    const y = ((rows - 1) / 2 - row) * rowStep
    const shift = row % 2 ? apothem : 0
    for (let col = 0; col < cols; col++) {
      const x = (col - (cols - 1) / 2) * colStep + shift - apothem / 2
      if (!inside(x, y)) continue
      if (probes.every(([dx, dy]) => inside(x + dx, y + dy))) centers.push(x, y)
    }
  }
  return new Float32Array(centers)
}
