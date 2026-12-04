import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { DataArrayTexture, Group } from 'three'

import { STAGE_VIEW_HEIGHT, useStageActivity } from '@/components/WebGLStage'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { type HexField, loadImageArrayTexture } from '@/lib/hex'

import { createHeroField, FRAME, HERO_HEXES, HERO_IMAGES, layoutHeroField } from './heroLayout'

// Small seeded PRNG so the idle motion is identical on every load
function mulberry32(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The intro sweeps in from the bottom-right corner of the frame
const INTRO_ORIGIN = { x: FRAME.width, y: FRAME.height }
const INTRO_SPAN = Math.hypot(FRAME.width, FRAME.height)
// Direction hexes fly in from (world units, y up): down and to the right
const INTRO_FROM = { x: 1.6, y: -1.1 }

/**
 * Hexes closest to the bottom-right corner arrive first and the wave
 * travels to the top-left. Each one flies in from that corner while
 * coming forward out of the depth; the background follows the same wave,
 * from further back and slower. Tweens the instances' `motion` channel and
 * look, never their layout.
 */
function buildIntro(field: HexField) {
  const tl = gsap.timeline({ paused: true })

  field.instances.forEach((instance, i) => {
    const spec = HERO_HEXES[i]
    // 0 at the bottom-right corner, 1 at the top-left one
    const wave = Math.hypot(spec.x - INTRO_ORIGIN.x, spec.y - INTRO_ORIGIN.y) / INTRO_SPAN
    const isForeground = spec.image !== undefined && spec.z > -5

    if (isForeground) {
      const at = 0.1 + wave * 1.1
      tl.from(
        instance.motion,
        {
          x: INTRO_FROM.x,
          y: INTRO_FROM.y,
          z: -9,
          rotZ: (i % 2 ? 1 : -1) * 0.12,
          duration: 1.8,
          ease: 'power3.out',
        },
        at,
      ).from(instance.look, { opacity: 0, duration: 0.9, ease: 'power2.out' }, at)
    } else {
      const at = wave * 0.9
      tl.from(
        instance.motion,
        { x: INTRO_FROM.x * 2, y: INTRO_FROM.y * 2, z: -12, duration: 2.6, ease: 'power2.out' },
        at,
      ).from(instance.look, { opacity: 0, duration: 1.8, ease: 'power2.out' }, at)
    }
  })

  return tl
}

// How long before the intro's end it counts as "settling": the hexes are
// visually in place by then (power3.out), only easing the last few px
const INTRO_SETTLE_LEAD = 1.2

interface HeroHexesProps {
  /** The DOM section this scene belongs to: it scrolls with it and only renders while it's on screen */
  sectionRef: RefObject<HTMLElement | null>
  /** Fires once, as the intro is finishing (immediately with reduced motion) */
  onIntroSettle?: () => void
}

export function HeroHexes({ sectionRef, onIntroSettle }: HeroHexesProps) {
  const setActive = useStageActivity()
  const size = useThree((state) => state.size)
  const [field] = useState(createHeroField)
  const rootRef = useRef<Group>(null)
  const parallaxRef = useRef<Group>(null)
  const pointer = useRef({ x: 0, y: 0, smoothX: 0, smoothY: 0 })
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])
  // Read through a ref so a new callback identity doesn't rebuild the intro
  const onIntroSettleRef = useRef(onIntroSettle)
  useIsomorphicLayoutEffect(() => {
    onIntroSettleRef.current = onIntroSettle
  }, [onIntroSettle])

  const drift = useMemo(() => {
    const random = mulberry32(7)
    return HERO_HEXES.map(() => ({ phase: random() * Math.PI * 2, speed: 0.25 + random() * 0.25 }))
  }, [])

  useEffect(() => () => field.dispose(), [field])

  useIsomorphicLayoutEffect(() => {
    layoutHeroField(field, size.width, size.height)
  }, [field, size.width, size.height])

  // Images stream in after first paint and cross-fade over the flat fills
  useEffect(() => {
    const controller = new AbortController()
    let texture: DataArrayTexture | null = null

    loadImageArrayTexture(HERO_IMAGES, { width: 512, overscan: 1.08, signal: controller.signal })
      .then((loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose()
          return
        }
        texture = loaded
        field.setImages(loaded)
        gsap.to(field.uniforms.uImageMix, {
          value: 1,
          duration: reducedMotion ? 0 : 0.8,
          ease: 'power2.out',
        })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error)
      })

    return () => {
      controller.abort()
      gsap.killTweensOf(field.uniforms.uImageMix)
      field.uniforms.uImageMix.value = 0
      field.setImages(null)
      texture?.dispose()
    }
  }, [field, reducedMotion])

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => {
          setActive(self.isActive)
          if (rootRef.current) rootRef.current.visible = self.isActive
        },
      })

      const settle = () => onIntroSettleRef.current?.()
      if (reducedMotion) {
        settle()
        return
      }
      const intro = buildIntro(field)
      intro.call(settle, undefined, Math.max(0, intro.duration() - INTRO_SETTLE_LEAD))
      intro.play()
    })

    return () => ctx.revert()
  }, [field, reducedMotion, sectionRef, setActive])

  useEffect(() => {
    if (reducedMotion) return
    const onPointerMove = (event: PointerEvent) => {
      // Touch pointers would snap the scene around on every tap
      if (event.pointerType !== 'mouse') return
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (event.clientY / window.innerHeight) * 2
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion])

  useFrame((state, delta) => {
    const root = rootRef.current
    const parallax = parallaxRef.current
    const section = sectionRef.current
    if (!root || !parallax || !section) return

    // Move with the section: scrolling it up N px moves the scene up N px
    // on the screen plane (deeper layers lag behind, for free parallax)
    root.position.y = -section.getBoundingClientRect().top * (STAGE_VIEW_HEIGHT / state.size.height)

    if (!reducedMotion) {
      const dt = Math.min(delta, 1 / 20)
      const p = pointer.current
      const k = 1 - Math.exp(-dt * 3)
      p.smoothX += (p.x - p.smoothX) * k
      p.smoothY += (p.y - p.smoothY) * k
      // Orbit around the screen plane: the front cluster shifts against the
      // cursor while the background drifts with it
      parallax.position.set(-p.smoothX * 0.12, -p.smoothY * 0.08, 0)
      parallax.rotation.set(p.smoothY * 0.025, -p.smoothX * 0.035, 0)

      // Kept small: neighbouring hexes sit ~15px apart in the reference, so
      // two drifting in opposite directions must never close that gap
      const t = state.clock.elapsedTime
      field.instances.forEach((instance, i) => {
        const { phase, speed } = drift[i]
        const amplitude = instance.base.scale * 0.006
        const d = instance.drift
        d.x = Math.cos(t * speed * 0.7 + phase * 1.3) * amplitude * 0.6
        d.y = Math.sin(t * speed + phase) * amplitude
        d.rotX = Math.sin(t * speed * 0.8 + phase * 2.1) * 0.02
        d.rotY = Math.cos(t * speed * 0.6 + phase * 0.7) * 0.025
        d.rotZ = Math.sin(t * speed * 0.5 + phase * 1.7) * 0.004
      })
    }

    field.update()
  })

  return (
    <group ref={rootRef}>
      <group ref={parallaxRef}>
        <primitive object={field.mesh} />
      </group>
    </group>
  )
}
