/** Generated from icons/ by scripts/build-icons.ts; do not edit. */
import type { IconNode } from '../types.js';

export type IconNodeModule = { readonly iconNode: IconNode };

export const dynamicIconImports = {
  "arrow-right": () => import('../nodes/arrow-right.js'),
  "bookmark": () => import('../nodes/bookmark.js'),
  "check": () => import('../nodes/check.js'),
  "file": () => import('../nodes/file.js'),
  "folder-open": () => import('../nodes/folder-open.js'),
  "folder": () => import('../nodes/folder.js'),
  "home": () => import('../nodes/home.js'),
  "search": () => import('../nodes/search.js'),
  "sparkles": () => import('../nodes/sparkles.js'),
  "table": () => import('../nodes/table.js'),
} as const satisfies Readonly<Record<string, () => Promise<IconNodeModule>>>;

export type IconName = keyof typeof dynamicIconImports;

export const iconNames: readonly IconName[] = Object.keys(dynamicIconImports) as IconName[];
