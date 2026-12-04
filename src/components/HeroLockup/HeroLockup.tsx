import { useRef } from 'react'

import { LogoMark } from '@/components/LogoMark'
import { LogoWordmark } from '@/components/LogoWordmark'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { markHeroIntroDone } from '@/lib/heroIntro'

interface HeroLockupProps {
  /** Starts the reveal; it plays once, the first time this turns true */
  play: boolean
}

/**
 * The iso + wordmark over the hero hexes. Laid out on the same reference
 * frame as the WebGL composition (1863x1043, cover-fit to the canvas, which
 * is 100lvh tall), so it stays locked to the hexes around it at any size.
 * `--fpx` is the size of one reference px on screen.
 */
export function HeroLockup({ play }: HeroLockupProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion()) {
      markHeroIntroDone()
      return
    }

    const ctx = gsap.context(() => {
      // The iso fades in softly, then the wordmark letters rise in; the
      // header (waiting on markHeroIntroDone) follows as the last letters land
      timelineRef.current = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from('[data-hero-mark]', { opacity: 0, duration: 1.8, ease: 'sine.inOut' })
        .from(
          '[data-wordmark-line="trick"] > *',
          { opacity: 0, y: 90, duration: 0.9, stagger: 0.06 },
          0.35,
        )
        .from(
          '[data-wordmark-line="studios"] > *',
          { opacity: 0, y: 24, duration: 0.7, stagger: 0.04 },
          0.7,
        )
        .from('[data-hero-tagline]', { opacity: 0, y: 14, duration: 0.9 }, 1.05)
        .call(markHeroIntroDone, undefined, 1.4)
    }, rootRef)

    return () => {
      ctx.revert()
      timelineRef.current = null
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (play) timelineRef.current?.play()
  }, [play])

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute top-[50lvh] left-1/2 aspect-[1863/1043] w-[calc(var(--fpx)*1863)] -translate-x-1/2 -translate-y-1/2 text-trick-white [--fpx:max(100vw/1863,100lvh/1043)]"
    >
      {/* Positions and sizes are the reference's, as % of the frame */}
      <LogoMark data-hero-mark className="absolute top-[35.28%] left-[27.05%] h-[30.11%]" />
      <h1 className="absolute top-[42.57%] left-[45.84%] w-[21.04%]">
        <LogoWordmark className="block w-full" />
      </h1>
      <p
        data-hero-tagline
        className="absolute top-[62.3%] left-[45.84%] font-trick-heading text-[calc(var(--fpx)*30.5)] leading-none font-semibold whitespace-nowrap"
      >
        Your Trusted External <span className="text-trick-sky">Development Partner</span>
      </p>
    </div>
  )
}
