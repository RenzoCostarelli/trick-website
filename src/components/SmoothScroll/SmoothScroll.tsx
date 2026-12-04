import { type ReactNode, useRef } from 'react'
import Lenis from 'lenis'

import { gsap, ScrollTrigger } from '@/lib/gsap'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'

interface SmoothScrollProps {
  children: ReactNode
}

export function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<Lenis | null>(null)

  useIsomorphicLayoutEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
    })
    lenisRef.current = lenis

    lenis.on('scroll', ScrollTrigger.update)

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000)
    }
    // Prioritized: the scroll position must be updated before anything else
    // in the same tick reads it (e.g. WebGL scenes tracking DOM sections)
    gsap.ticker.add(tickerCallback, false, true)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tickerCallback)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return <>{children}</>
}
