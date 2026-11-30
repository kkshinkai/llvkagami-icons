import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type IconStatus = 'stable' | 'experimental';

export interface CatalogIcon {
  readonly name: string;
  readonly componentName: string;
  readonly status: IconStatus;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly description: string;
  readonly svgSource: string;
  readonly innerSvg: string;
}

function toComponentName(name: string): string {
  const pascal = name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return `${pascal}Icon`;
}

function extractInnerSvg(source: string, file: string): string {
  const match = source.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/i);
  if (!match) {
    throw new Error(`${file}: unable to extract <svg> inner markup`);
  }
  return match[1].trim();
}

function resolveIconsDirectory(): string {
  const candidates = [
    resolve(process.cwd(), '../icons'),
    resolve(process.cwd(), 'icons'),
    resolve(dirname(fileURLToPath(import.meta.url)), '../../../icons'),
    resolve(dirname(fileURLToPath(import.meta.url)), '../../../../icons'),
  ];
  for (const dir of candidates) {
    if (existsSync(dir)) return dir;
  }
  throw new Error(`Unable to locate icons/ directory. Tried: ${candidates.join(', ')}`);
}

export function loadIconCatalog(): CatalogIcon[] {
  const iconsDir = resolveIconsDirectory();
  const svgFiles = readdirSync(iconsDir)
    .filter(file => file.endsWith('.svg'))
    .sort();

  return svgFiles.map(svgFile => {
    const name = svgFile.slice(0, -4);
    const svgSource = readFileSync(join(iconsDir, svgFile), 'utf8').trim();
    const metaRaw = readFileSync(join(iconsDir, `${name}.json`), 'utf8');
    const meta = JSON.parse(metaRaw) as {
      status: IconStatus;
      categories: string[];
      tags: string[];
      description?: string;
    };

    return {
      name,
      componentName: toComponentName(name),
      status: meta.status,
      categories: meta.categories,
      tags: meta.tags,
      description: meta.description ?? '',
      svgSource,
      innerSvg: extractInnerSvg(svgSource, svgFile),
    };
  });
}
