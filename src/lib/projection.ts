export interface Size { w: number; h: number }
export interface Point { x: number; y: number }
export interface Circle extends Point { r: number }

export interface CoverMap { scale: number; offsetX: number; offsetY: number }

/**
 * Geometry of `object-fit: cover; object-position: fx% fy%` for an image of `img` size inside `box`.
 * Pure: shared by the iris, the shader aspect math and tests.
 */
export function coverMap(img: Size, box: Size, focal: [number, number] = [0.5, 0.5]): CoverMap {
  const scale = Math.max(box.w / img.w, box.h / img.h);
  return {
    scale,
    offsetX: (box.w - img.w * scale) * focal[0],
    offsetY: (box.h - img.h * scale) * focal[1],
  };
}

export function projectPoint(p: Point, map: CoverMap): Point {
  return { x: p.x * map.scale + map.offsetX, y: p.y * map.scale + map.offsetY };
}

/** Image-space circle -> box-space circle. */
export function projectCircle(c: Circle, img: Size, box: Size, focal: [number, number]): Circle {
  const m = coverMap(img, box, focal);
  const p = projectPoint(c, m);
  return { ...p, r: c.r * m.scale };
}

export const rectDiagonal = (box: Size) => Math.hypot(box.w, box.h);
