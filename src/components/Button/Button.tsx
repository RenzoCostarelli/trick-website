import type { AnchorHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode;
  variant?: "filled" | "outline" | "raised";
  /** Trailing arrow after the label */
  arrow?: boolean;
}

const SWEEP_VARIANTS = {
  filled: {
    base: "bg-trick-primary-500 text-trick-white",
    sweep: "bg-trick-secondary-300",
  },
  outline: {
    base: "border border-trick-primary-500 text-trick-primary-500 group-hover:text-trick-white",
    sweep: "bg-trick-primary-500",
  },
} as const;

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[1.1em] shrink-0 transition-transform duration-300 ease-premium group-hover:translate-x-1"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

/*
 * raised: white face with a violet hairline that follows the cut-corner
 * mask (rounded joints and corners included), over a hard offset cyan
 * "shadow" in the same shape. On hover/focus the face slides down-right
 * and lands exactly on its shadow.
 *
 * Every layer carries its own clip-mask: clipping the anchor itself would
 * cut the offset shadow off. The face is the border layer inset by
 * --btn-border; its cut shrinks by border * (2 - sqrt2) so the violet band
 * is as thick on the diagonals as on the straight sides.
 */
const JOIN_SHADOW =
  "transition-transform duration-500 ease-premium group-hover:translate-x-(--btn-shift) group-hover:translate-y-(--btn-shift) group-focus-visible:translate-x-(--btn-shift) group-focus-visible:translate-y-(--btn-shift)";

function RaisedButton({
  children,
  arrow,
  className = "",
  ...props
}: Omit<ButtonProps, "variant">) {
  return (
    <a
      className={`group relative isolate inline-flex h-12 items-center justify-center gap-2 px-6 font-trick-heading text-base font-semibold text-trick-primary-800 outline-none [--btn-border:2px] [--btn-cut:0.75rem] [--btn-radius:0.3125rem] [--btn-round:0.3125rem] [--btn-shift:0.375rem] md:h-14 md:px-8 md:text-lg ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="clip-mask absolute inset-0 -z-10 translate-x-(--btn-shift) translate-y-(--btn-shift) bg-trick-secondary-200 [--clip-cut-size:var(--btn-cut)] [--clip-radius:var(--btn-radius)] [--clip-round:var(--btn-round)]"
      />
      {/* Border + face move together, landing on the shadow on hover/focus */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 -z-10 ${JOIN_SHADOW}`}
      >
        <span className="clip-mask absolute inset-0 bg-trick-primary-800 [--clip-cut-size:var(--btn-cut)] [--clip-radius:var(--btn-radius)] [--clip-round:var(--btn-round)]" />
        <span className="clip-mask absolute inset-(--btn-border) bg-trick-white [--clip-cut-size:calc(var(--btn-cut)-var(--btn-border)*0.5858)] [--clip-radius:max(0px,calc(var(--btn-radius)-var(--btn-border)))] [--clip-round:var(--btn-round)]" />
      </span>
      <span className={`flex items-center gap-2 ${JOIN_SHADOW}`}>
        {children}
        {arrow && <Arrow />}
      </span>
    </a>
  );
}

export function Button({
  children,
  variant = "filled",
  arrow = false,
  className = "",
  ...props
}: ButtonProps) {
  if (variant === "raised") {
    return (
      <RaisedButton arrow={arrow} className={className} {...props}>
        {children}
      </RaisedButton>
    );
  }

  const { base, sweep } = SWEEP_VARIANTS[variant];

  return (
    <a
      className={`clip-mask group relative isolate inline-flex items-center justify-center gap-2 px-6 py-3 font-trick-sans text-sm font-semibold [--clip-cut-size:0.5625rem] [--clip-round:0.1875rem] [--clip-radius:0.125rem] ${base} ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-0 -z-10 origin-left scale-x-0 transition-transform duration-500 ease-premium group-hover:scale-x-100 ${sweep}`}
      />
      <span className="relative flex items-center gap-2 transition-colors duration-500">
        {children}
        {arrow && <Arrow />}
      </span>
    </a>
  );
}
