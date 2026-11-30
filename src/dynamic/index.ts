import {
  buildSvgElement,
  createSvg,
  populateSvgPrimitives,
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

export const DynamicIcon = Object.freeze({
  async toElement(name: IconName, options: IconOptions = {}): Promise<SVGSVGElement> {
    const nodes = await loadIconNode(name);
    return createSvg(nodes, options);
  },

  create(parent: ParentNode, name: IconName, options: IconOptions = {}): DynamicIconInstance {
    const doc = resolveDocument(parent, options.document);
    const cached = getCachedIconNode(name);
    const element = buildSvgElement(doc, cached ?? [], options);
    parent.appendChild(element);

    let disposed = false;
    let requestId = 0;

    const loadIntoElement = (targetName: IconName): Promise<void> => {
      if (disposed) return Promise.resolve();
      const currentId = ++requestId;
      const hit = getCachedIconNode(targetName);
      if (hit) {
        populateSvgPrimitives(doc, element, hit);
        return Promise.resolve();
      }
      return loadIconNode(targetName).then(nodes => {
        if (disposed || currentId !== requestId) return;
        populateSvgPrimitives(doc, element, nodes);
      });
    };

    const ready = cached ? Promise.resolve() : loadIntoElement(name);

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      requestId += 1;
      element.remove();
    };

    return {
      element,
      ready,
      setName: loadIntoElement,
      dispose,
      [Symbol.dispose]: dispose,
    };
  },
});
