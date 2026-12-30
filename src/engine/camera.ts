import { TRUNK_X, WORLD_BOTTOM_Y, WORLD_W } from '../config/constants';
import type { ZoomLevel } from '../types/domain';
import type { Point2D } from '../utils/math';
import type { BranchGeometry, CameraState } from './types';

export function createInitialCamera(): CameraState {
  return {
    x: TRUNK_X,
    y: 810,
    zoom: 0.62,
    targetX: TRUNK_X,
    targetY: 810,
    targetZoom: 0.62,
  };
}

export function clampCamera(cam: CameraState, viewW: number, viewH: number): void {
  const safeW = Math.max(240, viewW);
  const safeH = Math.max(320, viewH);
  const minZoom = Math.max(safeH / WORLD_BOTTOM_Y, safeW / WORLD_W, 0.38);
  const maxZoom = 2.8;

  cam.targetZoom = Math.max(minZoom, Math.min(maxZoom, cam.targetZoom || minZoom));
  cam.zoom = Math.max(minZoom, Math.min(maxZoom, cam.zoom || minZoom));

  const clampPt = (px: number, py: number, z: number): Point2D => {
    const hw = safeW / (2 * z);
    const hh = safeH / (2 * z);
    const minX = hw;
    const maxX = WORLD_W - hw;
    const minY = hh;
    const maxY = WORLD_BOTTOM_Y - hh;
    return {
      x: minX > maxX ? TRUNK_X : Math.max(minX, Math.min(maxX, px)),
      y: minY > maxY ? maxY : Math.max(minY, Math.min(maxY, py)),
    };
  };

  const t = clampPt(cam.targetX, cam.targetY, cam.targetZoom);
  cam.targetX = t.x;
  cam.targetY = t.y;

  const c = clampPt(cam.x, cam.y, cam.zoom);
  cam.x = c.x;
  cam.y = c.y;
}

export function stepCamera(cam: CameraState, viewW: number, viewH: number): void {
  const dx = cam.targetX - cam.x;
  const dy = cam.targetY - cam.y;
  const dz = cam.targetZoom - cam.zoom;

  // Snap when converged to avoid endless asymptotic floating-point churn
  cam.x = Math.abs(dx) < 0.05 ? cam.targetX : cam.x + dx * 0.1;
  cam.y = Math.abs(dy) < 0.05 ? cam.targetY : cam.y + dy * 0.1;
  cam.zoom = Math.abs(dz) < 0.0005 ? cam.targetZoom : cam.zoom + dz * 0.1;

  clampCamera(cam, viewW, viewH);
}

export function focusCamera(
  cam: CameraState,
  viewW: number,
  viewH: number,
  branchId: string | null,
  level: ZoomLevel,
  geometryById: Map<string, BranchGeometry> | null,
): void {
  if (!branchId || level === 'macro') {
    cam.targetX = TRUNK_X;
    cam.targetY = 820;
    cam.targetZoom = Math.max(viewH / WORLD_BOTTOM_Y, viewW / 1850, 0.52);
    clampCamera(cam, viewW, viewH);
    return;
  }

  const g = geometryById?.get(branchId);
  if (g) {
    cam.targetX = level === 'micro' ? g.end.x : (g.start.x + g.end.x) / 2;
    cam.targetY = level === 'micro' ? g.end.y : (g.start.y + g.end.y) / 2;
    cam.targetZoom = level === 'micro' ? 1.85 : 1.25;
    clampCamera(cam, viewW, viewH);
  }
}

export function screenToWorld(
  cam: CameraState,
  localX: number,
  localY: number,
  viewW: number,
  viewH: number,
): Point2D {
  return {
    x: (localX - viewW / 2) / cam.zoom + cam.x,
    y: (localY - viewH / 2) / cam.zoom + cam.y,
  };
}

export function worldToScreen(
  cam: CameraState,
  wx: number,
  wy: number,
  viewW: number,
  viewH: number,
): Point2D {
  return {
    x: (wx - cam.x) * cam.zoom + viewW / 2,
    y: (wy - cam.y) * cam.zoom + viewH / 2,
  };
}
