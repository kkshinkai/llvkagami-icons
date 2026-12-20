#!/usr/bin/env node
// Render icons to a PNG review sheet so drawings can be inspected without a browser.
//
// Usage:
//   node .agents/skills/draw-icon/scripts/render-sheet.mjs --out <sheet.png> <icon|file.svg>... [--ref <icon>...]
//
// Each row shows one icon at 16px, 20px and 24px (pixel-exact, magnified with
// nearest-neighbour scaling so antialiasing and clotting stay visible) and a
// large vector view over keyline guides (2..22 live area, r = 8.5 circle,
// 15 x 15 square). The bottom strip lines every icon, references included, up
// at 24px for side-by-side weight and size comparison. With --strip, only the
// strip is drawn (handy for whole families).
//
// Arguments ending in .svg are read as files (drafts); anything else is read
// from icons/<name>.svg. Icons listed after --ref are only drawn in the strip.

import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const args = process.argv.slice(2);
let out = 'sheet.png';
const subjects = [];
const refs = [];
let target = subjects;
let stripOnly = false;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--strip') stripOnly = true;
  else if (args[i] === '--ref') target = refs;
  else target.push(args[i]);
}
if (subjects.length === 0) {
  console.error('usage: render-sheet.mjs --out <sheet.png> <icon|file.svg>... [--ref <icon>...]');
  process.exit(1);
}

const INK = '#111111';

function load(spec) {
  const file = spec.endsWith('.svg') ? resolve(spec) : join(root, 'icons', `${spec}.svg`);
  const source = readFileSync(file, 'utf8');
  const match = source.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
  if (!match) throw new Error(`${file}: no <svg> root`);
  return { name: basename(file, '.svg'), inner: match[1].replaceAll('currentColor', INK) };
}

const ROOT_ATTRS = `fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;

function standalone(inner, size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" ${ROOT_ATTRS}>${inner}</svg>`;
}

function pixels(inner, size) {
  const png = new Resvg(standalone(inner, size), { background: 'white', fitTo: { mode: 'width', value: size } })
    .render()
    .asPng();
  return `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
}

const GUIDES = `
  <rect x="0" y="0" width="24" height="24" fill="#ffffff" stroke="none" />
  <rect x="2" y="2" width="20" height="20" fill="none" stroke="#f3b4b4" stroke-width="0.06" stroke-dasharray="0.3 0.3" />
  <circle cx="12" cy="12" r="8.5" fill="none" stroke="#b9d3f5" stroke-width="0.06" />
  <rect x="4.5" y="4.5" width="15" height="15" rx="1.75" fill="none" stroke="#b9e3c3" stroke-width="0.06" />
  <path d="M12 0V24M0 12H24" stroke="#e6e6e6" stroke-width="0.04" />`;

const items = stripOnly ? [] : subjects.map(load);
const references = refs.map(load);
const BIG = 240;
const PAD = 16;
const LABEL = 22;
const smallSizes = [
  [16, 5],
  [20, 4],
  [24, 4],
];
const smallWidth = smallSizes.reduce((sum, [s, k]) => sum + s * k + PAD, 0);
const rowHeight = BIG + LABEL + PAD;
const width = stripOnly ? 1200 : PAD + smallWidth + BIG + PAD;
const strip = [...(stripOnly ? subjects.map(load) : items), ...references];
const stripScale = 3;
const stripCell = 24 * stripScale + 12;
const perLine = Math.max(1, Math.floor((width - PAD) / stripCell));
const stripLines = Math.ceil(strip.length / perLine);
const height = PAD + items.length * rowHeight + LABEL + stripLines * (stripCell + LABEL) + PAD;

const parts = [`<rect width="${width}" height="${height}" fill="#fafafa" />`];
items.forEach((item, row) => {
  const y = PAD + row * rowHeight;
  parts.push(`<text x="${PAD}" y="${y + 15}" font-family="Helvetica, Arial, sans-serif" font-size="15" fill="#333">${item.name}</text>`);
  let x = PAD;
  for (const [size, k] of smallSizes) {
    parts.push(
      `<image x="${x}" y="${y + LABEL}" width="${size * k}" height="${size * k}" image-rendering="optimizeSpeed" href="${pixels(item.inner, size)}" />`,
      `<text x="${x}" y="${y + LABEL + size * k + 14}" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#888">${size}px</text>`,
    );
    x += size * k + PAD;
  }
  parts.push(
    `<svg x="${x}" y="${y + LABEL}" width="${BIG}" height="${BIG}" viewBox="0 0 24 24" ${ROOT_ATTRS}>${GUIDES}${item.inner}</svg>`,
  );
});
const stripTop = PAD + items.length * rowHeight;
parts.push(`<text x="${PAD}" y="${stripTop + 15}" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#555">24px strip (subjects, then references)</text>`);
strip.forEach((item, i) => {
  const x = PAD + (i % perLine) * stripCell;
  const y = stripTop + LABEL + Math.floor(i / perLine) * (stripCell + LABEL);
  parts.push(
    `<image x="${x}" y="${y}" width="${24 * stripScale}" height="${24 * stripScale}" image-rendering="optimizeSpeed" href="${pixels(item.inner, 24)}" />`,
    `<text x="${x}" y="${y + 24 * stripScale + 13}" font-family="Helvetica, Arial, sans-serif" font-size="9" fill="#777">${item.name.slice(0, 16)}</text>`,
  );
});

const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${parts.join('')}</svg>`;
const png = new Resvg(sheet, { background: '#fafafa', font: { loadSystemFonts: true } }).render().asPng();
writeFileSync(out, png);
console.log(`wrote ${out} (${width}x${height}, ${items.length} icon(s), ${references.length} reference(s))`);
