import {
  buildSVGElement,
  createSVG,
  populateSVGPrimitives,
  resolveDocument,
} from '../create.js';
import type { IconInstance, IconOptions } from '../types.js';
import { dynamicIconImports, iconNames, type IconName } from './imports.js';
import { getCachedIconNode, isIconName, loadIconNode } from './loader.js';

export { dynamicIconImports, getCachedIconNode, iconNames, isIconName, loadIconNode };
export type { IconName };

export interface DynamicIconInstance extends IconInstance {
  /** Resolves once the initial icon load settles (or rejects on an unknown name). */
  readonly ready: Promise<void>;
  /** Switch the icon in place while keeping the same mounted `<svg>` element. */
  setName(name: IconName): Promise<void>;
}

export class DynamicIcon implements DynamicIconInstance {
  readonly element: SVGSVGElement;
  readonly ready: Promise<void>;
  readonly #doc: Document;
  #disposed = false;
  #requestId = 0;

  static async toElement(name: IconName, options: IconOptions = {}): Promise<SVGSVGElement> {
    const nodes = await loadIconNode(name);
    return createSVG(nodes, options);
  }

  constructor(parent: ParentNode, name: IconName, options: IconOptions = {}) {
    this.#doc = resolveDocument(parent, options.document);
    const cached = getCachedIconNode(name);
    this.element = buildSVGElement(this.#doc, cached ?? [], options);
    parent.appendChild(this.element);
    this.ready = cached ? Promise.resolve() : this.setName(name);
  }

  setName(name: IconName): Promise<void> {
    if (this.#disposed) return Promise.resolve();
    const currentId = ++this.#requestId;
    const hit = getCachedIconNode(name);
    if (hit) {
      populateSVGPrimitives(this.#doc, this.element, hit);
      return Promise.resolve();
    }
    return loadIconNode(name).then(nodes => {
      if (this.#disposed || currentId !== this.#requestId) return;
      populateSVGPrimitives(this.#doc, this.element, nodes);
    });
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#requestId += 1;
    this.element.remove();
  }

  [Symbol.dispose](): void {
    this.dispose();
  }
}
