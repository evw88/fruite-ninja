export interface Point {
  x: number;
  y: number;
}

export interface LineSegment {
  p1: Point;
  p2: Point;
}

/**
 * Computes shortest distance squared from point P to line segment AB
 */
export function distToSegmentSquared(p: Point, v: Point, w: Point): number {
  const l2 = (v.x - w.x) * (v.x - w.x) + (v.y - w.y) * (v.y - w.y);
  if (l2 === 0) return (p.x - v.x) * (p.x - v.x) + (p.y - v.y) * (p.y - v.y);
  
  // Consider the line extending the segment, parameterized as v + t (w - v).
  // We find projection of point p onto the line. 
  // It falls where t = [(p-v) . (w-v)] / |w-v|^2
  // We clamp t from [0,1] to handle points outside the segment vw.
  const t = Math.max(0, Math.min(1, ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2));
  const projX = v.x + t * (w.x - v.x);
  const projY = v.y + t * (w.y - v.y);
  return (p.x - projX) * (p.x - projX) + (p.y - projY) * (p.y - projY);
}

/**
 * Checks if line segment AB intersects circle with center C and radius R
 */
export function segmentIntersectsCircle(a: Point, b: Point, center: Point, radius: number): boolean {
  return distToSegmentSquared(center, a, b) <= radius * radius;
}

/**
 * Calculates axis-aligned bounding box from center, dimensions, and rotation
 */
export function getRotatedAABB(
  cx: number,
  cy: number,
  width: number,
  height: number,
  rotationRad: number
): { x: number; y: number; width: number; height: number; minX: number; minY: number; maxX: number; maxY: number } {
  const hw = width / 2;
  const hh = height / 2;
  const cos = Math.abs(Math.cos(rotationRad));
  const sin = Math.abs(Math.sin(rotationRad));

  const bbWidth = width * cos + height * sin;
  const bbHeight = width * sin + height * cos;

  const minX = cx - bbWidth / 2;
  const minY = cy - bbHeight / 2;
  const maxX = cx + bbWidth / 2;
  const maxY = cy + bbHeight / 2;

  return {
    x: minX,
    y: minY,
    width: bbWidth,
    height: bbHeight,
    minX,
    minY,
    maxX,
    maxY
  };
}

/**
 * Converts canvas coordinates to normalized YOLO [0, 1] format
 */
export function toYoloFormat(
  cx: number,
  cy: number,
  width: number,
  height: number,
  canvasWidth: number = 1280,
  canvasHeight: number = 720
): { x_center: number; y_center: number; width: number; height: number } {
  return {
    x_center: Math.max(0, Math.min(1, cx / canvasWidth)),
    y_center: Math.max(0, Math.min(1, cy / canvasHeight)),
    width: Math.max(0, Math.min(1, width / canvasWidth)),
    height: Math.max(0, Math.min(1, height / canvasHeight))
  };
}
