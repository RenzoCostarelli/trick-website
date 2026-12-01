import type { AnchorHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode
  variant?: 'filled' | 'outline'
}

const VARIANTS = {
  filled: {
    base: 'bg-trick-primary-500 text-trick-white',
    sweep: 'bg-trick-secondary-300',
  },
  outline: {
    base: 'border border-trick-primary-500 text-trick-primary-500 group-hover:text-trick-white',
    sweep: 'bg-trick-primary-500',
  },
} as const

export function Button({
  children,
  variant = 'filled',
  className = '',
  ...props
}: ButtonProps) {
  const { base, sweep } = VARIANTS[variant]

  return (
    <a
      className={`clip-mask group relative isolate inline-flex items-center justify-center px-6 py-3 font-trick-sans text-sm font-semibold [--clip-cut-size:0.5625rem] [--clip-round:0.1875rem] [--clip-radius:0.125rem] ${base} ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-0 -z-10 origin-left scale-x-0 transition-transform duration-500 ease-premium group-hover:scale-x-100 ${sweep}`}
      />
      <span className="relative transition-colors duration-500">
        {children}
      </span>
    </a>
  )
}
