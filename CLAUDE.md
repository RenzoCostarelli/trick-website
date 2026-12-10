# Trick Studios

Marketing site for Trick Studios, a video game co-development studio. Built
and treated as a brand-new site from scratch — not a migration. `site.pdf`
is the sole design spec to build toward. `old.png` (their current live site)
was only shared early on for context on what changed between the two designs;
it is not a reference to preserve, match, or migrate from.

## Stack

- **Vite + React 19 + TypeScript** (SPA, client-side routing)
- **React Router** for routing
- **Tailwind CSS v4** (CSS-first config, tokens in `src/index.css`)
- **Sanity.io** as the CMS — Studio embedded in this same app at `/studio`,
  lazy-loaded so its bundle never ships to public site visitors
- **GSAP + ScrollTrigger** for animations
- **Lenis** for smooth scroll

## Core rules

- **pnpm only** — never `npm`/`yarn`.
- **TypeScript**: never use `:any`. Enforced via oxlint
  (`typescript/no-explicit-any: error` in `.oxlintrc.json`).
- **Tailwind only** for styling — no CSS modules, no CSS-in-JS.
- **No UI component libraries** (shadcn, Radix, MUI, etc.) unless there's a
  clear need — ask before adding one.
- **One folder per component/page**: `ComponentName/ComponentName.tsx` +
  `ComponentName/index.ts` barrel. Import via the `@/*` alias
  (`@/components/...`, `@/pages/...`, `@/lib/...`, `@/hooks/...`).

Full detail on each of these lives in project skills — load them when doing
related work:

- `.claude/skills/ui-styles/SKILL.md` — Tailwind conventions, brand color/font
  tokens (`bg-trick-*`, `font-trick-*`), the no-transparent-text rule.
- `.claude/skills/components/SKILL.md` — folder structure, pnpm, typing rules.
- `.claude/skills/animations/SKILL.md` — `@/lib/gsap` pattern,
  `useIsomorphicLayoutEffect`, the paused-timeline + separate
  `ScrollTrigger.create` convention, Lenis setup.

## Structure

```
src/
  components/<Name>/<Name>.tsx + index.ts   # reusable components
  pages/<Name>/<Name>.tsx + index.ts        # route-level pages
  lib/gsap.ts                               # registers GSAP plugins once
  lib/hex/                                  # logo-hex shape, material, instanced field
  hooks/useIsomorphicLayoutEffect.ts
  sanity/                                   # Studio config, client, schemas
    sanity.config.ts
    client.ts                               # frontend read client
    imageUrl.ts
    schemaTypes/
  index.css                                 # Tailwind import + @theme tokens
```

## Versions and routes

- `/` — the new, Three.js-heavy version (`pages/Home`). Work happens here.
- `/v2` — the previous version (`pages/HomeV2`), kept reachable for
  comparison and lazy-loaded so it never ships to `/` visitors. Don't build
  on it.

## WebGL (Three.js via React Three Fiber)

- **One canvas per page**: `components/WebGLStage` is a fixed, full-viewport
  canvas behind the DOM. Every 3D scene is a child of it — never add a
  second `<Canvas>`. It renders from `gsap.ticker` (`frameloop="never"`,
  after Lenis, which is prioritized on the ticker) and skips frames while
  no scene needs one. Scenes that animate continuously (the hero hexes'
  idle drift) report visibility via `useStageActivity`; scenes that only
  change now and then use `useStageFrameRequest(needsFrame)` instead, a
  cheap per-tick check (DOM moved? new video frame? still settling?), so
  a still page doesn't render at the display's refresh rate. Eased values
  in such scenes must snap to their target once close, or they never
  settle and the scene renders forever.
- **Video textures**: let `VideoTexture` flag uploads (it uses
  `requestVideoFrameCallback`, i.e. the footage's own frame rate). Never set
  `needsUpdate` every tick — a full-HD upload per tick at 120Hz is what made
  the reel janky. three uploads video as RGBA8 without sRGB decode, so a
  custom shader must call `sRGBTransferEOTF()` on the sample. Compile new
  materials ahead of time with `gl.compileAsync` so a scene entering the
  viewport doesn't stall on shader compiles.
- World units: 1 unit = 10% of the viewport height at z = 0 (constants in
  `components/WebGLStage/stage.ts`).
- **Logo hex system** in `lib/hex`: `shape.ts` is the single definition of
  the logo silhouette (outline points / `THREE.Shape` / GLSL SDF — reuse it
  for geometry and physics colliders). `HexField` renders any number of
  hexes as one instanced draw call with one texture array; animate the
  instances' `motion` channel and `look` with GSAP, keep `base` for layout.
- WebGL colors come from the `@theme` tokens at runtime (`lib/cssColor.ts`);
  that's why the theme block is `@theme static`.
- **DOM content that needs a shader** (e.g. the reel panel, `ReelVideo`)
  is drawn entirely on the stage, under a DOM element it mirrors every
  frame: the element's transformed rect (so GSAP tweens on the DOM element
  carry over, never tween the 3D group), its inline opacity, and any other
  GSAP-animated DOM layer it replaces (the reel's curtain: its cached
  `scaleX` via `gsap.getProperty`, which reads no style). Its silhouette is
  analytic in WebGL (`lib/cutPanel.ts`: the v2-hero cut panel, JS + GLSL
  SDF from one set of numbers), so effects can work on and past its edge.
  Once WebGL draws, the element gets `data-webgl` and its fallback layers
  (CSS-clipped background, media, overlays) step aside via `data-webgl:` /
  `group-data-webgl:` variants; only interactive DOM (buttons, text) stays
  visible above the canvas.
- Seeded randomness for layouts and idle motion: `lib/random.ts`
  (`mulberry32`), so it's identical on every load.

## The new home (`pages/Home`)

- **Reference frame**: the hero is laid out on a 1863×1043 reference
  frame, cover-fit to the viewport, shared by WebGL and DOM.
  `HeroHexes/heroLayout.ts` places hexes in frame px; DOM overlays use the
  same mapping via `--fpx: max(100vw/1863, 100lvh/1043)` (one frame px on
  screen) so text and logo stay locked to the hexes at any size.
- **Hero → next section**: each hex has a hero placement and a `to`
  placement for the next section (and a `services` one, see What We Do). Hexes ride with the hero while scrolling,
  then a triggered (not scrubbed) timeline moves them into the next
  section's composition. Background ghosts (no `to`) are a pinned backdrop.
- **Logo**: `HeroLockup` is a fixed layer (iso + wordmark + tagline). On
  scroll the iso + wordmark dock into the header's top-left and stay there,
  which is why the home renders `<Header showLogo={false}
  hideOnScroll={false} variant="outline" />`. It must be rendered after the
  sections whose refs it reads (see the animations skill).
- **Logo components**: `LogoMark` (iso) and `LogoWordmark` ("Trick studios")
  are inline SVGs with `currentColor`, cropped tight, with per-letter
  groups for animation; the brand name is never translated. `Logo` is the
  v2 header logo (wide, padded viewBox) — prefer the new ones.
- **Buttons**: `Button` has `filled` / `outline` (v2 sweep style) and
  `raised` (white face, violet hairline, offset cyan shadow it slides onto
  on hover) plus an optional `arrow`.
- **Portrait / mobile**: portrait viewports (height >= width, Tailwind's
  `portrait:` variant) switch to a 390×844 frame with its own placements
  (`mobile` / `mobileTo` per hex; background hexes are spread
  automatically). Its scale is capped at 1.25× the height-fit so tablets
  don't blow the phone frame up — mirrored in HeroLockup's portrait `--fpx`.
- **Page structure**: sections are components (`HomeHero`, `HomeAbout`,
  the shared `ClientLogos` band between them, `HomeReel`); `pages/Home`
  only wires what spans sections (WebGL stage, HeroLockup, the reel's
  panel/video/curtain refs shared by `HomeReel` and `ReelVideo`). DOM
  sections must be positioned with `z-20` or more to paint above the fixed
  canvas (`z-10`).
- **Reel**: `HomeReel` is the DOM side (button, play button, entrance
  timeline, fallback; click will open YouTube, not wired yet). `ReelVideo`
  draws the panel on the stage (silhouette, footage, darkening gradient,
  curtain) with a honeycomb of logo hexes that lift subtly under the
  cursor, in the `raised` idiom: cap slides up-left, a brand gradient wall
  shows down-right, soft shadow. Tiles on the edge are pieces (hex ∩
  panel) and can reach past it when lifted. Tile size and the shader's
  shift/shadow constants (shape units) are tuned together. (Whole hexes
  coming out past the edge were tried and rejected: they didn't look
  right.)
- **What We Do** (`HomeServices`, `id="services"`, between About and
  Selected Work): four `ServiceCard`s in the portfolio cards' idiom
  (cut-corner face over a hard colored frame) with an icon on a logo-hex
  badge (SVG path from `lib/hex` `hexOutline`). Once the user is halfway
  through it (`center center`), every artwork hex makes a second
  triggered move, about -> a line along this section's bottom
  (`services` / `mobileServices` placements in `heroLayout.ts`: one
  nudged row on desktop, a 3-4-3 honeycomb on portrait). Placements with
  `anchor: "bottom"` ride with the section's bottom edge, and their
  scroll offset is scaled by depth so the line moves rigidly. The
  section's bottom padding is the line's room (in `lvh`, like the frame).
- **Portfolio** (`HomeWork`, "Selected Work"): Swiper carousel (1.25
  cards per view on phones, 3.25 on desktop, bleeding off the right
  edge). Cards (`HomeWork/WorkCard`) are the reel panel's silhouette
  stood up, done with `clip-mask` in `cutPanel`'s proportions (cut 9.2%
  of the card width via `cqw`, so slides are `@container`), plus the
  hexes' hard colored shadow: the same shape grown and pushed
  down-right, behind the face. Content is placeholder until Sanity.
  Slides are sized in CSS (`slidesPerView="auto"`) and
  `slidesOffsetAfter` matches the left gutter (Swiper takes the offset
  out of the width it splits between slides otherwise). Swiper's base
  CSS is imported into the `components` layer in `index.css` so
  Tailwind utilities win over it.

## Sanity setup

The Studio is wired up but not yet pointed at a real project. Before it's
usable, create a Sanity project (`pnpm dlx sanity@latest init` or via
sanity.io/manage — requires an interactive browser login, so this is a
manual step) and fill in `.env` (copy from `.env.example`):

```
VITE_SANITY_PROJECT_ID=
VITE_SANITY_DATASET=production
```

`schemaTypes/index.ts` is currently empty — schemas get added as components
are built out from the `site.pdf` design.
