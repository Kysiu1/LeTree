import type { LabelBox } from './types';

const GAP = 8;
const SIDE = 10;
const MAX_ITERATIONS = 28;

/**
 * 2D AABB iterative collision solver that keeps branch labels readable and inside viewport bounds.
 */
export function resolveLabels(
  boxes: LabelBox[],
  safeTop: number,
  safeBottom: number,
  viewW: number,
): LabelBox[] {
  const clampBox = (b: LabelBox): void => {
    b.x = Math.max(SIDE + b.w / 2, Math.min(viewW - SIDE - b.w / 2, b.x));
    b.y = Math.max(safeTop + b.h / 2, Math.min(safeBottom - b.h / 2, b.y));
  };

  for (let i = 0; i < boxes.length; i++) clampBox(boxes[i]);

  for (let it = 0; it < MAX_ITERATIONS; it++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ox = (a.w + b.w) / 2 + GAP - Math.abs(b.x - a.x);
        const oy = (a.h + b.h) / 2 + GAP - Math.abs(b.y - a.y);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (oy <= ox * 1.15) {
            const s = b.y >= a.y ? 1 : -1;
            const d = oy / 2 + 0.6;
            a.y -= s * d;
            b.y += s * d;
          } else {
            const s = b.x >= a.x ? 1 : -1;
            const d = ox / 2 + 0.6;
            a.x -= s * d;
            b.x += s * d;
          }
          clampBox(a);
          clampBox(b);
        }
      }
    }
    if (!moved) break;
  }

  return boxes;
}

/**
 * Simple bounded text-width cache so ctx.measureText() isn't invoked repeatedly every frame.
 */
export class TextMeasureCache {
  private cache = new Map<string, number>();

  public measure(ctx: CanvasRenderingContext2D, font: string, text: string): number {
    const key = `${font}|${text}`;
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;

    ctx.font = font;
    const width = ctx.measureText(text).width;
    if (this.cache.size > 256) this.cache.clear();
    this.cache.set(key, width);
    return width;
  }
}
