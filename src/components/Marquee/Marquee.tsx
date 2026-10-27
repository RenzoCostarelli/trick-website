import { type ReactNode, useRef } from 'react'

import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap } from '@/lib/gsap'

interface MarqueeProps {
  children: ReactNode
  className?: string
  durationSeconds?: number
}

/**
 * Infinite horizontal ticker: content is duplicated twice and the track
 * is translated by exactly half its width on a continuous loop, so the
 * repeat is seamless. Not scroll-triggered — this is a continuous idle
 * animation, not a ScrollTrigger reveal.
 */
export function Marquee({
  children,
  className = '',
  durationSeconds = 20,
}: MarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null)

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(trackRef.current, {
        xPercent: -50,
        duration: durationSeconds,
        ease: 'none',
        repeat: -1,
      })
    }, trackRef)

    return () => ctx.revert()
  }, [durationSeconds])

  return (
    <div className="overflow-hidden">
      <div ref={trackRef} className={`flex w-max ${className}`}>
        {[0, 1].map((i) => (
          <span key={i} className="flex shrink-0 items-center whitespace-nowrap pr-12">
            {children}
          </span>
        ))}
      </div>
    </div>
  )
}
