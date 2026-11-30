'use client';

import {
  createElement,
  forwardRef,
  useEffect,
  useState,
  type ComponentType,
  type ForwardRefExoticComponent,
  type ReactNode,
  type RefAttributes,
} from 'react';
import { dynamicIconImports, iconNames, type IconName } from '../../dynamic/imports.js';
import { getCachedIconNode, isIconName, loadIconNode } from '../../dynamic/loader.js';
import type { IconNode } from '../../types.js';
import { useIconContext } from '../context.js';
import { renderIconSvg, type ReactIconProps } from '../create.js';

export { dynamicIconImports, iconNames, isIconName };
export type { IconName };

export interface DynamicIconProps extends ReactIconProps {
  name: IconName;
  fallback?: ComponentType | ReactNode;
  onError?: (error: unknown) => void;
}

export type DynamicIconComponent = ForwardRefExoticComponent<
  DynamicIconProps & RefAttributes<SVGSVGElement>
>;

function renderFallback(fallback: ComponentType | ReactNode | undefined): ReactNode {
  if (fallback == null) return null;
  if (typeof fallback === 'function') {
    return createElement(fallback);
  }
  return fallback;
}

export const DynamicIcon: DynamicIconComponent = forwardRef<SVGSVGElement, DynamicIconProps>(
  function DynamicIconComponent({ name, fallback, onError, ...rest }, ref) {
    const context = useIconContext();
    const [loaded, setLoaded] = useState<{ name: IconName; nodes: IconNode } | null>(() => {
      const cached = getCachedIconNode(name);
      return cached ? { name, nodes: cached } : null;
    });

    const cachedNow = getCachedIconNode(name);
    const activeNodes = cachedNow ?? (loaded?.name === name ? loaded.nodes : undefined);

    useEffect(() => {
      if (getCachedIconNode(name)) return;
      let cancelled = false;
      loadIconNode(name)
        .then(nodes => {
          if (!cancelled) {
            setLoaded({ name, nodes });
          }
        })
        .catch(error => {
          if (!cancelled) {
            onError?.(error);
          }
        });
      return () => {
        cancelled = true;
      };
    }, [name, onError]);

    if (!activeNodes) {
      return renderFallback(fallback);
    }

    return renderIconSvg(activeNodes, rest, ref, context);
  },
);

DynamicIcon.displayName = 'DynamicIcon';
