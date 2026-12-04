# `@llvkagami/icons`

Independent SVG icon library for the DOM and React from a single package with zero runtime dependencies.

## Install

```bash
npm install @llvkagami/icons@alpha
```

## DOM

```ts
import { MagnifyingGlassIcon } from '@llvkagami/icons';
import { DynamicIcon } from '@llvkagami/icons/dynamic';

// Mounted into a parent with dispose()
const icon = new MagnifyingGlassIcon(container, { size: 16 });
icon.dispose();

// Detached <svg>
const svg = MagnifyingGlassIcon.toElement({ size: 16 });

// On-demand dynamic loading
const dynamic = new DynamicIcon(container, 'magnifying-glass', { size: 16 });
await dynamic.setName('checkmark');
dynamic.dispose();
```

## React

```tsx
import { IconProvider, MagnifyingGlassIcon } from '@llvkagami/icons/react';
import { DynamicIcon } from '@llvkagami/icons/react/dynamic';

export function Example() {
  return (
    <IconProvider size={18} strokeWidth={1.5}>
      <MagnifyingGlassIcon />
      <DynamicIcon name="checkmark" />
    </IconProvider>
  );
}
```

## Naming Policy

**Even in stable releases, `@llvkagami/icons` never guarantees that icon names will remain unchanged.** Icon names may be renamed whenever naming consistency or taxonomy improves, without maintaining permanent legacy aliases. Consumers that persist icon names should treat upgrades as explicit migrations.

## Development

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test

# Documentation site
pnpm --dir site install
pnpm site:dev
```
