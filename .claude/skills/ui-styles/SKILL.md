---
name: ui-styles
description: UI and styling conventions for the Trick Studios site — Tailwind usage, brand color/font tokens, and rules on transparency and UI libraries. Use whenever writing or reviewing className strings, CSS, colors, typography, or considering a UI component library.
---

# UI & Styles

## Tailwind only

All styling is done with Tailwind utility classes. No CSS-in-JS, no CSS modules,
no plain `.css` files per component. `src/index.css` only holds the Tailwind
import and the `@theme` token declarations below.

## No UI component libraries without asking first

Do not add shadcn/ui, Radix, MUI, or any other UI library. Build components
from plain elements + Tailwind. If a component is genuinely hard to get right
by hand (e.g. an accessible combobox, a date picker), **ask the user before
installing anything** — don't add the dependency unilaterally.

## Brand colors are declared tokens, never raw hex in components

Every brand color lives in the `@theme` block in [src/index.css](../../../src/index.css)
as `--color-trick-*`, which Tailwind v4 turns automatically into utilities.
Brand colors (from the Figma "Brand Identity Guidelines" file) are three
ramps — `primary` (violet), `secondary` (cyan), `accent` (magenta) — each
with shades `50`-`900`; neutrals (`black`/`white`/`dark`/`gray`/text tiers)
are separate, ungraded tokens:

```css
@theme {
  --color-trick-primary-500: #9516e1;
  --color-trick-secondary-300: #02d0d9;
  --color-trick-accent-400: #ca0acf;
  --color-trick-black: oklch(0.08 0.02 280);
  --color-trick-white: oklch(0.99 0.003 280);
  /* ... */
}
```

```tsx
// use the generated utilities
<div className="bg-trick-primary-500 text-trick-white" />
```

Never write `bg-[#9516e1]` or a raw hex/rgb value inside a component. If a
new shade is needed, add it to the `@theme` block first, then consume it as
a utility. This keeps a full rebrand to a single file edit.

The three brand ramps are the real values from the Figma brand kit, not
placeholders — don't re-tune them. The neutrals are still perceptually-tuned
oklch placeholders until the brand kit defines grays explicitly.

## No transparent colors for text

Never use opacity modifiers on text colors, e.g. `text-neutral-900/50`,
`text-trick-white/70`. If you need a muted/secondary text color, declare a
dedicated solid token for it (e.g. `--color-trick-gray`) and use that —
don't fake it with alpha transparency. This keeps contrast predictable and
avoids inconsistent muted tones scattered across components.

Transparency is fine for non-text uses (overlays, backgrounds, borders)
where it doesn't affect text legibility.

The one text exception is `text-transparent` paired with `bg-clip-text` for
gradient-fill headings (e.g. the "make them" hero text — see
[Hero.tsx](../../../src/components/Hero/Hero.tsx)). That's not a muted/faded
color — the rendered text is fully opaque, just filled with a gradient
instead of a flat color — so it isn't what the no-transparent-text rule is
guarding against. Opacity modifiers like `text-trick-white/70` are still
never allowed.

## Typography is also tokenized

Font families are declared in the same `@theme` block, even though we're
using generic system fonts for now:

```css
@theme {
  --font-trick-sans: 'Inter', system-ui, 'Segoe UI', Roboto, sans-serif;
  --font-trick-heading: 'Inter', system-ui, 'Segoe UI', Roboto, sans-serif;
  --font-trick-mono: ui-monospace, 'SFMono-Regular', Consolas, monospace;
}
```

Use `font-trick-sans` / `font-trick-heading` / `font-trick-mono` in
components — never a raw `font-sans` or an inline `font-family`. When the
real brand typefaces are provided, only this block changes.

## Cut corners: the site's recurring shape motif

Almost every card, button and container in the design shares one corner
mask: the top-left and bottom-right corners are cut on the diagonal, the
top-right and bottom-left stay square. It's implemented once as `clip-mask`
in [src/index.css](../../../src/index.css):

```tsx
<a className="clip-mask [--clip-cut-size:0.75rem] bg-trick-purple ...">
  Contact Us
</a>
```

- `--clip-cut-size` controls the cut on **both axes equally** (default
  `1.25rem`, overridden per element with an arbitrary property) — that's
  what makes it read as a true diagonal regardless of the element's aspect
  ratio. **Do not copy a `clip-path: polygon(...)` straight out of browser
  devtools/Figma and paste it in verbatim.** Those percentages are relative
  to the specific box they were measured on; applied to a differently-shaped
  element they distort into something that doesn't look like a cut at all.
  This bit us once already — see the `clip-mask` comment in `index.css`.
- Don't hand-roll a second clip-path for a "corner cut" element — reuse
  `clip-mask` and tune `--clip-cut-size`. For the mirrored version (large
  corners on top-right/bottom-left instead), flip it with a transform
  (`scale-x-[-1]`) rather than writing a new polygon.
- A large single soft corner (like the logo lockup) is a separate thing:
  plain `border-radius` (e.g. `rounded-tl-[4rem]`), no clip-path involved.

See [Button.tsx](../../../src/components/Button/Button.tsx) for it in use.
