# `@llvkagami/icons`

Independent icon library providing native DOM bindings and React components from a single package with zero runtime dependencies.

## Install

```bash
pnpm add @llvkagami/icons
```

## React

```tsx
import { IconProvider, SearchIcon } from '@llvkagami/icons/react';
import { DynamicIcon } from '@llvkagami/icons/react/dynamic';

export function Example() {
  return (
    <IconProvider size={18} strokeWidth={2}>
      <SearchIcon />
      <DynamicIcon name="check" />
    </IconProvider>
  );
}
```

## Native DOM

```ts
import { SearchIcon } from '@llvkagami/icons';
import { DynamicIcon } from '@llvkagami/icons/dynamic';

// Detached <svg>
const svg = SearchIcon.toElement({ size: 16 });

// Mounted into a parent with dispose()
const icon = SearchIcon.create(container, { size: 16 });
icon.dispose();

// On-demand dynamic loading
const dynamic = DynamicIcon.create(container, 'search', { size: 16 });
await dynamic.setName('check');
dynamic.dispose();
```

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
