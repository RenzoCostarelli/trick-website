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
  hooks/useIsomorphicLayoutEffect.ts
  sanity/                                   # Studio config, client, schemas
    sanity.config.ts
    client.ts                               # frontend read client
    imageUrl.ts
    schemaTypes/
  index.css                                 # Tailwind import + @theme tokens
```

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
