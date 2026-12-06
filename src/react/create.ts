import {
  createElement,
  forwardRef,
  type ForwardRefExoticComponent,
  type Ref,
  type RefAttributes,
  type SVGProps,
} from 'react';
import {
  DEFAULT_COLOR,
  DEFAULT_ICON_SIZE,
  DEFAULT_STROKE_WIDTH,
  DEFAULT_SVG_ATTRS,
  resolveStrokeWidth,
  scalePrimitiveStrokeWidth,
} from '../defaults.js';
import type { IconNode } from '../types.js';
import { useIconContext, type IconContextValue } from './context.js';

export interface ReactIconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
}

export type ReactIconComponent = ForwardRefExoticComponent<
  ReactIconProps & RefAttributes<SVGSVGElement>
>;

export function renderIconSvg(
  nodes: IconNode,
  props: ReactIconProps,
  ref: Ref<SVGSVGElement>,
  context: IconContextValue,
) {
  const {
    size,
    color,
    strokeWidth,
    absoluteStrokeWidth,
    className,
    children,
    ...rest
  } = props;

  const resolvedSize = size ?? context.size ?? DEFAULT_ICON_SIZE;
  const resolvedColor = color ?? context.color ?? DEFAULT_COLOR;
  const resolvedStroke = resolveStrokeWidth(
    resolvedSize,
    strokeWidth ?? context.strokeWidth ?? DEFAULT_STROKE_WIDTH,
    absoluteStrokeWidth ?? context.absoluteStrokeWidth ?? false,
  );
  const mergedClassName = [context.className, className].filter(Boolean).join(' ') || undefined;

  const hasAccessibleLabel =
    Boolean(rest['aria-label']) ||
    Boolean(rest['aria-labelledby']) ||
    Boolean(children);

  const ariaHidden =
    rest['aria-hidden'] !== undefined
      ? rest['aria-hidden']
      : hasAccessibleLabel
        ? undefined
        : true;

  return createElement(
    'svg',
    {
      ref,
      ...DEFAULT_SVG_ATTRS,
      width: resolvedSize,
      height: resolvedSize,
      stroke: resolvedColor,
      strokeWidth: resolvedStroke,
      className: mergedClassName,
      'aria-hidden': ariaHidden,
      ...rest,
    },
    ...nodes.map(([tag, attrs], index) => {
      const resolvedAttrs =
        attrs.strokeWidth !== undefined
          ? { ...attrs, strokeWidth: scalePrimitiveStrokeWidth(attrs.strokeWidth, resolvedStroke) }
          : attrs;
      return createElement(tag, { ...resolvedAttrs, key: index });
    }),
    children,
  );
}

function toIconExportName(name: string): string {
  const pascal = name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return `${pascal}Icon`;
}

export function createReactIcon(name: string, nodes: IconNode): ReactIconComponent {
  const Component = forwardRef<SVGSVGElement, ReactIconProps>(function IconComponent(props, ref) {
    const context = useIconContext();
    return renderIconSvg(nodes, props, ref, context);
  });

  Component.displayName = toIconExportName(name);
  return Component;
}
