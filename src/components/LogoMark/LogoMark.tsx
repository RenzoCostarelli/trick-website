import type { SVGProps } from 'react'

import { ISO_PATHS } from './isoPaths'

type LogoMarkProps = Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'children'>

/**
 * The Trick iso (the hexagon mark, no text) as inline SVG, cropped tight to
 * its shape. Fills with currentColor; size it with a height or width class.
 * Decorative by default; pass aria-label + role="img" when it stands alone.
 */
export function LogoMark({ className = '', ...props }: LogoMarkProps) {
  return (
    <svg
      viewBox="12.7 10.7 51 54.4"
      fill="currentColor"
      aria-hidden={props['aria-label'] ? undefined : true}
      className={`aspect-[51/54.4] ${className}`}
      {...props}
    >
      {ISO_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
