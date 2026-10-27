import type { AnchorHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode
  variant?: 'filled' | 'outline'
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  filled: 'bg-trick-purple text-trick-white',
  outline: 'border border-trick-purple text-trick-purple',
}

export function Button({
  children,
  variant = 'filled',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <a
      className={`clip-mask inline-flex items-center justify-center px-6 py-3 font-trick-sans text-sm font-semibold [--clip-cut-size:0.75rem] ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </a>
  )
}
