export interface Point2D {
  x: number;
  y: number;
}

export function evalCubic(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, t: number): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

export function distToSeg(p: Point2D, v: Point2D, w: Point2D): number {
  const l2 = (w.x - v.x) ** 2 + (w.y - v.y) ** 2;
  if (l2 < 0.0001) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

export function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const sw = Math.max(0, w);
  const sh = Math.max(0, h);
  const sr = Math.max(0, Math.min(r, sw / 2, sh / 2));
  ctx.beginPath();
  ctx.moveTo(x + sr, y);
  ctx.arcTo(x + sw, y, x + sw, y + sh, sr);
  ctx.arcTo(x + sw, y + sh, x, y + sh, sr);
  ctx.arcTo(x, y + sh, x, y, sr);
  ctx.arcTo(x, y, x + sw, y, sr);
  ctx.closePath();
}
