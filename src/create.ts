import {
  DEFAULT_COLOR,
  DEFAULT_ICON_SIZE,
  DEFAULT_STROKE_WIDTH,
  SVG_NS,
  resolveStrokeWidth,
} from './defaults.js';
import type { Icon, IconInstance, IconNode, IconOptions } from './types.js';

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

export function populateSvgPrimitives(doc: Document, svg: SVGSVGElement, nodes: IconNode): void {
  svg.replaceChildren();
  for (const [tag, attrs] of nodes) {
    const child = doc.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      child.setAttribute(key === 'fillRule' ? 'fill-rule' : key, value);
    }
    svg.appendChild(child);
  }
}

export function buildSvgElement(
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

  populateSvgPrimitives(doc, svg, nodes);
  return svg;
}

/** Create a standalone `<svg>` element from raw `IconNode` primitives. */
export function createSvg(nodes: IconNode, options: IconOptions = {}): SVGSVGElement {
  const doc = resolveDocument(null, options.document);
  return buildSvgElement(doc, nodes, options);
}

/** Define an immutable icon object supporting `toElement(options)` and `create(parent, options)`. */
export function defineIcon(name: string, nodes: IconNode): Icon {
  return Object.freeze({
    name,
    nodes,
    toElement(options: IconOptions = {}): SVGSVGElement {
      const doc = resolveDocument(null, options.document);
      return buildSvgElement(doc, nodes, options);
    },
    create(parent: ParentNode, options: IconOptions = {}): IconInstance {
      const doc = resolveDocument(parent, options.document);
      const element = buildSvgElement(doc, nodes, options);
      parent.appendChild(element);

      let disposed = false;
      const dispose = () => {
        if (disposed) return;
        disposed = true;
        element.remove();
      };

      return {
        element,
        dispose,
        [Symbol.dispose]: dispose,
      };
    },
  });
}
