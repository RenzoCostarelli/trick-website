import { useRef, useState } from 'react'

import { ServiceCard } from '@/components/ServiceCard'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

const SERVICES = [
  {
    title: 'Build with us',
    description: 'End-to-end development support tailored to your project.',
  },
  {
    title: 'Scale with us',
    description: 'End-to-end development support tailored to your project.',
  },
  {
    title: 'Run it live',
    description: 'End-to-end development support tailored to your project.',
  },
]

const DISCIPLINES = [
  'Game Development',
  'Engineering',
  'Art Production',
  'UX/UI',
  'QA',
  'Production',
]

export function Services() {
  const sectionRef = useRef<HTMLElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('[data-services-intro]', { opacity: 0, y: 24, duration: 0.6 })
        .from(
          '[data-service-card]',
          { opacity: 0, y: 32, duration: 0.6, stagger: 0.15 },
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
      id="services"
      ref={sectionRef}
      className="scroll-mt-24 bg-trick-white px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <div data-services-intro>
          <p className="font-trick-sans text-sm font-semibold tracking-widest text-trick-black">
            Services
          </p>
          <h2 className="mt-4 font-trick-heading text-[clamp(2.75rem,6vw,5.625rem)] leading-[0.95] uppercase">
            <span className="block bg-linear-to-r from-trick-secondary-300 to-trick-primary-300 bg-clip-text font-black text-transparent">
              Full Service
            </span>
            <span className="block font-semibold text-trick-black">
              Game Development
            </span>
          </h2>
          <p className="mt-6 max-w-xl font-trick-sans text-trick-black">
            We offer full-service game development, covering every stage from
            concept to post-release support. Our expertise spans all key
            areas, including art, animation, development, game design,
            production, and testing, ensuring a seamless and high-quality
            gaming experience.
          </p>
        </div>

        <div className="mt-14 flex flex-col gap-6 md:flex-row">
          {SERVICES.map((service, index) => (
            <ServiceCard
              key={service.title}
              title={service.title}
              description={service.description}
              disciplines={DISCIPLINES}
              isActive={index === activeIndex}
              onToggle={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
