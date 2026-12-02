# `@llvkagami/icons`

Independent icon library providing native DOM bindings and React components from a single package with zero runtime dependencies.

## Install

```bash
pnpm add @llvkagami/icons
```

## React

```tsx
import { IconProvider, MagnifyingglassIcon } from '@llvkagami/icons/react';
import { DynamicIcon } from '@llvkagami/icons/react/dynamic';

export function Example() {
  return (
    <IconProvider size={18} strokeWidth={2}>
      <MagnifyingglassIcon />
      <DynamicIcon name="checkmark" />
    </IconProvider>
  );
}
```

## Native DOM

```ts
import { MagnifyingglassIcon } from '@llvkagami/icons';
import { DynamicIcon } from '@llvkagami/icons/dynamic';

// Detached <svg>
const svg = MagnifyingglassIcon.toElement({ size: 16 });

// Mounted into a parent with dispose()
const icon = MagnifyingglassIcon.create(container, { size: 16 });
icon.dispose();

// On-demand dynamic loading
const dynamic = DynamicIcon.create(container, 'magnifyingglass', { size: 16 });
await dynamic.setName('checkmark');
dynamic.dispose();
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
