export type IconPrimitiveTag =
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'path'
  | 'polygon'
  | 'polyline'
  | 'rect';

export type IconPrimitiveAttrs = Readonly<Record<string, string>>;

export type IconPrimitive = readonly [tag: IconPrimitiveTag, attrs: IconPrimitiveAttrs];

export type IconNode = readonly IconPrimitive[];

export type IconStatus = 'stable' | 'experimental';

export interface IconOptions {
  /** Width and height in CSS pixels or any valid SVG length. Defaults to 24. */
  size?: number | string;
  /** Stroke color. Defaults to 'currentColor'. */
  color?: string;
  /** Stroke width in viewBox units, or in CSS px when `absoluteStrokeWidth` is true. Defaults to 2. */
  strokeWidth?: number | string;
  /** Keep visual stroke width constant regardless of rendered size. */
  absoluteStrokeWidth?: boolean;
  /** Optional class name(s) applied to the root `<svg>` element. */
  className?: string;
  /** Accessible label. When omitted, `aria-hidden="true"` is applied unless provided in `attrs`. */
  ariaLabel?: string;
  /** Explicit Document used to create SVG nodes. Defaults to `parent.ownerDocument` or `document`. */
  document?: Document;
  /** Extra SVG attributes applied to the root `<svg>` element. */
  attrs?: Readonly<Record<string, string | number | boolean | undefined>>;
}

export interface IconInstance {
  readonly element: SVGSVGElement;
  /** Remove the mounted `<svg>` element from the DOM. Safe to call multiple times. */
  dispose(): void;
  [Symbol.dispose](): void;
}

export interface Icon {
  readonly name: string;
  readonly nodes: IconNode;
  /** Create a detached `<svg>` element for this icon. */
  toElement(options?: IconOptions): SVGSVGElement;
  /** Create an `<svg>` element, mount it into `parent`, and return a disposable handle. */
  create(parent: ParentNode, options?: IconOptions): IconInstance;
}
