import { type Ref, useRef } from 'react'

import { Button } from '@/components/Button'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { onHeroIntroDone } from '@/lib/heroIntro'

// Same point the hero logo docks and its tagline fades (HeroLockup's
// DOCK_START): the hero's top ~15% of a viewport above the screen
const EXIT_START = 'top -15%'

interface HomeHeroProps {
  ref?: Ref<HTMLElement>
}

/**
 * The hero section's DOM layer. Its visuals live elsewhere: the hexes are a
 * WebGL scene (HeroHexes) and the logo + tagline a fixed overlay
 * (HeroLockup), both orchestrated by the Home page, so this section only
 * holds the CTA and gives the scroll something to measure.
 */
export function HomeHero({ ref }: HomeHeroProps) {
  const exitRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLDivElement>(null)

  // Two layers, one animation each: the inner one enters with the header
  // once the logo reveal lands, the outer one fades out (and back) on scroll
  useIsomorphicLayoutEffect(() => {
    const exit = exitRef.current
    const section = exit?.closest('section')
    if (!exit || !section) return

    let unsubscribe = () => {}
    const ctx = gsap.context(() => {
      const leave = gsap
        .timeline({ paused: true })
        .to(exit, { autoAlpha: 0, y: -24, duration: 0.4, ease: 'power2.out' })
      ScrollTrigger.create({
        trigger: section,
        start: EXIT_START,
        animation: leave,
        toggleActions: 'play none none reverse',
      })

      if (prefersReducedMotion()) return
      const intro = gsap
        .timeline({ paused: true })
        .from(ctaRef.current, { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out' })
      unsubscribe = onHeroIntroDone(() => intro.play())
    })

    return () => {
      unsubscribe()
      ctx.revert()
    }
  }, [])

  return (
    // data-hero: the Header waits for this hero's intro before entering
    <section ref={ref} data-hero className="relative z-20 h-svh overflow-hidden">
      <div ref={exitRef} className="absolute right-6 bottom-8 md:right-12 md:bottom-12">
        <div ref={ctaRef}>
          <Button href="#get-started" variant="raised" arrow>
            Get Started
          </Button>
        </div>
      </div>
    </section>
  )
}
