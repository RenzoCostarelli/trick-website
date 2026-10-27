import { useRef } from 'react'

import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

const STATS = [
  { value: '300+', label: 'Professionals' },
  { value: '2010', label: 'Founded' },
  { value: '3', label: 'AR + US Offices' },
  { value: '0000', label: 'Lorem Ipsum' },
]

export function StatsBar() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true }).from('[data-stat]', {
        opacity: 0,
        y: 24,
        duration: 0.6,
        stagger: 0.12,
        ease: 'power3.out',
      })

      ScrollTrigger.create({
        trigger: sectionRef.current,
        animation: tl,
        start: 'top 85%',
        toggleActions: 'play none none reverse',
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="bg-gradient-to-r from-trick-violet to-trick-purple"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-10 md:grid-cols-4 md:px-12">
        {STATS.map((stat) => (
          <div key={stat.label} data-stat className="text-center md:text-left">
            <p className="font-trick-heading text-3xl font-bold text-trick-white md:text-4xl">
              {stat.value}
            </p>
            <p className="mt-1 font-trick-sans text-xs font-medium tracking-wider text-trick-white uppercase">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
