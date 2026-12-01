interface PlusIconProps {
  /** Color comes from a Tailwind text-* class (border and bars use currentColor) */
  className?: string
}

export function PlusIcon({ className = 'text-trick-white' }: PlusIconProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative block size-7 shrink-0 rounded-[5px] border-2 border-current ${className}`}
    >
      <span className="absolute top-1/2 left-1/2 h-0.5 w-3 -translate-1/2 bg-current" />
      <span className="absolute top-1/2 left-1/2 h-3 w-0.5 -translate-1/2 bg-current" />
    </span>
  )
}
