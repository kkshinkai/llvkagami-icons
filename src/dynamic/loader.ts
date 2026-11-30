import type { IconNode } from '../types.js';
import { dynamicIconImports, type IconName, type IconNodeModule } from './imports.js';

const importers: Readonly<Record<string, () => Promise<IconNodeModule>>> = dynamicIconImports;
const iconNodeCache = new Map<string, IconNode>();
const inflightLoads = new Map<string, Promise<IconNode>>();

export function isIconName(value: string): value is IconName {
  return Object.hasOwn(importers, value);
}

export function getCachedIconNode(name: IconName): IconNode | undefined {
  return iconNodeCache.get(name);
}

export function loadIconNode(name: IconName): Promise<IconNode> {
  const cached = iconNodeCache.get(name);
  if (cached) {
    return Promise.resolve(cached);
  }
  const loader = importers[name];
  if (!loader) {
    return Promise.reject(new Error(`Unknown icon name: ${JSON.stringify(name)}`));
  }
  const existing = inflightLoads.get(name);
  if (existing) {
    return existing;
  }
  const pending = loader()
    .then(mod => {
      iconNodeCache.set(name, mod.iconNode);
      return mod.iconNode;
    })
    .finally(() => {
      inflightLoads.delete(name);
    });
  inflightLoads.set(name, pending);
  return pending;
}

/** @internal Exposed for tests that verify cold-load and race behavior. */
export function clearIconNodeCache(): void {
  iconNodeCache.clear();
  inflightLoads.clear();
}
