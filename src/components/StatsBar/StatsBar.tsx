import { useRef } from 'react'

import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { STATS } from '@/lib/stats'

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

  // Sits inside the Hero, on top of its purple backdrop — no background of
  // its own. Height comes from the Hero's --stats-h so the backdrop math
  // there stays in sync.
  return (
    <section
      ref={sectionRef}
      aria-label="Studio stats"
      className="relative grid h-(--stats-h) grid-cols-2 md:grid-cols-4"
    >
      {STATS.map((stat) => (
        <div
          key={stat.label}
          data-stat
          className="flex flex-col items-center justify-center text-center md:my-3 md:border-l-2 md:border-trick-white/30 md:first:border-l-0"
        >
          <p className="font-trick-heading text-[clamp(2rem,3.5vw,3.125rem)] leading-none font-black text-trick-white">
            {stat.value}
          </p>
          <p className="mt-1 font-trick-sans text-[clamp(0.875rem,1.6vw,1.5rem)] leading-tight font-bold text-trick-white uppercase">
            {stat.label}
          </p>
        </div>
      ))}
    </section>
  )
}
