export const SVG_NS = 'http://www.w3.org/2000/svg';

export const DEFAULT_ICON_SIZE = 24;
export const DEFAULT_STROKE_WIDTH = 1.5;
export const DEFAULT_COLOR = 'currentColor';

export const DEFAULT_SVG_ATTRS = {
  xmlns: SVG_NS,
  width: DEFAULT_ICON_SIZE,
  height: DEFAULT_ICON_SIZE,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: DEFAULT_COLOR,
  strokeWidth: DEFAULT_STROKE_WIDTH,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function resolveStrokeWidth(
  size: number | string,
  strokeWidth: number | string,
  absoluteStrokeWidth: boolean,
): number | string {
  if (!absoluteStrokeWidth) return strokeWidth;
  const numericSize = Number(size);
  const numericStroke = Number(strokeWidth);
  if (!Number.isFinite(numericSize) || numericSize <= 0 || !Number.isFinite(numericStroke)) {
    return strokeWidth;
  }
  return (numericStroke * 24) / numericSize;
}
