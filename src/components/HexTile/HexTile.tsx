interface HexTileProps {
  className?: string
}

/**
 * Placeholder honeycomb tile — swap the fill for real partner/game art
 * when available. Sizing is controlled by the caller via className.
 */
export function HexTile({ className = '' }: HexTileProps) {
  return (
    <div
      className={`clip-hex flex aspect-square w-28 shrink-0 items-center justify-center bg-trick-dark md:w-36 ${className}`}
    />
  )
}
