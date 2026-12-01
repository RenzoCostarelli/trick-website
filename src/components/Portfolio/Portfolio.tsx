import { useRef } from 'react'

import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, ScrollTrigger } from '@/lib/gsap'

// The PNGs are already cut to a rounded pointy-top hexagon with transparency.
const ARTWORK = [
  '/images/portfolio/port-1.png',
  '/images/portfolio/port-2.png',
  '/images/portfolio/port-3.png',
  '/images/portfolio/port-4.png',
]

const TILES_PER_ROW = 9

interface HexRowProps {
  startIndex: number
  className?: string
}

function HexRow({ startIndex, className = '-translate-x-1/2' }: HexRowProps) {
  return (
    <div className={`relative left-1/2 flex w-max gap-(--hex-gap) ${className}`}>
      {Array.from({ length: TILES_PER_ROW }).map((_, i) => (
        <img
          key={i}
          data-hex-art
          src={ARTWORK[(startIndex + i) % ARTWORK.length]}
          alt=""
          loading="lazy"
          className="aspect-446/491 w-(--hex-w) shrink-0"
        />
      ))}
    </div>
  )
}

export function Portfolio() {
  const sectionRef = useRef<HTMLElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true }).from('[data-hex-art]', {
        opacity: 0,
        scale: 0.85,
        duration: 0.5,
        ease: 'power3.out',
        stagger: { each: 0.04, from: 'center' },
      })

      ScrollTrigger.create({
        trigger: sectionRef.current,
        animation: tl,
        start: 'top 80%',
        toggleActions: 'play none none reverse',
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      id="portfolio"
      ref={sectionRef}
      aria-label="Portfolio"
      className="overflow-hidden bg-trick-white py-16 [--hex-gap:0.5rem] [--hex-w:9rem] md:[--hex-gap:0.9375rem] md:[--hex-w:13.9375rem]"
    >
      <HexRow startIndex={0} />
      {/* Second row nests into the first: shifted half a step, overlapping ~19% of a tile */}
      <HexRow
        startIndex={2}
        className="mt-[calc(var(--hex-w)*-0.19)] translate-x-[calc(-50%_-_(var(--hex-w)_+_var(--hex-gap))/2)]"
      />
    </section>
  )
}
