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
import {
  APPROVED_LEXICON_TOKENS,
  BADGE_MODIFIER_TOKENS,
  BANNED_ABSTRACT_UI_TOKENS,
  BANNED_SYNONYM_TOKENS,
  CONTAINER_TOKENS,
  CONTENT_TOKENS,
  FILLABLE_CONTAINER_TOKENS,
  NON_FILLABLE_SKELETAL_ROOTS,
  RESERVED_TOKENS,
} from './icon-lexicon.js';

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
  'createSVG',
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

export function parseIconSVG(source: string, file: string): IconNode {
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
      } else if (key === 'strokeWidth' || key === 'strokeMiterlimit') {
        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric <= 0) {
          throw new Error(`${file}: ${key} must be a positive finite number`);
        }
        cleaned[key] = value;
      } else if (key === 'strokeLinecap') {
        if (value !== 'butt' && value !== 'round' && value !== 'square') {
          throw new Error(`${file}: stroke-linecap must be "butt", "round", or "square"`);
        }
        cleaned[key] = value;
      } else if (key === 'strokeLinejoin') {
        if (value !== 'miter' && value !== 'round' && value !== 'bevel') {
          throw new Error(`${file}: stroke-linejoin must be "miter", "round", or "bevel"`);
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

const VERTICAL_DIRECTIONS = new Set(['up', 'down']);
const HORIZONTAL_DIRECTIONS = new Set(['left', 'right']);
const CARDINAL_DIRECTIONS = new Set(['up', 'down', 'left', 'right']);

function isOppositeCardinal(a: string, b: string): boolean {
  return (
    (a === 'up' && b === 'down') ||
    (a === 'down' && b === 'up') ||
    (a === 'left' && b === 'right') ||
    (a === 'right' && b === 'left')
  );
}

function isPerpendicularCardinal(a: string, b: string): boolean {
  return (
    (VERTICAL_DIRECTIONS.has(a) && HORIZONTAL_DIRECTIONS.has(b)) ||
    (HORIZONTAL_DIRECTIONS.has(a) && VERTICAL_DIRECTIONS.has(b))
  );
}

function isContainerTokenAt(tokens: readonly string[], index: number): boolean {
  const token = tokens[index];
  if (!CONTAINER_TOKENS.has(token)) return false;
  // A shaftless arrow triangle and a shaft's triangular head are both content.
  if (token === 'triangle') {
    if (tokens[index + 1] === 'head') return false;
    if (tokens[index - 1] === 'arrow' && CARDINAL_DIRECTIONS.has(tokens[index + 1])) return false;
  }
  // "<shape>-path" (e.g. "rectangle-path", "square-path", "triangle-path") is a motion path, not a container.
  if ((token === 'rectangle' || token === 'square' || token === 'triangle') && tokens[index + 1] === 'path') {
    return false;
  }
  return true;
}

function validateArrowGrammar(name: string, tokens: readonly string[]): void {
  if (tokens[0] !== 'arrow') return;

  // Strip optional trailing container/fill/slash/badge slots to inspect the arrow core.
  const coreEnd = tokens.findIndex(
    (token, index) =>
      index > 0 &&
      (isContainerTokenAt(tokens, index) ||
        token === 'slash' ||
        token === 'badge' ||
        token === 'fill'),
  );
  const fullCore = coreEnd === -1 ? tokens : tokens.slice(0, coreEnd);
  // Validate directions independently of the arrow style.
  let core: readonly string[] = fullCore;
  if (fullCore[1] === 'triangle' && fullCore[2] === 'head') {
    core = ['arrow', ...fullCore.slice(3)];
  } else if (fullCore[1] === 'triangle' && CARDINAL_DIRECTIONS.has(fullCore[2])) {
    if (fullCore.length !== 3) throw new Error(`${name}.svg: arrow triangles take one cardinal direction`);
  } else if (fullCore[1] === 'shape') {
    core = ['arrow', ...fullCore.slice(2)];
  }

  if (core.length === 3 && CARDINAL_DIRECTIONS.has(core[1]) && CARDINAL_DIRECTIONS.has(core[2])) {
    const [, first, second] = core;
    if (isOppositeCardinal(first, second)) {
      throw new Error(
        `${name}.svg: ambiguous opposite arrow "${core.join('-')}"; use "arrow-up-and-down" / "arrow-left-and-right" for double-headed or "arrow-up-arrow-down" / "arrow-right-arrow-left" for parallel arrows`,
      );
    }
    if (HORIZONTAL_DIRECTIONS.has(first) && VERTICAL_DIRECTIONS.has(second)) {
      throw new Error(
        `${name}.svg: diagonal arrows must put vertical before horizontal (use "arrow-${second}-${first}")`,
      );
    }
  }

  if (core.length === 4 && core[2] === 'and' && CARDINAL_DIRECTIONS.has(core[1]) && CARDINAL_DIRECTIONS.has(core[3])) {
    const joined = core.join('-');
    if (joined !== 'arrow-up-and-down' && joined !== 'arrow-left-and-right') {
      throw new Error(
        `${name}.svg: non-canonical double-headed arrow "${joined}"; use "arrow-up-and-down" or "arrow-left-and-right"`,
      );
    }
  }

  if (core.length === 4 && core[2] === 'arrow' && CARDINAL_DIRECTIONS.has(core[1]) && CARDINAL_DIRECTIONS.has(core[3])) {
    const joined = core.join('-');
    if (joined !== 'arrow-up-arrow-down' && joined !== 'arrow-right-arrow-left') {
      throw new Error(
        `${name}.svg: non-canonical parallel arrow "${joined}"; use "arrow-up-arrow-down" or "arrow-right-arrow-left"`,
      );
    }
  }

  if (core[1] === 'turn') {
    const turnCore = core[core.length - 1] === '2' ? core.slice(0, -1) : core;
    if (turnCore.length !== 4 || !isPerpendicularCardinal(turnCore[2], turnCore[3])) {
      throw new Error(
        `${name}.svg: "arrow-turn" must use two perpendicular cardinal directions (<from>-<to>)`,
      );
    }
  }

  if (core[1] === 'u' && core[2] === 'turn') {
    if (
      core.length !== 6 ||
      !isOppositeCardinal(core[3], core[5]) ||
      !isPerpendicularCardinal(core[3], core[4])
    ) {
      throw new Error(
        `${name}.svg: "arrow-u-turn" must use <entry>-<bend>-<exit> where entry and exit are opposite and bend is perpendicular`,
      );
    }
  }

  if (core.includes('to') || core.includes('line')) {
    if (core.length !== 4 || !CARDINAL_DIRECTIONS.has(core[1]) || core[2] !== 'to' || core[3] !== 'line') {
      throw new Error(`${name}.svg: boundary arrows must use "arrow-<direction>-to-line"`);
    }
  }

  // Validate diagonal direction ordering inside compound arrow clauses (e.g. arrow-up-left-and-arrow-down-right).
  for (let i = 0; i < core.length - 1; i += 1) {
    if (HORIZONTAL_DIRECTIONS.has(core[i]) && VERTICAL_DIRECTIONS.has(core[i + 1])) {
      const prev = i > 0 ? core[i - 1] : '';
      if (prev === 'arrow' || prev === 'and') {
        throw new Error(
          `${name}.svg: diagonal arrows must put vertical before horizontal (use "${core[i + 1]}-${core[i]}")`,
        );
      }
    }
  }
}

function validateChevronGrammar(name: string, tokens: readonly string[]): void {
  if (tokens[0] !== 'chevron') return;

  const coreEnd = tokens.findIndex(
    (token, index) =>
      index > 0 &&
      (CONTAINER_TOKENS.has(token) ||
        token === 'slash' ||
        token === 'badge' ||
        token === 'fill'),
  );
  const core = coreEnd === -1 ? tokens : tokens.slice(0, coreEnd);

  if (core.includes('to') || core.includes('line')) {
    if (core.length !== 4 || !CARDINAL_DIRECTIONS.has(core[1]) || core[2] !== 'to' || core[3] !== 'line') {
      throw new Error(`${name}.svg: boundary chevrons must use "chevron-<direction>-to-line"`);
    }
  }

  if (core.length === 4 && core[2] === 'chevron' && CARDINAL_DIRECTIONS.has(core[1]) && CARDINAL_DIRECTIONS.has(core[3])) {
    if (!isOppositeCardinal(core[1], core[3])) {
      throw new Error(
        `${name}.svg: paired chevrons must use opposite cardinal directions (e.g. "chevron-up-chevron-down")`,
      );
    }
  }
}

export function validateIconName(name: string): void {
  const tokens = name.split('-');

  // 1. Check reserved tokens, banned synonyms, and abstract UI action words first.
  for (const [index, token] of tokens.entries()) {
    const reservedReason = RESERVED_TOKENS[token];
    if (reservedReason) {
      throw new Error(`${name}.svg: ${reservedReason}`);
    }
    const preferred = BANNED_SYNONYM_TOKENS[token];
    // "piggy-bank" is a coin box, not the building that "bank" otherwise names.
    if (preferred && !(token === 'bank' && tokens[index - 1] === 'piggy')) {
      throw new Error(`${name}.svg: disallowed token "${token}"; use "${preferred}" instead`);
    }
    if (BANNED_ABSTRACT_UI_TOKENS.has(token)) {
      throw new Error(
        `${name}.svg: disallowed abstract UI action "${token}"; name the concrete physical form instead`,
      );
    }
  }

  // 2. Check badge-dot before closed-lexicon check so the error message is specific.
  const badgeIndex = tokens.indexOf('badge');
  if (badgeIndex === 0) {
    throw new Error(`${name}.svg: "badge" must follow a subject`);
  }
  if (badgeIndex !== -1 && tokens[badgeIndex + 1] === 'dot') {
    throw new Error(`${name}.svg: omit redundant "-dot" after "badge"`);
  }

  // 3. Enforce closed-world lexicon: every token must be explicitly registered.
  for (const token of tokens) {
    if (!APPROVED_LEXICON_TOKENS.has(token)) {
      throw new Error(
        `${name}.svg: unknown token "${token}" is not in scripts/icon-lexicon.ts; use an approved canonical token or register it in scripts/icon-lexicon.ts for review`,
      );
    }
  }

  // 4. Enforce connector placement ("and" and "on").
  const CONNECTOR_TOKENS = new Set(['and', 'on']);
  if (CONNECTOR_TOKENS.has(tokens[0]) || CONNECTOR_TOKENS.has(tokens[tokens.length - 1])) {
    throw new Error(`${name}.svg: connector "${CONNECTOR_TOKENS.has(tokens[0]) ? tokens[0] : tokens[tokens.length - 1]}" cannot be the first or last segment`);
  }
  for (let i = 1; i < tokens.length; i += 1) {
    if (CONNECTOR_TOKENS.has(tokens[i]) && CONNECTOR_TOKENS.has(tokens[i - 1])) {
      throw new Error(`${name}.svg: consecutive connectors "${tokens[i - 1]}-${tokens[i]}" are not allowed`);
    }
  }

  // 5. Enforce canonical tail slot order: <open> -> <slash|broken> -> <badge[-mod]> -> <fill>.
  const fillIndex = tokens.indexOf('fill');
  if (fillIndex !== -1 && fillIndex !== tokens.length - 1) {
    throw new Error(`${name}.svg: "fill" must always be the final segment`);
  }
  const slashIndex = tokens.findIndex((token, index) => token === 'slash' && tokens[index - 1] !== 'forward');
  if (slashIndex === 0) {
    throw new Error(`${name}.svg: "slash" must follow a subject`);
  }
  const brokenIndex = tokens.indexOf('broken');
  if (brokenIndex === 0) {
    throw new Error(`${name}.svg: "broken" must follow a subject`);
  }
  if (slashIndex !== -1 && brokenIndex !== -1) {
    throw new Error(`${name}.svg: cannot combine "slash" and "broken" in the same icon name`);
  }
  const disruptionIndex = slashIndex !== -1 ? slashIndex : brokenIndex;
  const disruptionToken = slashIndex !== -1 ? 'slash' : 'broken';
  if (disruptionIndex !== -1 && badgeIndex !== -1 && disruptionIndex > badgeIndex) {
    throw new Error(`${name}.svg: "${disruptionToken}" must precede "badge"`);
  }
  const openIndex = tokens.indexOf('open');
  if (openIndex === 0) {
    throw new Error(`${name}.svg: "open" must follow a subject`);
  }
  if (
    openIndex !== -1 &&
    ((disruptionIndex !== -1 && openIndex > disruptionIndex) ||
      (badgeIndex !== -1 && openIndex > badgeIndex))
  ) {
    throw new Error(`${name}.svg: "open" must precede "slash", "broken", and "badge"`);
  }
  if (badgeIndex !== -1) {
    const afterBadge = tokens.slice(badgeIndex + 1, fillIndex === -1 ? tokens.length : fillIndex);
    const badgeModifier = afterBadge.join('-');
    if (afterBadge.length > 0 && !BADGE_MODIFIER_TOKENS.has(badgeModifier)) {
      throw new Error(
        `${name}.svg: "badge" may only be followed by an approved badge modifier (${[...BADGE_MODIFIER_TOKENS].join(', ')}) and optional trailing "fill"`,
      );
    }
  }

  // Extract core tokens before tail slots (<open>, <slash|broken>, <badge>, <fill>).
  const tailIndices = [openIndex, disruptionIndex, badgeIndex, fillIndex].filter(idx => idx !== -1);
  const tailStart = tailIndices.length > 0 ? Math.min(...tailIndices) : tokens.length;
  for (let i = tailStart; i < tokens.length; i += 1) {
    if (CONNECTOR_TOKENS.has(tokens[i]) && (badgeIndex === -1 || i < badgeIndex)) {
      throw new Error(`${name}.svg: connector "${tokens[i]}" must precede tail state modifiers`);
    }
  }
  const coreTokens = tokens.slice(0, tailStart);

  // Split core tokens into spatial clauses by "on" / "and" and validate each clause.
  const clauses: string[][] = [[]];
  for (const token of coreTokens) {
    if (CONNECTOR_TOKENS.has(token)) {
      clauses.push([]);
    } else {
      clauses[clauses.length - 1].push(token);
    }
  }

  for (const clause of clauses) {
    // 5a. Disallow bare "page" without content (abstract content carrier rule).
    if (clause.length === 1 && clause[0] === 'page') {
      throw new Error(
        `${name}.svg: bare "page" without content is disallowed; "page" is an abstract content carrier (use e.g. "text-page", "lock-page")`,
      );
    }

    // 5b. Enforce content-before-container order (<content>-<container>) within each clause.
    let lastContentIndex = -1;
    let firstContainerIndex = -1;
    for (let i = 0; i < clause.length; i += 1) {
      if (CONTENT_TOKENS.has(clause[i])) {
        lastContentIndex = i;
      }
      if (isContainerTokenAt(clause, i) && firstContainerIndex === -1) {
        firstContainerIndex = i;
      }
    }
    if (lastContentIndex !== -1 && firstContainerIndex !== -1 && lastContentIndex > firstContainerIndex) {
      throw new Error(
        `${name}.svg: content "${clause[lastContentIndex]}" must precede container "${clause[firstContainerIndex]}" (<content>-<container>)`,
      );
    }
  }

  // 6. Enforce numeric count, heading-level, and grid-dimension placement.
  const HEADING_ONLY_DIGITS = new Set(['1', '4', '5', '6']);
  const COUNT_DIGITS = new Set(['2', '3']);
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (HEADING_ONLY_DIGITS.has(token)) {
      if (i === 0 || tokens[i - 1] !== 'heading') {
        throw new Error(`${name}.svg: level digit "${token}" must immediately follow "heading"`);
      }
    } else if (COUNT_DIGITS.has(token)) {
      if (i === 0) {
        throw new Error(`${name}.svg: count digit "${token}" cannot be the first segment`);
      }
      if (i >= tailStart) {
        throw new Error(`${name}.svg: count digit "${token}" must precede tail state modifiers`);
      }
    } else if (/^[1-3]x[1-3]$/.test(token)) {
      if (i === 0 || tokens[i - 1] !== 'grid') {
        throw new Error(`${name}.svg: grid dimension "${token}" must immediately follow "grid"`);
      }
    }
  }

  // 7. Enforce "-fill" eligibility (reject open single-stroke skeletons unless wrapped in a closed container).
  if (fillIndex !== -1) {
    const hasFillableContainer = coreTokens.some(
      (token, index) => isContainerTokenAt(coreTokens, index) && FILLABLE_CONTAINER_TOKENS.has(token),
    );
    const isClosedArrowShape = coreTokens[0] === 'arrow' && coreTokens[1] === 'shape';
    const rootToken = coreTokens[0];
    if (!hasFillableContainer && !isClosedArrowShape && rootToken && NON_FILLABLE_SKELETAL_ROOTS.has(rootToken)) {
      throw new Error(
        `${name}.svg: open skeletal root "${rootToken}" cannot take "-fill" unless wrapped in a closed container`,
      );
    }
  }

  // 8. Enforce compound subject integrity.
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i] === 'thumbs') {
      if (tokens[i - 1] !== 'hand' || (tokens[i + 1] !== 'up' && tokens[i + 1] !== 'down')) {
        throw new Error(`${name}.svg: "thumbs" must be written as "hand-thumbs-up" or "hand-thumbs-down"`);
      }
    }
    if (tokens[i] === 'head') {
      if (tokens[i - 1] !== 'triangle' || tokens[i - 2] !== 'arrow') {
        throw new Error(`${name}.svg: "head" must be written as "arrow-triangle-head-<direction>"`);
      }
    }
    if (tokens[i] === 'shape') {
      if (tokens[i - 1] !== 'arrow') {
        throw new Error(`${name}.svg: "shape" must immediately follow "arrow" (e.g. "arrow-shape-right")`);
      }
    }
    if (tokens[i] === 'rotate') {
      if (tokens[i + 1] !== '90') {
        throw new Error(`${name}.svg: "rotate" must be followed by an angle (e.g. "rotate-90")`);
      }
    }
    if (tokens[i] === '90') {
      if (tokens[i - 1] !== 'rotate') {
        throw new Error(`${name}.svg: angle "90" must immediately follow "rotate"`);
      }
    }
  }

  // 9. Enforce arrow and chevron direction/pairing grammar.
  validateArrowGrammar(name, tokens);
  validateChevronGrammar(name, tokens);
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

    const nodes = parseIconSVG(readFileSync(join(iconsDirectory, svgFile), 'utf8'), svgFile);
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
      `${GENERATED_HEADER}import { defineIcon } from '../create.js';\nimport { iconNode } from '../nodes/${name}.js';\nimport type { IconConstructor } from '../types.js';\n\nexport { iconNode };\n\nconst ${exportName}: IconConstructor = /* @__PURE__ */ defineIcon(${JSON.stringify(name)}, iconNode);\n\nexport default ${exportName};\n`,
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
