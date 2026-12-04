import { Color, SRGBColorSpace } from 'three'

let probe: CanvasRenderingContext2D | null = null

/**
 * Resolves a CSS color token (e.g. `--color-trick-primary-500`) to a
 * THREE.Color in three's linear working space, so WebGL colors come from
 * the same `@theme` tokens as the rest of the site. Painting through a 1x1
 * canvas lets the browser convert any CSS color syntax (hex, oklch, ...).
 */
export function cssColor(variable: string): Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  if (!value) {
    console.warn(`cssColor: ${variable} is not defined`)
    return new Color(1, 0, 1)
  }

  if (!probe) {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    probe = canvas.getContext('2d', { willReadFrequently: true })
    if (!probe) return new Color(1, 0, 1)
  }

  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace)
}
