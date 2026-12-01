import { useRef } from 'react'

import { AchievementToasts } from '@/components/AchievementToasts'
import { FeatureCard } from '@/components/FeatureCard'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

export function Achievements() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('[data-achievements-intro]', { opacity: 0, y: 24, duration: 0.6 })
        .from('[data-achievements-card]', { opacity: 0, y: 32, duration: 0.7 }, '-=0.3')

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
      id="achievements"
      ref={sectionRef}
      className="scroll-mt-24 bg-linear-to-b from-trick-primary-700 via-trick-primary-500 to-trick-primary-200 px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div data-achievements-intro className="max-w-2xl">
          <p className="font-trick-sans text-sm font-semibold tracking-widest text-trick-white uppercase">
            Track record
          </p>
          <h2 className="mt-4 font-trick-heading text-4xl font-bold text-trick-white uppercase md:text-5xl">
            Achievements <span className="text-trick-secondary-300">unlocked</span>
          </h2>
          <p className="mt-6 font-trick-sans text-trick-white">
            Since 2010 we&apos;ve been leveling up alongside our partners: a team of 300+
            professionals across Argentina and the US, building and running games
            players love.
          </p>
        </div>

        <div className="mt-16 grid items-center gap-12 lg:grid-cols-[22rem_1fr]">
          <div data-achievements-card>
            <FeatureCard
              title="Build with us"
              description="End-to-end development support tailored to your project."
              image="/images/services/build-with-us.png"
            />
          </div>
          <AchievementToasts playOn="scroll" className="lg:justify-self-center" />
        </div>
      </div>
    </section>
  )
}
