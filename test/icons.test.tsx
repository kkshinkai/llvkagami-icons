import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Icon, createSVG, defineIcon, type IconNode } from '../src/index.js';
import { IconProvider, createReactIcon } from '../src/react/index.js';
import { iconNode as pin } from '../src/nodes/pin.js';
import { iconNode as pinFill } from '../src/nodes/pin-fill.js';
import { iconNode as pinSlash } from '../src/nodes/pin-slash.js';
import { iconNode as badgeKey } from '../src/nodes/person-badge-key.js';
import { iconNode as badgeCheck } from '../src/nodes/person-badge-checkmark.js';
import { iconNode as badgePlus } from '../src/nodes/person-badge-plus.js';
import { iconNode as badgeShield } from '../src/nodes/person-badge-shield.js';
import { iconNode as badgeEnvelope } from '../src/nodes/person-badge-envelope.js';
import { iconNode as badgePencil } from '../src/nodes/person-badge-pencil.js';
import { iconNode as fileBadgePencil } from '../src/nodes/file-badge-pencil.js';
import { iconNode as people } from '../src/nodes/person-2.js';
import { iconNode as peopleFill } from '../src/nodes/person-2-fill.js';
import { iconNode as panelCenter } from '../src/nodes/panel-center-window.js';
import { iconNode as panelRight } from '../src/nodes/panel-right-window.js';
import { iconNode as panelFull } from '../src/nodes/panel-full-window.js';

import { iconNode as circle } from '../src/nodes/circle.js';
import { iconNode as topRight } from '../src/nodes/circle-top-right-quarter-open.js';
import { iconNode as bottomRight } from '../src/nodes/circle-bottom-right-quarter-open.js';
import { iconNode as bottomLeft } from '../src/nodes/circle-bottom-left-quarter-open.js';
import { iconNode as topLeft } from '../src/nodes/circle-top-left-quarter-open.js';

it('leaves the named quadrant open on the same circle in all four orientations', () => {
  const { cx, cy, r } = circle[0][1];
  const top = `${cx} ${Number(cy) - Number(r)}`;
  const right = `${Number(cx) + Number(r)} ${cy}`;
  const bottom = `${cx} ${Number(cy) + Number(r)}`;
  const left = `${Number(cx) - Number(r)} ${cy}`;
  for (const [node, start, end] of [
    [topRight, right, top], [bottomRight, bottom, right],
    [bottomLeft, left, bottom], [topLeft, top, left],
  ] as const) {
    expect(node).toEqual([['path', { d: `M${start}A${r} ${r} 0 1 1 ${end}` }]]);
  }
});

it('changes only the interior fill when pinning and keeps the same needle when unpinning', () => {
  const [[tag, body], needle] = pin;
  expect(body.fill ?? 'none').toBe('none');
  expect(pinFill).toEqual([[tag, { ...body, fill: 'currentColor' }], needle]);
  expect(pinSlash[2]).toEqual(needle);
});

it('preserves both open strokes of the rear figure when filling the foreground', () => {
  const [, { cx, cy, r }] = people[0];
  expect(peopleFill[0]).toEqual(['circle', {
    cx, cy, r: String(Number(r) + 0.75), fill: 'currentColor', stroke: 'none',
  }]);
  expect(peopleFill.slice(2)).toEqual(people.slice(2));
});

it('keeps the pencil hollow on both outline badges', () => {
  for (const icon of [badgePencil, fileBadgePencil]) {
    const [tag, attrs] = icon[2];
    expect(tag).toBe('path');
    expect(attrs.fill ?? 'none').toBe('none');
    expect(attrs.stroke ?? 'currentColor').toBe('currentColor');
    expect(attrs.strokeWidth).toBe('1.25');
  }
});

it('keeps the portrait in place across all single-person badges', () => {
  for (const badge of [badgeCheck, badgePlus, badgeShield, badgeEnvelope, badgePencil]) {
    expect(badge[0]).toEqual(badgeKey[0]);
    expect(badge[1][1].d).toMatch(/^M5\.5 20\.25V17\.5A5 5 0 0 1 /);
  }
});

it('uses a common window frame and a solid inset for each presentation', () => {
  for (const panel of [panelRight, panelCenter, panelFull]) {
    expect(panel[0]).toEqual(panelFull[0]);
    expect(panel[1]).toMatchObject(['rect', { fill: 'currentColor', stroke: 'none' }]);
  }
});

const dotNodes: IconNode = [['circle', { cx: '12', cy: '12', r: '6' }]];
const barNodes: IconNode = [
  ['line', { x1: '4', y1: '12', x2: '20', y2: '12' }],
  ['circle', { cx: '12', cy: '12', r: '2' }],
];

vi.mock('../src/dynamic/imports.js', () => ({
  dynamicIconImports: {
    dot: () => Promise.resolve({ iconNode: [['circle', { cx: '12', cy: '12', r: '6' }]] }),
    bar: () =>
      Promise.resolve({
        iconNode: [
          ['line', { x1: '4', y1: '12', x2: '20', y2: '12' }],
          ['circle', { cx: '12', cy: '12', r: '2' }],
        ],
      }),
  },
  iconNames: ['dot', 'bar'] as const,
}));

const { DynamicIcon } = await import('../src/dynamic/index.js');
const { clearIconNodeCache, getCachedIconNode } = await import('../src/dynamic/loader.js');
const { DynamicIcon: ReactDynamicIcon } = await import('../src/react/dynamic/index.js');

const DotIcon = defineIcon('dot', dotNodes);
const BarIcon = defineIcon('bar', barNodes);
const ReactDotIcon = createReactIcon('dot', dotNodes);
const ReactBarIcon = createReactIcon('bar', barNodes);

beforeEach(() => {
  clearIconNodeCache();
});

describe('DOM icons', () => {
  it('creates a detached SVG with toElement(options) and exposes static id', () => {
    expect(DotIcon.id).toBe('dot');
    const svg = DotIcon.toElement({
      size: 16,
      strokeWidth: 2,
      absoluteStrokeWidth: true,
      ariaLabel: 'Indicator',
    });

    expect(svg.parentNode).toBeNull();
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('width')).toBe('16');
    expect(svg.getAttribute('stroke-width')).toBe('3');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Indicator');
    expect(svg.hasAttribute('aria-hidden')).toBe(false);
  });

  it('mounts with new XxxIcon(parent, options) and cleans up idempotently via dispose()', () => {
    const host = document.createElement('div');
    const instance = new BarIcon(host, {
      size: 18,
      strokeWidth: 1.5,
      className: 'bar-glyph',
    });

    expect(instance).toBeInstanceOf(Icon);
    expect(instance).toBeInstanceOf(BarIcon);
    expect(host.firstElementChild).toBe(instance.element);
    expect(instance.element.getAttribute('width')).toBe('18');
    expect(instance.element.getAttribute('stroke-width')).toBe('1.5');
    expect(instance.element.getAttribute('class')).toBe('bar-glyph');
    expect(instance.element.getAttribute('aria-hidden')).toBe('true');
    expect(instance.element.children.length).toBe(2);

    instance.dispose();
    expect(host.contains(instance.element)).toBe(false);
    expect(() => instance.dispose()).not.toThrow();
  });

  it('supports Symbol.dispose and raw createSVG helper', () => {
    const host = document.createElement('div');
    const instance = new DotIcon(host);
    expect(host.contains(instance.element)).toBe(true);
    instance[Symbol.dispose]();
    expect(host.contains(instance.element)).toBe(false);

    const raw = createSVG(dotNodes, { size: 20 });
    expect(raw.getAttribute('width')).toBe('20');

    const cutoutNodes: IconNode = [
      ['path', { d: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3Z', fill: 'currentColor', stroke: 'none', fillRule: 'evenodd' }],
    ];
    const cutoutSVG = createSVG(cutoutNodes, { size: 24 });
    expect(cutoutSVG.firstElementChild?.getAttribute('fill-rule')).toBe('evenodd');
    const ReactCutout = createReactIcon('cutout', cutoutNodes);
    expect(renderToStaticMarkup(<ReactCutout />)).toContain('fill-rule="evenodd"');

    const variedNodes: IconNode = [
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
    ];
    const variedDefault = createSVG(variedNodes);
    expect(variedDefault.firstElementChild?.getAttribute('stroke-width')).toBe('2.1');
    expect(variedDefault.firstElementChild?.getAttribute('stroke-linecap')).toBe('butt');
    expect(variedDefault.firstElementChild?.getAttribute('stroke-linejoin')).toBe('miter');
    expect(variedDefault.firstElementChild?.getAttribute('stroke-miterlimit')).toBe('4');

    const variedScaled = createSVG(variedNodes, { strokeWidth: 3 });
    expect(variedScaled.firstElementChild?.getAttribute('stroke-width')).toBe('4.2');

    const ReactVaried = createReactIcon('varied', variedNodes);
    const reactHtml = renderToStaticMarkup(<ReactVaried strokeWidth={3} />);
    expect(reactHtml).toContain('stroke-width="4.2"');
    expect(reactHtml).toContain('stroke-linecap="butt"');
    expect(reactHtml).toContain('stroke-linejoin="miter"');
  });
});

describe('DynamicIcon', () => {
  it('loads detached SVG via DynamicIcon.toElement and caches subsequent loads', async () => {
    const name = 'bar' as never;
    expect(getCachedIconNode(name)).toBeUndefined();
    const svg = await DynamicIcon.toElement(name, { size: 20 });
    expect(svg.getAttribute('width')).toBe('20');
    expect(svg.children.length).toBe(2);
    expect(getCachedIconNode(name)).toBeDefined();
  });

  it('preserves DOM sibling order with synchronous placeholder, supports setName, and respects dispose', async () => {
    const host = document.createElement('div');
    const instance = new DynamicIcon(host, 'bar' as never, { size: 16 });
    const label = document.createElement('span');
    label.textContent = 'Label';
    host.appendChild(label);

    expect(instance).toBeInstanceOf(DynamicIcon);
    expect(host.children[0]).toBe(instance.element);
    expect(host.children[1]).toBe(label);

    await instance.ready;
    expect(instance.element.children.length).toBe(2);
    expect(host.children[0]).toBe(instance.element);

    await instance.setName('dot' as never);
    expect(instance.element.children.length).toBe(1);
    expect(host.children[0]).toBe(instance.element);

    instance.dispose();
    expect(host.contains(instance.element)).toBe(false);
  });

  it('aborts pending population if disposed before async load completes', async () => {
    const host = document.createElement('div');
    const instance = new DynamicIcon(host, 'dot' as never);
    instance.dispose();
    await instance.ready;
    expect(host.contains(instance.element)).toBe(false);
    expect(instance.element.children.length).toBe(0);
  });

  it('rejects unknown icon names cleanly', async () => {
    await expect(DynamicIcon.toElement('nonexistent' as never)).rejects.toThrow(
      /Unknown icon name/,
    );
  });
});

describe('React icons', () => {
  it('renders independent SVG markup without external icon runtime dependencies', () => {
    const html = renderToStaticMarkup(
      <ReactBarIcon size={18} strokeWidth={1.5} className="nav-icon" />,
    );
    expect(html).toContain('width="18"');
    expect(html).toContain('height="18"');
    expect(html).toContain('stroke-width="1.5"');
    expect(html).toContain('class="nav-icon"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('<circle');
    expect(ReactBarIcon.displayName).toBe('BarIcon');
  });

  it('inherits defaults from IconProvider and allows per-icon overrides', () => {
    const html = renderToStaticMarkup(
      <IconProvider size={20} strokeWidth={1.65} color="#246bd1">
        <ReactDotIcon />
        <ReactBarIcon size={16} aria-label="Status icon" />
      </IconProvider>,
    );

    expect(html).toContain('width="20"');
    expect(html).toContain('stroke-width="1.65"');
    expect(html).toContain('stroke="#246bd1"');
    expect(html).toContain('width="16"');
    expect(html).toContain('aria-label="Status icon"');
  });

  it('accepts a ref without type errors', () => {
    const ref = createRef<SVGSVGElement>();
    const element = <ReactDotIcon ref={ref} />;
    expect(element.type).toBe(ReactDotIcon);
  });

  it('renders React DynamicIcon with fallback on cold load and synchronously on cache hit', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <ReactDynamicIcon
          name={'bar' as never}
          size={18}
          fallback={<span data-fallback="true" />}
        />,
      );
    });

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('width')).toBe('18');
    expect(svg?.children.length).toBe(2);

    const ssrCached = renderToStaticMarkup(<ReactDynamicIcon name={'bar' as never} size={20} />);
    expect(ssrCached).toContain('width="20"');
    expect(ssrCached).toContain('<circle');

    await act(async () => {
      root.unmount();
    });
  });
});
