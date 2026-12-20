import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildIcons,
  parseIconMetadata,
  parseIconSVG,
  readIconSources,
  validateIconName,
} from '../scripts/build-icons.js';

const validSvg = `<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
</svg>
`;

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('build-icons', () => {
  it('keeps objects hollow across the outline catalog, including nested subjects', () => {
    const sources = readIconSources(join(import.meta.dirname, '../icons'));
    const triangles = new Set(['list-triangle', 'increase-indent', 'decrease-indent', 'shuffle']);
    const insets = new Set(['stop-circle', 'panel-center-window', 'panel-right-window', 'panel-full-window']);
    // Solid pause bars and battery charge levels are active insets, like the stop square.
    const multiInsets = new Map([['pause-circle', [1, 2]], ['battery-100', [2]]]);
    // Hubs that anchor a needle are allowed to read slightly larger than a dot.
    const hubs = new Set(['gauge']);
    const pointers = new Set([
      'arrow-triangle-down-circle',
      'arrow-triangle-left-circle',
      'arrow-triangle-right-circle',
      'arrow-triangle-up-circle',
      'play-rectangle',
    ]);
    const unexpected: string[] = [];
    for (const { name, nodes } of sources) {
      if (name.endsWith('-fill')) continue;
      for (const [index, [tag, attrs]] of nodes.entries()) {
        if (attrs.fill !== 'currentColor') continue;
        if (tag === 'circle' && Number(attrs.r) <= (name.startsWith('dot-') ? 2.5 : 1.3)) continue;
        if (tag === 'rect' && index === 1 && insets.has(name)) continue;
        if (tag === 'rect' && multiInsets.get(name)?.includes(index)) continue;
        if (tag === 'circle' && hubs.has(name) && Number(attrs.r) <= 1.5) continue;
        if (tag === 'path') {
          if (index === 1 && pointers.has(name)) continue;
          const commands = attrs.d?.replace(/[^a-z]/gi, '');
          if (commands === 'MLLZ' && (triangles.has(name) || name.startsWith('arrow-triangle-head-'))) continue;
        }
        unexpected.push(`${name}[${index}]`);
      }
    }
    expect(unexpected).toEqual([]);
  });

  it('parses valid flat SVG primitives', () => {
    const nodes = parseIconSVG(validSvg, 'circle.svg');
    expect(nodes).toEqual([['circle', { cx: '12', cy: '12', r: '10' }]]);

    const cutoutSvg = validSvg.replace(
      '<circle cx="12" cy="12" r="10" />',
      '<path d="M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM9 12L11 14L15 10" fill="currentColor" stroke="none" fill-rule="evenodd" />',
    );
    expect(parseIconSVG(cutoutSvg, 'cutout.svg')).toEqual([
      [
        'path',
        {
          d: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM9 12L11 14L15 10',
          fill: 'currentColor',
          stroke: 'none',
          fillRule: 'evenodd',
        },
      ],
    ]);

    const variedStrokeSvg = validSvg.replace(
      '<circle cx="12" cy="12" r="10" />',
      '<line x1="6" y1="6" x2="18" y2="6" stroke-width="2.1" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="4" />',
    );
    expect(parseIconSVG(variedStrokeSvg, 'varied.svg')).toEqual([
      [
        'line',
        {
          x1: '6',
          y1: '6',
          x2: '18',
          y2: '6',
          strokeWidth: '2.1',
          strokeLinecap: 'butt',
          strokeLinejoin: 'miter',
          strokeMiterlimit: '4',
        },
      ],
    ]);

    const badCapSvg = validSvg.replace(
      '<circle cx="12" cy="12" r="10" />',
      '<line x1="6" y1="6" x2="18" y2="6" stroke-linecap="flat" />',
    );
    expect(() => parseIconSVG(badCapSvg, 'bad-cap.svg')).toThrow(/stroke-linecap/);
  });

  it('rejects nested groups and inline styles', () => {
    const withGroup = validSvg.replace('<circle cx="12" cy="12" r="10" />', '<g><circle cx="12" cy="12" r="10" /></g>');
    expect(() => parseIconSVG(withGroup, 'bad.svg')).toThrow(/flat SVG primitives/);

    const withStyle = validSvg.replace('<circle cx="12" cy="12" r="10" />', '<circle cx="12" cy="12" r="10" style="fill:red" />');
    expect(() => parseIconSVG(withStyle, 'bad.svg')).toThrow(/inline style/);
  });

  it('validates metadata status, categories, and optional review notes', () => {
    expect(
      parseIconMetadata(
        JSON.stringify({
          status: 'experimental',
          categories: ['actions'],
          tags: ['test'],
          notes: {
            approved: ['taut inward curve'],
            rejected: ['extra tail tick'],
            keywords: ['outer sharp point'],
          },
        }),
        'a.json',
      ),
    ).toEqual({
      status: 'experimental',
      categories: ['actions'],
      tags: ['test'],
      description: undefined,
      notes: {
        approved: ['taut inward curve'],
        rejected: ['extra tail tick'],
        keywords: ['outer sharp point'],
      },
    });

    expect(() =>
      parseIconMetadata(JSON.stringify({ status: 'draft', categories: ['actions'], tags: [] }), 'a.json'),
    ).toThrow(/status/);

    expect(() =>
      parseIconMetadata(
        JSON.stringify({ status: 'stable', categories: ['actions'], tags: [], notes: { rejected: [123] } }),
        'a.json',
      ),
    ).toThrow(/notes\.rejected/);
  });

  it('exports both stable and experimental icons and detects stale generated files', () => {
    const root = mkdtempSync(join(tmpdir(), 'llvkagami-icons-test-'));
    tempDirs.push(root);
    mkdirSync(join(root, 'icons'), { recursive: true });
    mkdirSync(join(root, 'src'), { recursive: true });

    writeFileSync(join(root, 'icons/bell.svg'), validSvg);
    writeFileSync(
      join(root, 'icons/bell.json'),
      JSON.stringify({ status: 'stable', categories: ['alerts'], tags: ['bell'] }),
    );
    writeFileSync(join(root, 'icons/bell-slash.svg'), validSvg);
    writeFileSync(
      join(root, 'icons/bell-slash.json'),
      JSON.stringify({ status: 'experimental', categories: ['alerts'], tags: ['mute'] }),
    );

    const first = buildIcons(root, false);
    expect(first).toEqual({ total: 2, stable: 1, experimental: 1 });
    expect(buildIcons(root, true)).toEqual({ total: 2, stable: 1, experimental: 1 });

    // Promoting an experimental icon to stable keeps code exports unchanged.
    writeFileSync(
      join(root, 'icons/bell-slash.json'),
      JSON.stringify({ status: 'stable', categories: ['alerts'], tags: ['mute'] }),
    );
    expect(buildIcons(root, true)).toEqual({ total: 2, stable: 2, experimental: 0 });

    // Adding a new icon fails --check until regenerated.
    writeFileSync(join(root, 'icons/bell-badge.svg'), validSvg);
    writeFileSync(
      join(root, 'icons/bell-badge.json'),
      JSON.stringify({ status: 'experimental', categories: ['alerts'], tags: ['unread'] }),
    );
    expect(() => buildIcons(root, true)).toThrow(/out of sync/);

    const second = buildIcons(root, false);
    expect(second).toEqual({ total: 3, stable: 2, experimental: 1 });
  });

  it('enforces closed lexicon and structural naming grammar', () => {
    // Valid canonical names
    expect(() => validateIconName('bell-slash')).not.toThrow();
    expect(() => validateIconName('bell-badge')).not.toThrow();
    expect(() => validateIconName('bell-badge-plus')).not.toThrow();
    expect(() => validateIconName('text-page-badge-magnifying-glass')).not.toThrow();
    expect(() => validateIconName('checkmark-circle-fill')).not.toThrow();
    expect(() => validateIconName('arrow-up-left')).not.toThrow();
    expect(() => validateIconName('arrow-up-and-down')).not.toThrow();
    expect(() => validateIconName('arrow-up-arrow-down')).not.toThrow();
    expect(() => validateIconName('arrow-right-arrow-left')).not.toThrow();
    expect(() => validateIconName('arrow-u-turn-up-right-down')).not.toThrow();
    expect(() => validateIconName('file')).not.toThrow();
    expect(() => validateIconName('text-file')).not.toThrow();
    expect(() => validateIconName('text-page')).not.toThrow();
    expect(() => validateIconName('text-pages')).not.toThrow();
    expect(() => validateIconName('text-receipt')).not.toThrow();
    expect(() => validateIconName('hand-thumbs-up')).not.toThrow();
    expect(() => validateIconName('file-badge-key')).not.toThrow();
    expect(() => validateIconName('person-badge-pencil')).not.toThrow();
    expect(() => validateIconName('person-badge-envelope')).not.toThrow();
    expect(() => validateIconName('person-badge-checkmark')).not.toThrow();
    expect(() => validateIconName('rectangle-vertical-staggered-3')).not.toThrow();
    expect(() => validateIconName('dot-grid-2x3')).not.toThrow();
    expect(() => validateIconName('bookmark-fill')).not.toThrow();
    expect(() => validateIconName('chevron-left-2')).not.toThrow();
    expect(() => validateIconName('chevron-up-chevron-down')).not.toThrow();
    expect(() => validateIconName('chevron-right-chevron-left')).not.toThrow();
    expect(() => validateIconName('chevron-left-to-line')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-clockwise')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-clockwise-rotate-90')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-clockwise-2')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-clockwise-2-rotate-90')).not.toThrow();
    expect(() => validateIconName('arrow-shape-up')).not.toThrow();
    expect(() => validateIconName('arrow-shape-up-fill')).not.toThrow();
    expect(() => validateIconName('arrow-shape-turn-up-left')).not.toThrow();
    expect(() => validateIconName('arrow-shape-turn-up-left-2')).not.toThrow();
    expect(() => validateIconName('arrow-shape-left-arrow-shape-right')).not.toThrow();
    expect(() => validateIconName('arrow-up-left-arrow-down-right')).not.toThrow();
    expect(() => validateIconName('repeat')).not.toThrow();
    expect(() => validateIconName('return')).not.toThrow();
    expect(() => validateIconName('return-right')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-rectangle-path')).not.toThrow();
    expect(() => validateIconName('arrow-square-path-2')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-path-3')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-merge')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-branch')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-swap')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-pull')).not.toThrow();
    expect(() => validateIconName('arrow-up-left-and-arrow-down-right')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-up-and-down-and-arrow-left-and-right')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-head-up-left-and-down-right-and-arrow-up-right-and-down-left')).not.toThrow();
    expect(() => validateIconName('arrow-up-right-square')).not.toThrow();
    expect(() => validateIconName('arrow-triangle-down-circle')).not.toThrow();
    expect(() => validateIconName('stop-circle')).not.toThrow();
    expect(() => validateIconName('arrowtriangle-right-circle')).toThrow(/arrow-triangle/);
    expect(() => validateIconName('arrow-triangle-down-right-circle')).toThrow(/one cardinal/);
    expect(() => validateIconName('shuffle')).not.toThrow();
    expect(() => validateIconName('link-broken')).not.toThrow();
    expect(() => validateIconName('file-on-clipboard')).not.toThrow();

    // Closed lexicon blocks unregistered tokens
    expect(() => validateIconName('foo-bar')).toThrow(/icon-lexicon/);
    expect(() => validateIconName('flask-erlenmeyer')).toThrow(/icon-lexicon/);

    // Content-before-container blocks reversed container-content names
    expect(() => validateIconName('file-text')).toThrow(/must precede container/);
    expect(() => validateIconName('page-text')).toThrow(/must precede container/);
    expect(() => validateIconName('receipt-text')).toThrow(/must precede container/);
    expect(() => validateIconName('circle-checkmark')).toThrow(/must precede container/);
    expect(() => validateIconName('shield-x-mark')).toThrow(/must precede container/);

    // Abstract content carrier rule blocks bare "page"
    expect(() => validateIconName('page')).toThrow(/bare "page"/);
    expect(() => validateIconName('page-on-clipboard')).toThrow(/bare "page"/);

    // Banned synonyms, non-canonical plurals, and abstract UI actions
    expect(() => validateIconName('bell-off')).toThrow(/slash/);
    expect(() => validateIconName('bell-ring')).toThrow(/waves-left-and-right/);
    expect(() => validateIconName('check')).toThrow(/checkmark/);
    expect(() => validateIconName('bank')).toThrow(/building-classical-columns/);
    expect(() => validateIconName('persons')).toThrow(/person-2/);
    expect(() => validateIconName('chevrons-left')).toThrow(/chevron-<direction>-2/);
    expect(() => validateIconName('envelopes')).toThrow(/envelope-stack/);
    expect(() => validateIconName('download')).toThrow(/abstract UI action/);
    expect(() => validateIconName('upload')).toThrow(/abstract UI action/);
    expect(() => validateIconName('delete')).toThrow(/abstract UI action/);

    // Connectors, tail slot order, badge rules, and fill eligibility
    expect(() => validateIconName('on-file')).toThrow(/connector "on"/);
    expect(() => validateIconName('file-on-on-file')).toThrow(/consecutive connectors/);
    expect(() => validateIconName('folder-fill-badge-plus')).toThrow(/final segment/);
    expect(() => validateIconName('bell-badge-slash')).toThrow(/must precede "badge"/);
    expect(() => validateIconName('link-badge-broken')).toThrow(/must precede "badge"/);
    expect(() => validateIconName('link-slash-broken')).toThrow(/cannot combine "slash" and "broken"/);
    expect(() => validateIconName('badge-plus')).toThrow(/follow a subject/);
    expect(() => validateIconName('bell-badge-dot')).toThrow(/dot/);
    expect(() => validateIconName('2-person')).toThrow(/cannot be the first segment/);
    expect(() => validateIconName('person-badge-2')).toThrow(/approved badge modifier/);
    expect(() => validateIconName('arrow-up-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('bold-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('magnifying-glass-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('checkmark-fill')).toThrow(/open skeletal root/);

    // Compound subject integrity
    expect(() => validateIconName('thumbs-up')).toThrow(/hand-thumbs-up/);

    // Arrow grammar
    expect(() => validateIconName('arrow-down-up')).toThrow(/ambiguous opposite arrow/);
    expect(() => validateIconName('arrow-down-arrow-up')).toThrow(/non-canonical parallel arrow/);
    expect(() => validateIconName('arrow-left-arrow-right')).toThrow(/non-canonical parallel arrow/);
    expect(() => validateIconName('arrow-down-and-up')).toThrow(/non-canonical double-headed arrow/);
    expect(() => validateIconName('arrow-left-up')).toThrow(/vertical before horizontal/);
    expect(() => validateIconName('arrow-turn-up-down')).toThrow(/perpendicular/);
    expect(() => validateIconName('arrow-u-turn-up-right-left')).toThrow(/entry and exit are opposite/);
    expect(() => validateIconName('arrow-left-up-and-arrow-right-down')).toThrow(/vertical before horizontal/);
    expect(() => validateIconName('arrow-triangle-head-left-up')).toThrow(/vertical before horizontal/);
    expect(() => validateIconName('arrow-triangle-head-merge-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('arrow-rectangle-path-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('arrow-trianglehead-merge')).toThrow(/triangle-head/);
    expect(() => validateIconName('arrowshape-right')).toThrow(/arrow-shape/);
    expect(() => validateIconName('arrow-shape-turn-up-down')).toThrow(/perpendicular/);
    expect(() => validateIconName('repeat-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('return-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('arrow-rectanglepath')).toThrow(/rectangle-path/);
    expect(() => validateIconName('shuffle-fill')).toThrow(/open skeletal root/);
    expect(() => validateIconName('chevron-up-chevron-left')).toThrow(/opposite cardinal/);
    expect(() => validateIconName('chevron-to-line')).toThrow(/chevron-<direction>-to-line/);
  });
});
