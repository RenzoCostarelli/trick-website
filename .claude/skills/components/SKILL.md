---
name: components
description: Conventions for creating React components and pages in the Trick Studios codebase — folder structure, TypeScript typing rules, and package manager. Use whenever creating, moving, or restructuring a component, hook, or page.
---

# Components & Project Conventions

## pnpm, always

Every install/remove/run goes through pnpm — `pnpm add`, `pnpm add -D`,
`pnpm remove`, `pnpm dev`, `pnpm build`. Never `npm` or `yarn`, and never
edit `package.json` dependencies by hand without also running `pnpm install`
to keep `pnpm-lock.yaml` in sync.

## One folder per component

Every component (and page) lives in its own folder named after it, with a
barrel file:

```
src/components/SmoothScroll/
  SmoothScroll.tsx
  index.ts        -> export { SmoothScroll } from './SmoothScroll'
```

Pages follow the same pattern under `src/pages/`. Other component-local
files (types, small subcomponents only used by that component) also go
inside that folder. Import from the folder, not the file:

```ts
import { SmoothScroll } from '@/components/SmoothScroll'
```

The `@/*` path alias maps to `src/*` (see [tsconfig.app.json](../../../tsconfig.app.json)
and [vite.config.ts](../../../vite.config.ts)) — use it instead of relative
`../../` chains.

## TypeScript: no `any`, ever

`typescript/no-explicit-any` is set to `error` in [.oxlintrc.json](../../../.oxlintrc.json).
If a type is genuinely unknown, use `unknown` and narrow it, or write the
real type — don't reach for `any` to silence the compiler.

## Don't over-abstract

Match the project's general engineering rules: no premature abstractions,
no UI library additions without asking (see [[ui-styles]] for the styling
side of that rule), no speculative props/config for hypothetical future
needs.
