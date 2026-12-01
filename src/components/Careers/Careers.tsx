import { useRef } from 'react'

import { Button } from '@/components/Button'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

export function Careers() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('[data-careers-intro]', { opacity: 0, y: 24, duration: 0.6 })
        .from(
          '[data-careers-photo]',
          { opacity: 0, y: 32, duration: 0.6, stagger: 0.12 },
          '-=0.3',
        )

      ScrollTrigger.create({
        trigger: sectionRef.current,
        animation: tl,
        start: 'top 75%',
        toggleActions: 'play none none reverse',
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      id="careers"
      ref={sectionRef}
      className="scroll-mt-24 bg-linear-to-b from-trick-primary-500 to-trick-primary-700 px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div
          data-careers-intro
          className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <p className="font-trick-sans text-sm font-semibold tracking-widest text-trick-white uppercase">
              03 | Careers
            </p>
            <h2 className="mt-4 font-trick-heading text-4xl font-bold text-trick-white md:text-6xl">
              Job
              <br />
              <span className="text-trick-secondary-300">openings</span>
            </h2>
          </div>
          <div className="max-w-md">
            <p className="font-trick-sans text-trick-white">
              Join our innovative team and work on exciting projects that
              push the boundaries of game development. Explore our job
              openings and be part of a dynamic, creative environment where
              your skills can thrive.
            </p>
            <div className="mt-6">
              <Button href="#work-with-us">Work with us</Button>
            </div>
          </div>
        </div>

        <div className="mt-16 flex gap-4 overflow-x-auto">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              data-careers-photo
              className="aspect-4/3 w-full shrink-0 rounded-2xl bg-trick-dark md:w-1/3"
            />
          ))}
        </div>

        <div className="mt-6 flex justify-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-trick-white' : 'bg-trick-white/40'}`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
