import {
  DEFAULT_COLOR,
  DEFAULT_ICON_SIZE,
  DEFAULT_STROKE_WIDTH,
  SVG_NS,
  resolveStrokeWidth,
  scalePrimitiveStrokeWidth,
} from './defaults.js';
import type { IconConstructor, IconInstance, IconNode, IconOptions } from './types.js';

export function resolveDocument(parent?: ParentNode | null, explicit?: Document): Document {
  if (explicit) return explicit;
  if (parent) {
    if ('nodeType' in parent && parent.nodeType === 9) {
      return parent as Document;
    }
    if ('ownerDocument' in parent && parent.ownerDocument) {
      return parent.ownerDocument;
    }
  }
  if (typeof globalThis.document !== 'undefined') {
    return globalThis.document;
  }
  throw new Error('Cannot create an SVG icon without a parent node or Document.');
}

const DOM_ATTR_NAMES: Readonly<Record<string, string>> = {
  fillRule: 'fill-rule',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeMiterlimit: 'stroke-miterlimit',
};

export function populateSVGPrimitives(doc: Document, svg: SVGSVGElement, nodes: IconNode): void {
  svg.replaceChildren();
  const rootStroke = svg.getAttribute('stroke-width');
  for (const [tag, attrs] of nodes) {
    const child = doc.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      const domKey = DOM_ATTR_NAMES[key] ?? key;
      const resolvedValue =
        key === 'strokeWidth' ? scalePrimitiveStrokeWidth(value, rootStroke) : value;
      child.setAttribute(domKey, resolvedValue);
    }
    svg.appendChild(child);
  }
}

export function buildSVGElement(
  doc: Document,
  nodes: IconNode,
  options: IconOptions = {},
): SVGSVGElement {
  const size = options.size ?? DEFAULT_ICON_SIZE;
  const color = options.color ?? DEFAULT_COLOR;
  const strokeWidth = resolveStrokeWidth(
    size,
    options.strokeWidth ?? DEFAULT_STROKE_WIDTH,
    options.absoluteStrokeWidth ?? false,
  );

  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', color);
  svg.setAttribute('stroke-width', String(strokeWidth));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  if (options.className) {
    svg.setAttribute('class', options.className);
  }

  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value === undefined || value === false) continue;
      svg.setAttribute(key, value === true ? '' : String(value));
    }
  }

  if (options.ariaLabel) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', options.ariaLabel);
    svg.removeAttribute('aria-hidden');
  } else if (
    !svg.hasAttribute('aria-label') &&
    !svg.hasAttribute('aria-labelledby') &&
    !svg.hasAttribute('aria-hidden')
  ) {
    svg.setAttribute('aria-hidden', 'true');
  }

  populateSVGPrimitives(doc, svg, nodes);
  return svg;
}

/** Create a standalone `<svg>` element from raw `IconNode` primitives. */
export function createSVG(nodes: IconNode, options: IconOptions = {}): SVGSVGElement {
  const doc = resolveDocument(null, options.document);
  return buildSVGElement(doc, nodes, options);
}

/** Base class for mounted DOM icon instances. */
export class Icon implements IconInstance {
  readonly element: SVGSVGElement;
  #disposed = false;

  constructor(parent: ParentNode, nodes: IconNode, options: IconOptions = {}) {
    const doc = resolveDocument(parent, options.document);
    this.element = buildSVGElement(doc, nodes, options);
    parent.appendChild(this.element);
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.element.remove();
  }

  [Symbol.dispose](): void {
    this.dispose();
  }
}

/** Define an icon class supporting `new XxxIcon(parent, options)` and `XxxIcon.toElement(options)`. */
export function defineIcon(id: string, nodes: IconNode): IconConstructor {
  return class extends Icon {
    static readonly id = id;
    static readonly nodes = nodes;

    static toElement(options: IconOptions = {}): SVGSVGElement {
      const doc = resolveDocument(null, options.document);
      return buildSVGElement(doc, nodes, options);
    }

    constructor(parent: ParentNode, options: IconOptions = {}) {
      super(parent, nodes, options);
    }
  };
}
