import { type RefObject, useRef } from 'react'

import { LogoMark } from '@/components/LogoMark'
import { LogoWordmark } from '@/components/LogoWordmark'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { markHeroIntroDone } from '@/lib/heroIntro'

// Docks once the hero has scrolled ~15% of a viewport out of view (its top
// crosses 15% above the viewport). Plays as a whole (never scrubbed) so it
// can't stop half-way; scrolling back above that point undocks it.
const DOCK_START = 'top -15%'

/*
 * Where the group docks once the hero scrolls away: top-left, vertically
 * centered on the header's nav panel (h-16.25 = 65px, below the header's
 * pt-4 / md:pt-6), with the iso this tall. Keep in sync with Header's
 * `outline` variant spacing.
 */
function dockTarget() {
  const desktop = window.matchMedia('(min-width: 48rem)').matches
  const isoHeight = desktop ? 46 : 36
  const panelCenter = (desktop ? 24 : 16) + 65 / 2
  return { left: desktop ? 32 : 16, top: panelCenter - isoHeight / 2, isoHeight }
}

interface HeroLockupProps {
  /** Starts the reveal; it plays once, the first time this turns true */
  play: boolean
  /** The hero section: scrolling it away docks the logo into the header area */
  sectionRef: RefObject<HTMLElement | null>
}

/**
 * The iso + wordmark + tagline over the hero hexes, on a fixed layer laid
 * out on the same reference frame as the WebGL composition (1863x1043,
 * cover-fit to the 100lvh canvas), so it stays locked to the hexes around
 * it at any size. `--fpx` is the size of one reference px on screen.
 *
 * As the hero scrolls away, the iso + wordmark shrink into the
 * header's top-left corner and stay there; the tagline fades out.
 */
export function HeroLockup({ play, sectionRef }: HeroLockupProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  // Intro reveal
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

  // Scroll: dock into the header. Animates wrappers the intro doesn't touch
  // (the group and the tagline's outer box), so the two never fight.
  useIsomorphicLayoutEffect(() => {
    const hero = sectionRef.current
    const frame = frameRef.current
    const group = groupRef.current
    if (!hero || !frame || !group) return

    // The frame box is never animated, so its rect is stable; the group's
    // offset* values are its layout box, unaffected by the dock transform.
    // Both follow whichever frame (desktop or portrait) CSS is applying.
    const dock = () => {
      const rect = frame.getBoundingClientRect()
      const target = dockTarget()
      return {
        x: target.left - (rect.left + group.offsetLeft),
        y: target.top - (rect.top + group.offsetTop),
        scale: target.isoHeight / group.offsetHeight,
      }
    }

    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true })
        .to('[data-hero-group]', {
          x: () => dock().x,
          y: () => dock().y,
          scale: () => dock().scale,
          transformOrigin: '0 0',
          ease: 'power3.inOut',
          duration: 1,
        })
        .to(
          '[data-hero-tagline-wrap]',
          { autoAlpha: 0, y: -24, ease: 'power2.out', duration: 0.4 },
          0,
        )

      ScrollTrigger.create({
        trigger: hero,
        start: DOCK_START,
        toggleActions: 'play none none reverse',
        // Re-measure the dock offsets on resize
        invalidateOnRefresh: true,
        animation: tl,
      })
    }, rootRef)

    return () => ctx.revert()
  }, [sectionRef])

  return (
    <div ref={rootRef} className="pointer-events-none fixed inset-x-0 top-0 z-30 h-lvh text-trick-white">
      {/* Desktop frame 1863x1043; portrait viewports switch to the 390x844
          mobile frame (same `portrait` rule as heroLayout's isPortrait) */}
      <div
        ref={frameRef}
        className="absolute top-1/2 left-1/2 aspect-[1863/1043] w-[calc(var(--fpx)*1863)] -translate-x-1/2 -translate-y-1/2 [--fpx:max(100vw/1863,100lvh/1043)] portrait:aspect-[390/844] portrait:w-[calc(var(--fpx)*390)] portrait:[--fpx:max(100lvh/844,min(100vw/390,100lvh/844*1.25))]"
      >
        {/* Positions and sizes are the reference's, as % of the frame. The
            group keeps the same aspect in both frames, so its insides don't change */}
        <div
          ref={groupRef}
          data-hero-group
          className="absolute top-[35.28%] left-[27.05%] h-[30.11%] w-[39.83%] portrait:top-[39.1%] portrait:left-[11.54%] portrait:h-[15.05%] portrait:w-[76.92%]"
        >
          <LogoMark data-hero-mark className="absolute top-0 left-0 h-full" />
          <h1 className="absolute top-[24.2%] left-[47.17%] w-[52.83%]">
            <LogoWordmark className="block w-full" />
          </h1>
        </div>
        <div
          data-hero-tagline-wrap
          className="absolute top-[62.3%] left-[45.84%] portrait:inset-x-0 portrait:top-[57%] portrait:text-center"
        >
          <p
            data-hero-tagline
            className="font-trick-heading text-[calc(var(--fpx)*30.5)] leading-none font-semibold whitespace-nowrap portrait:text-[calc(var(--fpx)*20)] portrait:leading-snug"
          >
            Your Trusted External{' '}
            <span className="text-trick-sky portrait:block">Development Partner</span>
          </p>
        </div>
      </div>
    </div>
  )
}
