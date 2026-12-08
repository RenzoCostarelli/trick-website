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
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export { gsap, ScrollTrigger, SplitText }
```

Components import from there:

```ts
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
```

If a component needs a plugin that isn't registered yet (e.g. Draggable),
register it in `src/lib/gsap.ts` and export it from there — don't call
`gsap.registerPlugin` inside a component. Check `prefersReducedMotion()`
before building intros or idle motion: skip them (show the final state).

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

### Cleanup: wrap setup in `gsap.context()`

Scope every component's GSAP/ScrollTrigger setup in a `gsap.context()`,
tied to the section's ref, and revert it in the effect's cleanup. This both
scopes selector strings (`'[data-stat]'` only matches inside this
component) and automatically kills every tween/timeline/ScrollTrigger
created inside — no manual bookkeeping needed:

```tsx
const sectionRef = useRef<HTMLElement>(null)

useIsomorphicLayoutEffect(() => {
  const ctx = gsap.context(() => {
    const tl = gsap.timeline({ paused: true }).from('[data-stat]', { opacity: 0, y: 24 })
    ScrollTrigger.create({ trigger: sectionRef.current, animation: tl, start: 'top 85%' })
  }, sectionRef)

  return () => ctx.revert()
}, [])
```

Without this, remounts (React StrictMode, route changes) leak duplicate
triggers. See [HeroLockup.tsx](../../../src/components/HeroLockup/HeroLockup.tsx)
for the pattern in practice — an on-mount reveal plus a scroll-triggered
timeline, each in its own context.

## Section transitions: trigger them, don't scrub them

For anything that goes from one state to another as the user scrolls
(a logo docking into the header, shapes regrouping for the next section),
**play the whole timeline once a scroll point is crossed and reverse it
when scrolling back** — don't tie its progress to the scroll position:

```ts
ScrollTrigger.create({
  trigger: nextSection,
  start: 'top 50%',
  animation: tl,
  toggleActions: 'play none none reverse',
})
```

With `scrub`, the moment the user stops scrolling the transition freezes
half-way — this was tried and rejected. Keep `scrub` for effects that are
meant to track the scroll continuously (parallax, progress bars), where a
"half-way" state is a valid state.

If something should move *with* the page until the transition fires (the
hero hexes do), make it follow its section's position every frame and let
the triggered timeline blend between the two anchors — see the scroll
attachment in [HeroHexes.tsx](../../../src/components/HeroHexes/HeroHexes.tsx).

## One element, one owner

Never let two timelines animate the same property of the same element
(e.g. an intro fading a tagline in and a scroll timeline fading it out).
The second timeline records whatever value the first left there when it
was created — usually the intro's hidden start state — and the two fight.
Wrap the element and give each animation its own layer: the intro animates
the inner element, the scroll timeline the wrapper (`data-hero-tagline`
vs `data-hero-tagline-wrap` in HeroLockup). The WebGL side follows the same
rule with separate pose channels (see the `lib/hex` notes in CLAUDE.md).

When a WebGL scene mirrors a DOM element (the reel: `ReelVideo` under
`HomeReel`'s panel), the DOM element is the single owner: animate it with
GSAP as usual (`y`, `scale`, `autoAlpha`) and the scene follows, since it
reads the element's transformed rect and inline opacity every frame. Don't
tween the 3D group too. Layers WebGL draws instead of the DOM work the same
way: GSAP keeps tweening the (hidden) DOM layer and the scene reads it —
the reel's curtain is a span GSAP scales, drawn from
`gsap.getProperty(el, 'scaleX')` (GSAP's transform cache, no style read).
So to hide such a layer for reduced motion, set its animated property to
the end value (`scaleX: 0`), not `autoAlpha: 0`, or WebGL keeps drawing
it. CSS transitions on inner elements carry over too (the `<video>` box
drives where the footage is sampled, so its hover zoom shows in WebGL).

## WebGL hover feel

Pointer-driven WebGL effects follow the hero's numbers: mouse only
(`pointerType === 'mouse'`, touch would leave things stuck), pointer
smoothed with `1 - Math.exp(-dt * rate)`, `dt` clamped to `1 / 20`,
rise fast / settle slow (the reel's hex lift uses 10/s up, 3.5/s down, so
a moving cursor leaves a short trail), and skipped entirely under
`prefersReducedMotion()`. Keep it subtle: offsets of a few px, never a
layout-breaking move.

In an on-demand scene (`useStageFrameRequest`, see CLAUDE.md) every eased
value must snap to its target once it's within a hair of it (the reel
snaps tiles at 1e-3 and the pointer at 0.05px): exponential easing never
lands exactly, so without the snap the scene keeps asking for frames.

## Refs read in a layout effect must already be attached

React attaches refs and runs layout effects in the same pass, in tree
order. A component whose `useIsomorphicLayoutEffect` reads a ref of an
element rendered **later** in the tree gets `null` and silently skips its
setup. Either render the reader after the element (fixed overlays can sit
anywhere in the DOM), or pass the element some other way.

## Cross-component choreography

Components that must wait for another one's intro don't import each
other: [lib/heroIntro.ts](../../../src/lib/heroIntro.ts) is a tiny signal.
The page's hero marks itself with `data-hero` and calls
`markHeroIntroDone()`; the header (and the hero CTA) build a paused intro
and play it from `onHeroIntroDone()`. The WebGL hero exposes the same idea
as an `onIntroSettle` prop, which starts the logo reveal.

## Smooth scroll: Lenis

[SmoothScroll](../../../src/components/SmoothScroll/SmoothScroll.tsx) wraps
the site layout, drives Lenis via the GSAP ticker, and keeps `ScrollTrigger`
in sync (`lenis.on('scroll', ScrollTrigger.update)`). Don't instantiate a
second `Lenis` instance elsewhere — there is exactly one, at the layout
root. Don't use the browser's native smooth scroll (`scroll-behavior:
smooth`) anywhere; it fights Lenis.

Lenis's ticker callback is added with priority (`gsap.ticker.add(fn,
false, true)`) so the scroll position is updated before anything else in
the same tick reads it — the WebGL stage renders from the same ticker,
right after, so 3D content tracking DOM sections never lags a frame.
