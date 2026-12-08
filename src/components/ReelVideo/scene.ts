import { LinearFilter, PlaneGeometry, SRGBColorSpace, VideoTexture } from 'three'

import { setCutPanelUniforms } from '@/lib/cutPanel'

import { createReelMaterials, createReelUniforms, type ReelUniforms } from './shaders'
import type { ReelSurface } from './surface'

/**
 * VideoTexture flags a new upload from requestVideoFrameCallback, i.e. at
 * the footage's own frame rate. Browsers may throttle that callback for a
 * video that isn't painted (ours is hidden once WebGL draws it), so if a
 * playing video goes this long without one, a frame is pulled anyway:
 * uploads stay near the video's rate (~24-30/s), never one per tick.
 */
const FRAME_FALLBACK_MS = 45

export interface PanelFrame {
  /** The panel's box on screen, transforms included */
  rect: DOMRect
  /** The panel's layout size (no transforms) */
  width: number
  height: number
  /** The panel's CSS opacity */
  opacity: number
  /** The <video> element's box on screen */
  videoRect: DOMRect
  /** Width of the entrance curtain still covering the panel (1 -> 0) */
  wipe: number
  /** 0 at rest, 1 while the panel is hovered or focused */
  light: number
}

/**
 * GPU side of the reel: shared uniforms, both materials, the footage
 * texture. Plain mutable state the component writes through these methods,
 * like HexField for the hero.
 */
export class ReelScene {
  readonly uniforms: ReelUniforms = createReelUniforms()
  readonly materials = createReelMaterials(this.uniforms)
  readonly plane = new PlaneGeometry(1, 1)
  private texture: VideoTexture | null = null
  private seenVersion = -1
  private seenAt = 0
  private drawnVersion = -1

  setSurface(surface: ReelSurface): void {
    setCutPanelUniforms(this.uniforms, surface.panel)
    this.uniforms.uTile.value = surface.tile
  }

  setVideo(video: HTMLVideoElement | null): void {
    this.texture?.dispose()
    this.texture = null
    this.uniforms.uHasVideo.value = 0
    this.seenVersion = -1
    this.drawnVersion = -1
    if (video) {
      this.texture = new VideoTexture(video)
      // Uploaded as RGBA8 regardless (see the decode in shaders.ts); this
      // only tells three what the bytes are
      this.texture.colorSpace = SRGBColorSpace
      this.texture.minFilter = LinearFilter
      this.texture.generateMipmaps = false
    }
    this.uniforms.uVideo.value = this.texture
  }

  /**
   * Called every tick, rendered or not. Returns true when the footage has
   * a frame the canvas hasn't shown yet.
   */
  pollVideo(video: HTMLVideoElement, now: number): boolean {
    const texture = this.texture
    if (!texture || video.readyState < video.HAVE_CURRENT_DATA) return false
    if (this.uniforms.uHasVideo.value === 0 && this.drawnVersion === -1) {
      // First frame, even if the video never plays (reduced motion)
      texture.needsUpdate = true
    } else if (!video.paused && now - this.seenAt > FRAME_FALLBACK_MS) {
      texture.needsUpdate = true
    }
    if (texture.version !== this.seenVersion) {
      this.seenVersion = texture.version
      this.seenAt = now
    }
    return texture.version !== this.drawnVersion
  }

  /**
   * Mirrors the DOM panel for the frame about to render. Returns true once
   * the footage has a frame on the GPU (the DOM <video> can hide then).
   */
  sync(frame: PanelFrame, video: HTMLVideoElement): boolean {
    const { rect, width, height, videoRect } = frame
    const u = this.uniforms
    const scale = rect.width / width
    u.uPanelSize.value.set(width, height)
    u.uOpacity.value = frame.opacity
    u.uWipe.value = frame.wipe
    u.uLight.value = frame.light
    // The <video> box carries the entrance zoom and the hover zoom
    u.uVideoRect.value.set(
      (videoRect.left - rect.left) / scale - width / 2,
      height / 2 - (videoRect.bottom - rect.top) / scale,
      videoRect.width / scale,
      videoRect.height / scale,
    )

    const texture = this.texture
    if (!texture || texture.version === 0 || video.readyState < video.HAVE_CURRENT_DATA) return false
    this.drawnVersion = texture.version
    u.uVideoSize.value.set(video.videoWidth, video.videoHeight)
    u.uHasVideo.value = 1
    return true
  }

  dispose(): void {
    this.setVideo(null)
    this.materials.plane.dispose()
    this.materials.tiles.dispose()
    this.plane.dispose()
  }
}
