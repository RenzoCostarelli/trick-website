import { useCallback, useRef, useState } from 'react'

import { Button } from '@/components/Button'
import { Header } from '@/components/Header'
import { HeroHexes } from '@/components/HeroHexes'
import { HeroLockup } from '@/components/HeroLockup'
import { WebGLStage } from '@/components/WebGLStage'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { onHeroIntroDone } from '@/lib/heroIntro'

export function Home() {
  const heroRef = useRef<HTMLElement>(null)
  const ctaRef = useRef<HTMLDivElement>(null)
  const [heroIntroSettled, setHeroIntroSettled] = useState(false)
  const handleIntroSettle = useCallback(() => setHeroIntroSettled(true), [])

  // The CTA enters together with the header, once the logo reveal lands
  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion()) return
    let unsubscribe = () => {}
    const ctx = gsap.context(() => {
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
    <>
      {/* The hero already shows the logo large */}
      <Header showLogo={false} variant="outline" />
      <main className="relative isolate min-h-svh bg-trick-night">
        <WebGLStage>
          <HeroHexes sectionRef={heroRef} onIntroSettle={handleIntroSettle} />
        </WebGLStage>

        {/* data-hero: the Header waits for this hero's intro before entering */}
        <section ref={heroRef} data-hero className="relative z-20 h-svh overflow-hidden">
          <HeroLockup play={heroIntroSettled} />
          <div ref={ctaRef} className="absolute right-6 bottom-8 md:right-12 md:bottom-12">
            <Button href="#get-started" variant="raised" arrow>
              Get Started
            </Button>
          </div>
        </section>
      </main>
    </>
  )
}
