/** Generated from icons/ by scripts/build-icons.ts; do not edit. */
import type { IconNode } from '../types.js';

export type IconNodeModule = { readonly iconNode: IconNode };

export const dynamicIconImports = {
  "arrow-right": () => import('../nodes/arrow-right.js'),
  "bell-dot": () => import('../nodes/bell-dot.js'),
  "bell-minus": () => import('../nodes/bell-minus.js'),
  "bell-off": () => import('../nodes/bell-off.js'),
  "bell-plus": () => import('../nodes/bell-plus.js'),
  "bell-ring": () => import('../nodes/bell-ring.js'),
  "bell": () => import('../nodes/bell.js'),
  "bookmark": () => import('../nodes/bookmark.js'),
  "calendar": () => import('../nodes/calendar.js'),
  "check": () => import('../nodes/check.js'),
  "download": () => import('../nodes/download.js'),
  "file": () => import('../nodes/file.js'),
  "folder-open": () => import('../nodes/folder-open.js'),
  "folder": () => import('../nodes/folder.js'),
  "home": () => import('../nodes/home.js'),
  "rocket": () => import('../nodes/rocket.js'),
  "search": () => import('../nodes/search.js'),
  "sparkles": () => import('../nodes/sparkles.js'),
  "table": () => import('../nodes/table.js'),
  "thumbs-down": () => import('../nodes/thumbs-down.js'),
  "thumbs-up-down": () => import('../nodes/thumbs-up-down.js'),
  "thumbs-up": () => import('../nodes/thumbs-up.js'),
  "upload": () => import('../nodes/upload.js'),
  "user": () => import('../nodes/user.js'),
  "users": () => import('../nodes/users.js'),
} as const satisfies Readonly<Record<string, () => Promise<IconNodeModule>>>;

export type IconName = keyof typeof dynamicIconImports;

export const iconNames: readonly IconName[] = Object.keys(dynamicIconImports) as IconName[];
