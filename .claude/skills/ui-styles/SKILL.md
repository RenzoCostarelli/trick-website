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
as `--color-trick-*`, which Tailwind v4 turns automatically into utilities:

```css
@theme {
  --color-trick-purple: #8b2fe0;
  --color-trick-blue: #3bc9f0;
  --color-trick-black: #0a0a0f;
  --color-trick-white: #ffffff;
  /* ... */
}
```

```tsx
// use the generated utilities
<div className="bg-trick-blue text-trick-white" />
```

Never write `bg-[#3bc9f0]` or a raw hex/rgb value inside a component. If a
new brand color is needed, add it to the `@theme` block first, then consume
it as a utility. This keeps a full rebrand to a single file edit.

The current hex values are placeholders pulled from the reference designs
(`site.pdf` / `old.png`) — expect them to be swapped for the real brand kit
later without any component code changing.

## No transparent colors for text

Never use opacity modifiers on text colors, e.g. `text-neutral-900/50`,
`text-trick-white/70`. If you need a muted/secondary text color, declare a
dedicated solid token for it (e.g. `--color-trick-gray`) and use that —
don't fake it with alpha transparency. This keeps contrast predictable and
avoids inconsistent muted tones scattered across components.

Transparency is fine for non-text uses (overlays, backgrounds, borders)
where it doesn't affect text legibility.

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
