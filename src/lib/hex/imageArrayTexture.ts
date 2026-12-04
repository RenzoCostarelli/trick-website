import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from 'three'

import { HEX_ASPECT } from './shape'

interface ImageArrayOptions {
  /** Layer width in texels; height follows the hex aspect ratio */
  width?: number
  /**
   * Extra zoom when cover-fitting each image into its layer. Pushes ragged
   * edges of pre-cut artwork (like the hex-masked portfolio PNGs) outside
   * the shape.
   */
  overscan?: number
  signal?: AbortSignal
}

/**
 * Packs a list of images into one DataArrayTexture (one image per layer,
 * each cover-fit to the hex bounding box), so every hex instance can show
 * its own picture while the whole field stays a single draw call with a
 * single texture binding.
 *
 * Decoding happens off the main thread via createImageBitmap. An image
 * that fails to load leaves its layer transparent (the instance shows its
 * fill color) instead of failing the whole set.
 */
export async function loadImageArrayTexture(
  urls: readonly string[],
  { width = 512, overscan = 1, signal }: ImageArrayOptions = {},
): Promise<DataArrayTexture> {
  const height = Math.round(width / HEX_ASPECT)

  const results = await Promise.allSettled(urls.map((url) => decode(url, signal)))
  if (signal?.aborted) {
    for (const result of results) if (result.status === 'fulfilled') result.value.close()
    signal.throwIfAborted()
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('loadImageArrayTexture: 2D canvas unavailable')
  ctx.imageSmoothingQuality = 'high'

  const layerBytes = width * height * 4
  const data = new Uint8Array(layerBytes * urls.length)

  results.forEach((result, layer) => {
    if (result.status === 'rejected') {
      console.warn(`loadImageArrayTexture: ${urls[layer]} failed`, result.reason)
      return
    }
    const bitmap = result.value
    const scale = Math.max(width / bitmap.width, height / bitmap.height) * overscan
    const w = bitmap.width * scale
    const h = bitmap.height * scale
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h)
    data.set(ctx.getImageData(0, 0, width, height).data, layer * layerBytes)
    bitmap.close()
  })

  const texture = new DataArrayTexture(data, width, height, urls.length)
  texture.colorSpace = SRGBColorSpace
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  // Mips double as the blur levels for out-of-focus instances
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

async function decode(url: string, signal?: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return createImageBitmap(await response.blob())
}
