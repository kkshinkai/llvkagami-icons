/** Generated from icons/ by scripts/build-icons.ts; do not edit. */
import type { IconNode } from '../types.js';

export type IconNodeModule = { readonly iconNode: IconNode };

export const dynamicIconImports = {} as const satisfies Readonly<Record<string, () => Promise<IconNodeModule>>>;

export type IconName = keyof typeof dynamicIconImports;

export const iconNames: readonly IconName[] = Object.keys(dynamicIconImports) as IconName[];
