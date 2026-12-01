import { useRef } from 'react'

import { CaseStudyCard } from '@/components/CaseStudyCard'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

const CASE_STUDIES = [
  {
    title: 'Stumble Guys',
    studio: 'Scopely',
    services: 'Co-Development · LiveOps',
    image: '/images/case-studies/stumble-guys.png',
  },
  {
    title: 'The Wolf Among Us 2',
    studio: 'Telltale Games',
    services: 'Co-Development · Engineering',
    image: '/images/case-studies/wolf-among-us-2.png',
  },
  {
    title: 'Monopoly GO!',
    studio: 'Scopely',
    services: 'Art Production',
    image: '/images/case-studies/monopoly-go.png',
  },
  {
    // Figma reuses the Monopoly GO! art here as a placeholder
    title: 'UNO',
    studio: 'Mattel',
    services: 'Art Production',
    image: '/images/case-studies/monopoly-go.png',
  },
]

export function CaseStudies() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('[data-case-intro]', { opacity: 0, y: 24, duration: 0.6 })
        .from(
          '[data-case-card]',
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
      id="case-studies"
      ref={sectionRef}
      className="scroll-mt-24 bg-trick-white px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div data-case-intro>
          <p className="font-trick-sans text-sm font-semibold tracking-widest text-trick-black">
            Case Studies
          </p>
          <h2 className="mt-4 font-trick-heading text-[clamp(2.75rem,6vw,5.625rem)] leading-[0.95] uppercase">
            <span className="block bg-linear-to-r from-trick-secondary-300 to-trick-primary-300 bg-clip-text font-black text-transparent">
              Games
            </span>
            <span className="block font-semibold text-trick-black">
              That make impact
            </span>
          </h2>
        </div>

        <div className="mt-14 grid gap-x-17 gap-y-12 md:grid-cols-2">
          {CASE_STUDIES.map((study, index) => (
            <CaseStudyCard
              key={study.title}
              {...study}
              className={index >= 2 ? 'md:translate-x-8' : ''}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
