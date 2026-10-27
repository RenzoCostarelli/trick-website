---
name: animations
description: GSAP, ScrollTrigger, and Lenis smooth-scroll conventions for the Trick Studios site. Use whenever adding or editing any animation, scroll-triggered effect, or anything that touches gsap/ScrollTrigger/Lenis.
---

# Animations (GSAP + ScrollTrigger + Lenis)

## Always import from `@/lib/gsap`, never from `'gsap'` directly

Plugins are registered once in [src/lib/gsap.ts](../../../src/lib/gsap.ts):

```ts
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }
```

Components import from there:

```ts
import { gsap, ScrollTrigger } from '@/lib/gsap'
```

If a component needs a plugin that isn't registered yet (e.g. SplitText,
Draggable), register it in `src/lib/gsap.ts` and export it from there —
don't call `gsap.registerPlugin` inside a component.

## Use `useIsomorphicLayoutEffect`, not `useEffect`

All GSAP/ScrollTrigger setup goes inside [useIsomorphicLayoutEffect](../../../src/hooks/useIsomorphicLayoutEffect.ts)
so animations are registered before paint:

```tsx
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'

useIsomorphicLayoutEffect(() => {
  // gsap + ScrollTrigger setup here
  return () => {
    // cleanup
  }
}, [])
```

## Timelines and ScrollTriggers are declared separately

Build the timeline first, **paused**. Wire the `ScrollTrigger` as its own
`ScrollTrigger.create` call that references the timeline via `animation` —
never pass a `scrollTrigger: {...}` option inline inside `.to()`/`.timeline()`.

```ts
const tl = gsap
  .timeline({ paused: true })
  .to('.hero-title', { opacity: 1, y: 0 })

ScrollTrigger.create({
  trigger: '.hero-title',
  animation: tl,
  start: 'top 80%',
  end: 'bottom top',
  toggleActions: 'play none none reverse',
})
```

Don't do this:

```ts
// wrong — scrollTrigger declared inline on the tween
gsap.to('.hero-title', {
  opacity: 1,
  scrollTrigger: { trigger: '.hero-title', start: 'top 80%' },
})
```

Keeping them separate makes the timeline reusable (replay it on demand,
reverse it from an event handler, etc.) instead of being permanently fused
to one scroll trigger.

### Cleanup

Kill what you created in the effect's cleanup function — the timeline and
any `ScrollTrigger` instances tied to it — so remounts (React StrictMode,
route changes) don't leak duplicate triggers.

## Smooth scroll: Lenis

[SmoothScroll](../../../src/components/SmoothScroll/SmoothScroll.tsx) wraps
the site layout, drives Lenis via the GSAP ticker, and keeps `ScrollTrigger`
in sync (`lenis.on('scroll', ScrollTrigger.update)`). Don't instantiate a
second `Lenis` instance elsewhere — there is exactly one, at the layout
root. Don't use the browser's native smooth scroll (`scroll-behavior:
smooth`) anywhere; it fights Lenis.
