import {
  Color,
  type DataArrayTexture,
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  type ShaderMaterial,
  Vector3,
} from 'three'

import { createHexMaterial, type HexUniforms } from './hexMaterial'

export interface HexPose {
  x: number
  y: number
  z: number
  rotX: number
  rotY: number
  rotZ: number
  scale: number
}

export interface HexLook {
  /** Layer in the field's image array, -1 for no image */
  layer: number
  imageAlpha: number
  /** Edge blur in shape units (shape height = 1); also blurs the image */
  softness: number
  opacity: number
  /** Linear-space colors (THREE.Color), so they can be tweened as r/g/b */
  fill: Color
  fillAlpha: number
  borderFrom: Color
  borderTo: Color
  borderAlpha: number
  /**
   * The frame sits outside the shape: the same outline grown by
   * `borderWidth` and shifted by `borderShiftX/Y`, so it reads thin on one
   * side and thick on the other, like a hard shadow. All in shape units.
   */
  borderWidth: number
  borderShiftX: number
  borderShiftY: number
  /** Direction of the from -> to border gradient, radians (0 = left to right) */
  borderAngle: number
}

/**
 * One hex. Its transform is composed from independent channels, each owned
 * by a single system so they never fight over the same property:
 *  - base:   where the layout puts it (scale = height in world units)
 *  - motion: choreography offsets, tweened by GSAP
 *  - drift:  procedural idle motion, rewritten every frame
 * Positions and rotations add up, scales multiply. A physics body can take
 * over `base` later without touching the other two.
 */
export interface HexInstance {
  readonly base: HexPose
  readonly motion: HexPose
  readonly drift: HexPose
  readonly look: HexLook
}

export const createPose = (): HexPose => ({
  x: 0,
  y: 0,
  z: 0,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  scale: 1,
})

const createLook = (): HexLook => ({
  layer: -1,
  imageAlpha: 1,
  softness: 0,
  opacity: 1,
  fill: new Color(0, 0, 0),
  fillAlpha: 0,
  borderFrom: new Color(1, 1, 1),
  borderTo: new Color(1, 1, 1),
  borderAlpha: 0,
  borderWidth: 0.015,
  borderShiftX: 0,
  borderShiftY: 0,
  borderAngle: 0,
})

const _position = new Vector3()
const _euler = new Euler()
const _quaternion = new Quaternion()
const _scale = new Vector3()
const _matrix = new Matrix4()

/**
 * A set of logo-hex instances rendered as ONE InstancedMesh: one draw
 * call and one texture binding no matter how many hexes there are.
 *
 * The CPU side is plain mutable state (`instances`) that GSAP, procedural
 * code or a physics step can write to freely; `update()` composes it and
 * uploads it once per frame. Add `field.mesh` to any scene.
 */
export class HexField {
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>
  readonly uniforms: HexUniforms
  readonly instances: HexInstance[] = []

  private readonly capacity: number
  private readonly order: number[] = []
  private readonly depth: Float32Array
  private readonly aImage: InstancedBufferAttribute
  private readonly aFill: InstancedBufferAttribute
  private readonly aBorderFrom: InstancedBufferAttribute
  private readonly aBorderTo: InstancedBufferAttribute
  private readonly aBorderGeom: InstancedBufferAttribute

  constructor(capacity: number) {
    this.capacity = capacity
    this.depth = new Float32Array(capacity)

    const geometry = new PlaneGeometry(1, 1)
    const attribute = (name: string, size: number) => {
      const attr = new InstancedBufferAttribute(new Float32Array(capacity * size), size)
      attr.setUsage(DynamicDrawUsage)
      geometry.setAttribute(name, attr)
      return attr
    }
    this.aImage = attribute('aImage', 4)
    this.aFill = attribute('aFill', 4)
    this.aBorderFrom = attribute('aBorderFrom', 4)
    this.aBorderTo = attribute('aBorderTo', 4)
    this.aBorderGeom = attribute('aBorderGeom', 3)

    const { material, uniforms } = createHexMaterial()
    this.uniforms = uniforms

    this.mesh = new InstancedMesh(geometry, material, capacity)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.count = 0
    // Instances move every frame; culling against a stale bounding sphere
    // would pop them out. The whole field is one cheap draw call anyway.
    this.mesh.frustumCulled = false
  }

  add(look: Partial<HexLook> = {}): HexInstance {
    if (this.instances.length >= this.capacity) {
      throw new Error(`HexField is full (capacity ${this.capacity})`)
    }
    const instance: HexInstance = {
      base: createPose(),
      motion: createPose(),
      drift: createPose(),
      look: { ...createLook(), ...look },
    }
    this.instances.push(instance)
    this.mesh.count = this.instances.length
    return instance
  }

  /** The texture array `look.layer` indexes into (null while loading) */
  setImages(texture: DataArrayTexture | null): void {
    this.uniforms.uImages.value = texture
    if (texture) this.uniforms.uLayerSize.value.set(texture.image.width, texture.image.height)
  }

  /** Composes every instance's channels and uploads them. Call once per frame. */
  update(): void {
    const { instances, order, depth } = this
    const count = instances.length

    // Transparent instances must be drawn back to front. Sorting a few dozen
    // indices every frame keeps that true even while things fly around.
    order.length = count
    for (let i = 0; i < count; i++) {
      const { base, motion, drift } = instances[i]
      depth[i] = base.z + motion.z + drift.z
      order[i] = i
    }
    order.sort((a, b) => depth[a] - depth[b])

    for (let slot = 0; slot < count; slot++) {
      const { base, motion, drift, look } = instances[order[slot]]

      _position.set(base.x + motion.x + drift.x, base.y + motion.y + drift.y, depth[order[slot]])
      _euler.set(
        base.rotX + motion.rotX + drift.rotX,
        base.rotY + motion.rotY + drift.rotY,
        base.rotZ + motion.rotZ + drift.rotZ,
      )
      _quaternion.setFromEuler(_euler)
      _scale.setScalar(base.scale * motion.scale * drift.scale)
      this.mesh.setMatrixAt(slot, _matrix.compose(_position, _quaternion, _scale))

      this.aImage.setXYZW(slot, look.layer, look.imageAlpha, look.softness, look.opacity)
      this.aFill.setXYZW(slot, look.fill.r, look.fill.g, look.fill.b, look.fillAlpha)
      this.aBorderFrom.setXYZW(
        slot,
        look.borderFrom.r,
        look.borderFrom.g,
        look.borderFrom.b,
        look.borderAlpha,
      )
      this.aBorderTo.setXYZW(slot, look.borderTo.r, look.borderTo.g, look.borderTo.b, look.borderWidth)
      this.aBorderGeom.setXYZ(slot, look.borderAngle, look.borderShiftX, look.borderShiftY)
    }

    this.mesh.instanceMatrix.needsUpdate = true
    this.aImage.needsUpdate = true
    this.aFill.needsUpdate = true
    this.aBorderFrom.needsUpdate = true
    this.aBorderTo.needsUpdate = true
    this.aBorderGeom.needsUpdate = true
  }

  /** Frees GPU resources. The image texture belongs to whoever loaded it. */
  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.dispose()
  }
}
