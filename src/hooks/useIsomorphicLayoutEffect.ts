import { useEffect, useLayoutEffect } from 'react'

/**
 * useLayoutEffect warns when it runs on the server. Use this in place of
 * useEffect for GSAP/ScrollTrigger setup so animations register before paint.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect
