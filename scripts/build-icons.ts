/** Generates icon data nodes, DOM/React modules, and dynamic import map from icons/. */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseSync } from 'svgson';
import type { IconNode, IconPrimitiveTag, IconStatus } from '../src/types.js';

const GENERATED_HEADER = '/** Generated from icons/ by scripts/build-icons.ts; do not edit. */\n';

const ROOT_ATTRIBUTES: Readonly<Record<string, string>> = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: '24',
  height: '24',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const PRIMITIVE_ATTRIBUTES: Readonly<Record<IconPrimitiveTag, readonly string[]>> = {
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  path: ['d'],
  polygon: ['points'],
  polyline: ['points'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
};

const RESERVED_EXPORTS = new Set([
  'Icon',
  'DynamicIcon',
  'IconProvider',
  'IconContext',
  'createSvg',
  'defineIcon',
  'createReactIcon',
  'useIconContext',
]);

export interface IconReviewNotes {
  readonly approved?: readonly string[];
  readonly rejected?: readonly string[];
  readonly keywords?: readonly string[];
}

export interface IconMetadata {
  readonly status: IconStatus;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly description?: string;
  readonly notes?: IconReviewNotes;
}

export interface ParsedIconRecord {
  readonly name: string;
  readonly exportName: string;
  readonly nodes: IconNode;
  readonly metadata: IconMetadata;
}

export interface BuildIconsResult {
  readonly total: number;
  readonly stable: number;
  readonly experimental: number;
}

function isIconTag(name: string): name is IconPrimitiveTag {
  return Object.hasOwn(PRIMITIVE_ATTRIBUTES, name);
}

export function toExportName(name: string): string {
  const pascal = name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return `${pascal}Icon`;
}

export function parseIconSvg(source: string, file: string): IconNode {
  const svg = parseSync(source, { camelcase: true });
  if (svg.name !== 'svg' || svg.attributes.viewBox !== ROOT_ATTRIBUTES.viewBox) {
    throw new Error(`${file}: expected an <svg> with viewBox="0 0 24 24"`);
  }
  for (const [key, expected] of Object.entries(ROOT_ATTRIBUTES)) {
    if (svg.attributes[key] !== expected) {
      throw new Error(
        `${file}: expected root attribute ${key}=${JSON.stringify(expected)}, received ${JSON.stringify(svg.attributes[key])}`,
      );
    }
  }
  for (const key of Object.keys(svg.attributes)) {
    if (!Object.hasOwn(ROOT_ATTRIBUTES, key)) {
      throw new Error(`${file}: unsupported root attribute ${key}`);
    }
  }
  if (svg.children.length === 0) {
    throw new Error(`${file}: expected at least one drawing primitive`);
  }
  return svg.children.map((node): IconNode[number] => {
    if (!isIconTag(node.name) || node.children.length > 0) {
      throw new Error(`${file}: expected flat SVG primitives, received ${node.name || node.type}`);
    }
    if ('style' in node.attributes) {
      throw new Error(`${file}: inline style attributes are not allowed`);
    }
    const cleaned: Record<string, string> = {};
    for (const [key, value] of Object.entries(node.attributes)) {
      if (key === 'fill' || key === 'stroke') {
        if (value !== 'none' && value !== 'currentColor') {
          throw new Error(`${file}: ${key} must be "none" or "currentColor"`);
        }
        cleaned[key] = value;
      } else if (key === 'fillRule' && (node.name === 'path' || node.name === 'polygon')) {
        if (value !== 'evenodd' && value !== 'nonzero') {
          throw new Error(`${file}: fill-rule must be "evenodd" or "nonzero"`);
        }
        cleaned[key] = value;
      } else if (!PRIMITIVE_ATTRIBUTES[node.name].includes(key)) {
        throw new Error(`${file}: unsupported <${node.name}> attribute ${key}`);
      } else {
        cleaned[key] = value;
      }
    }
    return [node.name, cleaned];
  });
}

function parseOptionalStringList(
  value: unknown,
  fieldPath: string,
  file: string,
): readonly string[] | undefined {
  if (value === undefined) return undefined;
  if (
    !Array.isArray(value) ||
    !value.every(item => typeof item === 'string' && item.trim().length > 0)
  ) {
    throw new Error(`${file}: ${fieldPath} must be an array of non-empty strings`);
  }
  return value as string[];
}

export function parseIconMetadata(raw: string, file: string): IconMetadata {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${file}: invalid JSON metadata (${String(error)})`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${file}: metadata must be a JSON object`);
  }
  const record = parsed as Record<string, unknown>;
  if (record.status !== 'stable' && record.status !== 'experimental') {
    throw new Error(`${file}: status must be "stable" or "experimental"`);
  }
  if (
    !Array.isArray(record.categories) ||
    record.categories.length === 0 ||
    !record.categories.every(item => typeof item === 'string' && item.trim().length > 0)
  ) {
    throw new Error(`${file}: categories must be a non-empty array of strings`);
  }
  if (
    !Array.isArray(record.tags) ||
    !record.tags.every(item => typeof item === 'string' && item.trim().length > 0)
  ) {
    throw new Error(`${file}: tags must be an array of non-empty strings`);
  }
  if (record.description !== undefined && typeof record.description !== 'string') {
    throw new Error(`${file}: description must be a string when provided`);
  }

  let notes: IconReviewNotes | undefined;
  if (record.notes !== undefined) {
    if (typeof record.notes !== 'object' || record.notes === null || Array.isArray(record.notes)) {
      throw new Error(`${file}: notes must be an object when provided`);
    }
    const notesObj = record.notes as Record<string, unknown>;
    notes = {
      approved: parseOptionalStringList(notesObj.approved, 'notes.approved', file),
      rejected: parseOptionalStringList(notesObj.rejected, 'notes.rejected', file),
      keywords: parseOptionalStringList(notesObj.keywords, 'notes.keywords', file),
    };
  }

  return {
    status: record.status,
    categories: record.categories as string[],
    tags: record.tags as string[],
    description: record.description,
    notes,
  };
}

const BANNED_SYNONYM_TOKENS: Readonly<Record<string, string>> = {
  off: 'slash',
  check: 'checkmark',
  x: 'xmark',
  close: 'xmark',
  cross: 'xmark',
  doc: 'file',
  person: 'user',
  house: 'home',
};

export function validateIconName(name: string): void {
  const tokens = name.split('-');
  for (const token of tokens) {
    const preferred = BANNED_SYNONYM_TOKENS[token];
    if (preferred) {
      throw new Error(`${name}.svg: disallowed token "${token}"; use "${preferred}" instead`);
    }
  }
  const fillIndex = tokens.indexOf('fill');
  if (fillIndex !== -1 && fillIndex !== tokens.length - 1) {
    throw new Error(`${name}.svg: "fill" must always be the final segment`);
  }
  const badgeIndex = tokens.indexOf('badge');
  if (badgeIndex !== -1 && (badgeIndex === 0 || badgeIndex === tokens.length - 1)) {
    throw new Error(`${name}.svg: "badge" must sit between a subject and a modifier`);
  }
}

export function readIconSources(iconsDirectory: string): ParsedIconRecord[] {
  const entries = readdirSync(iconsDirectory).sort();
  const svgFiles = entries.filter(file => file.endsWith('.svg'));
  const jsonFiles = new Set(entries.filter(file => file.endsWith('.json')));
  const svgBaseNames = new Set(svgFiles.map(file => file.slice(0, -4)));

  for (const jsonFile of jsonFiles) {
    const base = jsonFile.slice(0, -5);
    if (!svgBaseNames.has(base)) {
      throw new Error(`${jsonFile}: orphan metadata file without matching ${base}.svg`);
    }
  }

  const seenExports = new Set<string>(RESERVED_EXPORTS);
  const records: ParsedIconRecord[] = [];

  for (const svgFile of svgFiles) {
    const name = svgFile.slice(0, -4);
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || name === 'index') {
      throw new Error(`${svgFile}: use a lowercase kebab-case filename other than index`);
    }
    validateIconName(name);
    const jsonFile = `${name}.json`;
    if (!jsonFiles.has(jsonFile)) {
      throw new Error(`${svgFile}: missing companion metadata file ${jsonFile}`);
    }
    const exportName = toExportName(name);
    if (seenExports.has(exportName)) {
      throw new Error(`${svgFile}: duplicate or reserved export name ${exportName}`);
    }
    seenExports.add(exportName);

    const nodes = parseIconSvg(readFileSync(join(iconsDirectory, svgFile), 'utf8'), svgFile);
    const metadata = parseIconMetadata(
      readFileSync(join(iconsDirectory, jsonFile), 'utf8'),
      jsonFile,
    );

    records.push({ name, exportName, nodes, metadata });
  }

  return records;
}

function collectExistingFiles(srcDirectory: string, folders: readonly string[]): string[] {
  return folders.flatMap(folder => {
    const dir = join(srcDirectory, folder);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter(file => file.endsWith('.ts'))
      .sort()
      .map(file => `${folder}/${file}`);
  });
}

export function buildIcons(packageRoot: string, check = false): BuildIconsResult {
  const iconsDirectory = join(packageRoot, 'icons');
  const srcDirectory = join(packageRoot, 'src');
  const records = readIconSources(iconsDirectory);

  const stableCount = records.filter(record => record.metadata.status === 'stable').length;
  const output = new Map<string, string>();

  const domIconExports: string[] = [];
  const reactIconExports: string[] = [];
  const dynamicEntries: string[] = [];

  for (const record of records) {
    const { name, exportName, nodes } = record;
    const serializedNodes = JSON.stringify(nodes, null, 2);

    // Pure zero-dependency node module shared by DOM, React, and DynamicIcon chunks
    output.set(
      `nodes/${name}.ts`,
      `${GENERATED_HEADER}import type { IconNode } from '../types.js';\n\nexport const iconNode: IconNode = ${serializedNodes};\n`,
    );

    output.set(
      `icons/${name}.ts`,
      `${GENERATED_HEADER}import { defineIcon } from '../create.js';\nimport { iconNode } from '../nodes/${name}.js';\nimport type { Icon } from '../types.js';\n\nexport { iconNode };\n\nconst ${exportName}: Icon = /* @__PURE__ */ defineIcon(${JSON.stringify(name)}, iconNode);\n\nexport default ${exportName};\n`,
    );
    domIconExports.push(`export { default as ${exportName} } from './${name}.js';`);

    output.set(
      `react/icons/${name}.ts`,
      `${GENERATED_HEADER}import { iconNode } from '../../nodes/${name}.js';\nimport { createReactIcon, type ReactIconComponent } from '../create.js';\n\nexport { iconNode };\n\nconst ${exportName}: ReactIconComponent = /* @__PURE__ */ createReactIcon(${JSON.stringify(name)}, iconNode);\n\nexport default ${exportName};\n`,
    );
    reactIconExports.push(`export { default as ${exportName} } from './${name}.js';`);

    dynamicEntries.push(`  ${JSON.stringify(name)}: () => import('../nodes/${name}.js'),`);
  }

  output.set(
    'icons/index.ts',
    GENERATED_HEADER + (domIconExports.join('\n') || 'export {};') + '\n',
  );
  output.set(
    'react/icons/index.ts',
    GENERATED_HEADER + (reactIconExports.join('\n') || 'export {};') + '\n',
  );
  const dynamicBody =
    dynamicEntries.length > 0 ? `{\n${dynamicEntries.join('\n')}\n}` : '{}';
  output.set(
    'dynamic/imports.ts',
    `${GENERATED_HEADER}import type { IconNode } from '../types.js';\n\nexport type IconNodeModule = { readonly iconNode: IconNode };\n\nexport const dynamicIconImports = ${dynamicBody} as const satisfies Readonly<Record<string, () => Promise<IconNodeModule>>>;\n\nexport type IconName = keyof typeof dynamicIconImports;\n\nexport const iconNames: readonly IconName[] = Object.keys(dynamicIconImports) as IconName[];\n`,
  );

  const managedFolders = ['nodes', 'icons', 'react/icons'] as const;
  const existing = collectExistingFiles(srcDirectory, managedFolders);
  if (existsSync(join(srcDirectory, 'dynamic/imports.ts'))) {
    existing.push('dynamic/imports.ts');
  }

  const legacyDirs = ['aliases', 'react/aliases'];
  const stale = existing.filter(file => !output.has(file));
  for (const legacyDir of legacyDirs) {
    if (existsSync(join(srcDirectory, legacyDir))) {
      stale.push(`${legacyDir}/`);
    }
  }

  for (const [file, content] of output) {
    const targetPath = join(srcDirectory, file);
    if (!existsSync(targetPath) || readFileSync(targetPath, 'utf8') !== content) {
      stale.push(file);
    }
  }

  if (check && stale.length > 0) {
    throw new Error(`Generated icon files are out of sync: ${stale.join(', ')}. Run pnpm generate.`);
  }

  if (!check) {
    for (const legacyDir of legacyDirs) {
      const fullPath = join(srcDirectory, legacyDir);
      if (existsSync(fullPath)) rmSync(fullPath, { recursive: true, force: true });
    }
    for (const file of existing) {
      if (!output.has(file)) {
        unlinkSync(join(srcDirectory, file));
      }
    }
    for (const [file, content] of output) {
      const targetPath = join(srcDirectory, file);
      mkdirSync(dirname(targetPath), { recursive: true });
      writeFileSync(targetPath, content);
    }
  }

  return {
    total: records.length,
    stable: stableCount,
    experimental: records.length - stableCount,
  };
}

const isEntrypoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isEntrypoint) {
  const check = process.argv.includes('--check');
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const result = buildIcons(root, check);
  const verb = check ? 'Checked' : 'Generated';
  process.stdout.write(
    `${verb} ${result.total} icon(s) (${result.stable} stable, ${result.experimental} experimental).\n`,
  );
}
