import { Logo } from '@/components/Logo'

const currentYear = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-trick-black px-6 py-10 md:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-trick-dark pt-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <Logo />
          <a
            href="mailto:play@trickgs.com"
            className="font-trick-sans text-sm font-semibold text-trick-white"
          >
            play@trickgs.com
          </a>
        </div>
        <p className="max-w-3xl font-trick-sans text-xs text-trick-gray">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim
          ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut
          aliquip ex ea commodo consequat.
        </p>
        <p className="font-trick-sans text-xs text-trick-gray">
          © Trick Studio. All Rights Reserved {currentYear}.
        </p>
      </div>
    </footer>
  )
}
