// Validate individual icons without regenerating the package, so several drafts
// can be checked in parallel.
//
// Usage: pnpm exec tsx .agents/skills/draw-icon/scripts/check-icons.ts <name>...
//
// Errors (exit 1): name grammar, SVG primitives and metadata, as enforced by
// scripts/build-icons.ts. Warnings: solid fills in outline icons (review them
// against the outline catalog test), unusual stroke weights, and coordinates
// with more than two decimals.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseIconMetadata, parseIconSVG, validateIconName } from '../../../../scripts/build-icons.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const names = process.argv.slice(2).map(arg => arg.replace(/^icons\//, '').replace(/\.(svg|json)$/, ''));
if (names.length === 0) {
  console.error('usage: check-icons.ts <name>...');
  process.exit(1);
}

const WEIGHTS = new Set(['1', '1.15', '1.25', '1.5']);
let failed = false;

for (const name of names) {
  const problems: string[] = [];
  const warnings: string[] = [];
  const svgFile = join(root, 'icons', `${name}.svg`);
  const jsonFile = join(root, 'icons', `${name}.json`);
  try {
    validateIconName(name);
  } catch (error) {
    problems.push((error as Error).message);
  }
  if (!existsSync(svgFile)) problems.push(`missing icons/${name}.svg`);
  if (!existsSync(jsonFile)) problems.push(`missing icons/${name}.json`);
  if (existsSync(svgFile)) {
    const source = readFileSync(svgFile, 'utf8');
    try {
      const nodes = parseIconSVG(source, `${name}.svg`);
      for (const [index, [tag, attrs]] of nodes.entries()) {
        const width = attrs.strokeWidth;
        if (width && !WEIGHTS.has(width)) warnings.push(`[${index}] <${tag}> stroke-width ${width} is outside 1 / 1.15 / 1.25 / 1.5`);
        if (attrs.fill === 'currentColor' && !name.endsWith('-fill')) {
          warnings.push(`[${index}] <${tag}> is solid in an outline icon; keep only dots, punctuation, directional markers or active insets solid`);
        }
      }
    } catch (error) {
      problems.push((error as Error).message);
    }
    const long = source.match(/\d+\.\d{3,}/g);
    if (long) problems.push(`coordinates with more than two decimals: ${[...new Set(long)].slice(0, 5).join(', ')}`);
  }
  if (existsSync(jsonFile)) {
    try {
      const meta = parseIconMetadata(readFileSync(jsonFile, 'utf8'), `${name}.json`);
      if (meta.status !== 'experimental') warnings.push(`status is ${meta.status}; new drawings start as experimental`);
      if (!meta.description) problems.push('description is empty');
      if (meta.tags.length < 3) warnings.push('fewer than three search tags');
    } catch (error) {
      problems.push((error as Error).message);
    }
  }
  if (problems.length) failed = true;
  const status = problems.length ? 'FAIL' : warnings.length ? 'WARN' : 'OK';
  console.log(`${status} ${name}`);
  for (const p of problems) console.log(`  error: ${p}`);
  for (const w of warnings) console.log(`  warning: ${w}`);
}

process.exit(failed ? 1 : 0);
