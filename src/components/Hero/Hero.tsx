import { useRef } from 'react'

import { Button } from '@/components/Button'
import { Header } from '@/components/Header'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap } from '@/lib/gsap'

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-hero-eyebrow]', { opacity: 0, y: 24, duration: 0.6 })
        .from(
          '[data-hero-heading]',
          { opacity: 0, y: 32, duration: 0.8 },
          '-=0.3',
        )
        .from('[data-hero-cta]', { opacity: 0, y: 16, duration: 0.6 }, '-=0.4')
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-screen items-end overflow-hidden bg-trick-dark pb-24"
    >
      {/* Placeholder hero background — swap for the real photo/video */}
      <div className="absolute inset-0 bg-gradient-to-b from-trick-dark via-trick-dark to-trick-violet/30" />

      <Header />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12">
        <p
          data-hero-eyebrow
          className="font-trick-sans text-sm font-medium tracking-[0.2em] text-trick-gray uppercase"
        >
          We grew up
          <br />
          playing videogames
        </p>
        <h1
          data-hero-heading
          className="mt-4 font-trick-heading text-6xl leading-[0.95] font-bold text-trick-white md:text-8xl"
        >
          Now we
          <br />
          <span className="bg-gradient-to-r from-trick-blue to-trick-purple bg-clip-text text-transparent">
            make them
          </span>
        </h1>
        <div data-hero-cta className="mt-10">
          <Button href="#get-started">Get Started</Button>
        </div>
      </div>
    </section>
  )
}
