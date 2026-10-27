import { Button } from '@/components/Button'
import { Logo } from '@/components/Logo'

const NAV_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'About Us', href: '#about' },
  { label: 'Work with Us', href: '#careers' },
]

export function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-12">
        <Logo />
        <nav className="hidden items-center gap-8 font-trick-sans text-sm text-trick-white md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-trick-blue"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <Button href="#contact">Contact Us</Button>
      </div>
    </header>
  )
}
