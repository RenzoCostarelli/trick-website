interface LogoProps {
  className?: string
}

/**
 * Placeholder brand mark — swap the <svg> for the real logo asset when
 * it's available. Keeps the "hexagon + wordmark" layout from the designs.
 */
export function Logo({ className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        className="h-8 w-8 text-trick-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" />
      </svg>
      <span className="font-trick-heading text-lg font-semibold tracking-wide text-trick-white">
        Trick
      </span>
    </div>
  )
}
