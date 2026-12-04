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
  no scene is on screen; scenes report visibility via `useStageActivity`.
- World units: 1 unit = 10% of the viewport height at z = 0 (constants in
  `components/WebGLStage/stage.ts`).
- **Logo hex system** in `lib/hex`: `shape.ts` is the single definition of
  the logo silhouette (outline points / `THREE.Shape` / GLSL SDF — reuse it
  for geometry and physics colliders). `HexField` renders any number of
  hexes as one instanced draw call with one texture array; animate the
  instances' `motion` channel and `look` with GSAP, keep `base` for layout.
- WebGL colors come from the `@theme` tokens at runtime (`lib/cssColor.ts`);
  that's why the theme block is `@theme static`.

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
