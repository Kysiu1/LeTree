import { GROUND_SHORE_Y, SCENE_CACHE_SCALE, TRUNK_X, WORLD_H, WORLD_W } from '../config/constants';
import type { BiomePalette, Branch } from '../types/domain';
import { getEffectiveMinutes, getEpochInfo, isBranchDormant } from '../utils/branchMetrics';
import { evalCubic, type Point2D } from '../utils/math';
import { mulberry32 } from '../utils/random';
import type { BackgroundCache, BranchGeometry, TreeCache } from './types';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(167, 139, 250, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Draw a glowing multi-pass tapered cubic curve (halo + body + luminous core filament).
 */
function drawLuminousBranch(
  ctx: CanvasRenderingContext2D,
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  wStart: number,
  wEnd: number,
  colorStart: string,
  colorEnd: string,
  alphaScale: number,
): void {
  const steps = 22;
  const drawPath = () => {
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer aura
  ctx.globalCompositeOperation = 'lighter';
  const haloGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
  haloGrad.addColorStop(0, hexToRgba(colorStart, 0.2 * alphaScale));
  haloGrad.addColorStop(1, hexToRgba(colorEnd, 0.26 * alphaScale));
  ctx.strokeStyle = haloGrad;
  ctx.lineWidth = Math.max(8, wStart * 1.9);
  drawPath();
  ctx.stroke();

  // Tapered main luminous body
  ctx.globalCompositeOperation = 'source-over';
  const left: Point2D[] = [];
  const right: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = evalCubic(p0, p1, p2, p3, t);
    const pn = evalCubic(p0, p1, p2, p3, Math.min(1, t + 0.02));
    const dx = pn.x - p.x;
    const dy = pn.y - p.y;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const hw = Math.max(0.8, (wStart * (1 - t) + wEnd * t) / 2);
    left.push({ x: p.x + nx * hw, y: p.y + ny * hw });
    right.push({ x: p.x - nx * hw, y: p.y - ny * hw });
  }
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i <= steps; i++) ctx.lineTo(left[i].x, left[i].y);
  for (let i = steps; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
  bodyGrad.addColorStop(0, hexToRgba(colorStart, 0.62 * alphaScale));
  bodyGrad.addColorStop(0.55, hexToRgba(colorEnd, 0.78 * alphaScale));
  bodyGrad.addColorStop(1, hexToRgba(colorEnd, 0.9 * alphaScale));
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Bright inner filament
  ctx.globalCompositeOperation = 'lighter';
  const coreGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
  coreGrad.addColorStop(0, hexToRgba('#ffffff', 0.45 * alphaScale));
  coreGrad.addColorStop(0.6, hexToRgba(colorEnd, 0.65 * alphaScale));
  coreGrad.addColorStop(1, hexToRgba('#ffffff', 0.55 * alphaScale));
  ctx.strokeStyle = coreGrad;
  ctx.lineWidth = Math.max(1.2, (wStart * 0.24 + wEnd * 0.28) / 2);
  drawPath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a delicate glowing almond-shaped leaf petal with translucent fill and bright rim.
 */
function drawGlowingLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
  alphaScale: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';

  // Soft bloom behind leaf
  ctx.fillStyle = hexToRgba(color, 0.16 * alphaScale);
  ctx.beginPath();
  ctx.ellipse(size * 0.45, 0, size * 0.75, size * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leaf shape path
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.45, -size * 0.44, size, 0);
  ctx.quadraticCurveTo(size * 0.45, size * 0.44, 0, 0);
  ctx.closePath();

  const fill = ctx.createLinearGradient(0, 0, size, 0);
  fill.addColorStop(0, hexToRgba(color, 0.18 * alphaScale));
  fill.addColorStop(1, hexToRgba(color, 0.52 * alphaScale));
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.strokeStyle = hexToRgba(color, 0.85 * alphaScale);
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Center vein highlight
  ctx.strokeStyle = hexToRgba('#ffffff', 0.4 * alphaScale);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.12, 0);
  ctx.lineTo(size * 0.78, 0);
  ctx.stroke();

  ctx.restore();
}

function drawDecorativeLimb(
  ctx: CanvasRenderingContext2D,
  start: Point2D,
  angle: number,
  length: number,
  color: string,
  width: number,
  depth: number,
  rand: () => number,
): void {
  const end = {
    x: start.x + Math.cos(angle) * length,
    y: start.y + Math.sin(angle) * length,
  };
  const bend = (rand() - 0.5) * length * 0.18;
  const cp1 = {
    x: start.x + Math.cos(angle) * length * 0.38 - Math.sin(angle) * bend,
    y: start.y + Math.sin(angle) * length * 0.38 + Math.cos(angle) * bend,
  };
  const cp2 = {
    x: start.x + Math.cos(angle) * length * 0.78 - Math.sin(angle) * bend * 0.55,
    y: start.y + Math.sin(angle) * length * 0.78 + Math.cos(angle) * bend * 0.55,
  };

  drawLuminousBranch(ctx, start, cp1, cp2, end, width, Math.max(1, width * 0.18), color, color, 0.78);

  if (depth > 0) {
    for (let i = 0; i < 2; i++) {
      const u = i === 0 ? 0.48 : 0.78;
      const childStart = evalCubic(start, cp1, cp2, end, u);
      const side = i === 0 ? -1 : 1;
      const childAngle = Math.max(
        -Math.PI + 0.12,
        Math.min(-0.1, angle + side * (0.62 + rand() * 0.2)),
      );
      drawDecorativeLimb(
        ctx,
        childStart,
        childAngle,
        length * (depth === 2 ? 0.42 : 0.48) * (0.88 + rand() * 0.2),
        color,
        depth === 2 ? width * 0.42 : width * 0.52,
        depth - 1,
        rand,
      );
    }
    return;
  }

  const tipAngle = Math.atan2(end.y - cp2.y, end.x - cp2.x);
  drawGlowingLeaf(ctx, end.x, end.y, tipAngle, 24 + rand() * 10, color, 0.9);
  drawGlowingLeaf(ctx, end.x, end.y, tipAngle - 0.7, 18 + rand() * 7, color, 0.82);
  drawGlowingLeaf(ctx, end.x, end.y, tipAngle + 0.7, 18 + rand() * 7, color, 0.82);
}

export function getTreeCacheKey(
  biomeId: string,
  sumSubBranches: boolean,
  branches: readonly Branch[],
  lightAppearance = false,
): string {
  const parts = [biomeId, sumSubBranches ? '1' : '0', lightAppearance ? 'light' : 'dark'];
  for (const br of branches) {
    parts.push(`${br.id}:${br.parentId ?? ''}:${br.totalMinutes}:${br.lastSessionAt || ''}:${br.colorHex}`);
  }
  return parts.join('|');
}

/**
 * Cosmic twilight backdrop with soft nebula glow, concentric orbital arcs, and ground ripple rings.
 */
export function buildBackgroundCache(b: BiomePalette): BackgroundCache {
  const ow = Math.round(WORLD_W * SCENE_CACHE_SCALE);
  const oh = Math.round(WORLD_H * SCENE_CACHE_SCALE);
  const canvas = document.createElement('canvas');
  canvas.width = ow;
  canvas.height = oh;
  const bc = canvas.getContext('2d')!;
  bc.scale(SCENE_CACHE_SCALE, SCENE_CACHE_SCALE);

  // Deep cosmic gradient
  const bg = bc.createLinearGradient(0, 0, 0, WORLD_H);
  bg.addColorStop(0, b.bgTop);
  bg.addColorStop(0.48, b.bgCenter);
  bg.addColorStop(1, b.bgBottom);
  bc.fillStyle = bg;
  bc.fillRect(0, 0, WORLD_W, WORLD_H);

  // Soft nebula glows around center canopy
  const nebLeft = bc.createRadialGradient(TRUNK_X - 240, 620, 40, TRUNK_X - 240, 620, 760);
  nebLeft.addColorStop(0, b.nebulaB);
  nebLeft.addColorStop(1, 'rgba(0,0,0,0)');
  bc.fillStyle = nebLeft;
  bc.fillRect(0, 0, WORLD_W, WORLD_H);

  const nebRight = bc.createRadialGradient(TRUNK_X + 260, 560, 40, TRUNK_X + 260, 560, 760);
  nebRight.addColorStop(0, b.nebulaA);
  nebRight.addColorStop(1, 'rgba(0,0,0,0)');
  bc.fillStyle = nebRight;
  bc.fillRect(0, 0, WORLD_W, WORLD_H);

  // Warm subtle glow beneath the roots
  const rootGlow = bc.createRadialGradient(TRUNK_X, GROUND_SHORE_Y - 120, 20, TRUNK_X, GROUND_SHORE_Y - 100, 420);
  rootGlow.addColorStop(0, hexToRgba(b.trunkCore, 0.2));
  rootGlow.addColorStop(0.45, hexToRgba(b.trunkMid, 0.1));
  rootGlow.addColorStop(1, 'rgba(0,0,0,0)');
  bc.fillStyle = rootGlow;
  bc.fillRect(0, GROUND_SHORE_Y - 560, WORLD_W, 820);

  // Large framing orbital circles behind tree
  bc.save();
  bc.strokeStyle = b.orbitColor;
  bc.lineWidth = 1.8;
  bc.beginPath();
  bc.arc(TRUNK_X, 660, 690, 0, Math.PI * 2);
  bc.stroke();

  bc.lineWidth = 1.2;
  bc.globalAlpha = 0.7;
  bc.beginPath();
  bc.arc(TRUNK_X, 660, 880, 0, Math.PI * 2);
  bc.stroke();

  bc.beginPath();
  bc.arc(TRUNK_X, 660, 510, 0, Math.PI * 2);
  bc.stroke();
  bc.restore();

  // Perspective concentric ripple rings under roots
  const groundY = GROUND_SHORE_Y - 125;
  bc.save();
  const ringRadii = [
    [165, 32, 0.42],
    [255, 52, 0.3],
    [360, 74, 0.2],
    [475, 98, 0.13],
    [610, 126, 0.08],
  ] as const;
  for (const [rx, ry, alpha] of ringRadii) {
    bc.strokeStyle = b.ringColor;
    bc.globalAlpha = alpha;
    bc.lineWidth = 1.8;
    bc.beginPath();
    bc.ellipse(TRUNK_X, groundY, rx, ry, 0, 0, Math.PI * 2);
    bc.stroke();
  }
  bc.restore();

  return { biomeId: b.id, canvas };
}

/**
 * Baked luminous cosmic tree with glowing gradient branches, delicate twigs, and translucent almond leaves.
 */
export function buildTreeCache(
  b: BiomePalette,
  branches: readonly Branch[],
  sumSubBranches: boolean,
  cacheKey: string,
  lightAppearance = false,
): TreeCache {
  const ow = Math.round(WORLD_W * SCENE_CACHE_SCALE);
  const oh = Math.round(WORLD_H * SCENE_CACHE_SCALE);
  const canvas = document.createElement('canvas');
  canvas.width = ow;
  canvas.height = oh;
  const tc = canvas.getContext('2d')!;
  tc.scale(SCENE_CACHE_SCALE, SCENE_CACHE_SCALE);

  const groundY = GROUND_SHORE_Y - 125;
  const trunkTopY = 740;

  // Ambient halo behind central canopy
  tc.save();
  tc.globalCompositeOperation = 'lighter';
  const canopyGlow = tc.createRadialGradient(TRUNK_X, 560, 40, TRUNK_X, 560, 480);
  canopyGlow.addColorStop(0, hexToRgba(b.trunkMid, 0.15));
  canopyGlow.addColorStop(1, 'rgba(0,0,0,0)');
  tc.fillStyle = canopyGlow;
  tc.fillRect(TRUNK_X - 520, 60, 1040, 1020);
  tc.restore();

  // Compute branch geometries first so trunk filaments can flow seamlessly into branch colors
  const mainBranches = branches.filter((item) => item.parentId === null);
  const childrenByParent = new Map<string, Branch[]>();
  for (const item of branches) {
    if (item.parentId !== null) {
      const list = childrenByParent.get(item.parentId);
      if (list) list.push(item);
      else childrenByParent.set(item.parentId, [item]);
    }
  }

  const geometries: BranchGeometry[] = [];
  const geometryById = new Map<string, BranchGeometry>();
  const branchRootStep =
    mainBranches.length > 1 ? Math.min(7, 24 / (mainBranches.length - 1)) : 0;

  mainBranches.forEach((branch, idx) => {
    const r = mulberry32(branch.positionSeed);
    const eff = getEffectiveMinutes(branch, branches, sumSubBranches);
    const epoch = getEpochInfo(eff);
    const dormant = isBranchDormant(branch, branches, sumSubBranches);
    const count = Math.max(1, mainBranches.length);
    const spread = Math.min(2.35, Math.max(1.35, count * 0.68));
    const ang =
      count === 1
        ? -Math.PI / 2
        : -Math.PI / 2 - spread / 2 + (idx / (count - 1)) * spread + (r() - 0.5) * 0.12;
    const len = 365 + r() * 85;
    const rootOffset = (idx - (count - 1) / 2) * branchRootStep;
    const start = { x: TRUNK_X + rootOffset, y: trunkTopY + 38 };
    const end = {
      x: start.x + Math.cos(ang) * len * 1.28,
      y: start.y + Math.sin(ang) * len * 0.92,
    };
    const cp1 = {
      x: start.x + Math.cos(ang) * len * 0.36 + (r() - 0.5) * 40,
      y: start.y + Math.sin(ang) * len * 0.45 - 24,
    };
    const cp2 = {
      x: end.x - Math.cos(ang) * len * 0.28 + (r() - 0.5) * 44,
      y: end.y - Math.sin(ang) * len * 0.18,
    };

    const mainGeom: BranchGeometry = { branch, start, cp1, cp2, end, eff, epoch, dormant };
    geometries.push(mainGeom);
    geometryById.set(branch.id, mainGeom);

    const children = childrenByParent.get(branch.id) ?? [];
    children.forEach((child, cIdx) => {
      const cr = mulberry32(child.positionSeed);
      const cEpoch = getEpochInfo(child.totalMinutes);
      const cDormant = isBranchDormant(child, branches, false);
      const u = 0.44 + (cIdx / Math.max(1, children.length)) * 0.36;
      const cs = evalCubic(start, cp1, cp2, end, Math.min(0.84, u));
      const side = cIdx % 2 === 0 ? 1 : -1;
      const cAng = ang + side * (0.42 + cr() * 0.24);
      const cLen = 150 + cr() * 55;
      const ce = {
        x: cs.x + Math.cos(cAng) * cLen * 1.15,
        y: cs.y + Math.sin(cAng) * cLen * 0.88,
      };
      const c1 = {
        x: cs.x + Math.cos(cAng) * cLen * 0.4,
        y: cs.y + Math.sin(cAng) * cLen * 0.32,
      };
      const c2 = {
        x: ce.x - Math.cos(cAng) * cLen * 0.2,
        y: ce.y - Math.sin(cAng) * cLen * 0.14,
      };
      const subGeom: BranchGeometry = {
        branch: child,
        start: cs,
        cp1: c1,
        cp2: c2,
        end: ce,
        eff: child.totalMinutes,
        epoch: cEpoch,
        dormant: cDormant,
      };
      geometries.push(subGeom);
      geometryById.set(child.id, subGeom);
    });
  });

  // Glowing flared roots taper out softly into the ground glow.
  const rootRand = mulberry32(4219);
  for (let i = 0; i < 8; i++) {
    const f = i / 7;
    const sx = TRUNK_X + (f - 0.5) * 44;
    const ex = TRUNK_X + (f - 0.5) * 290;
    const col = mainBranches.length > 0 ? mainBranches[i % mainBranches.length].colorHex : b.trunkCore;
    drawLuminousBranch(
      tc,
      { x: sx, y: groundY - 120 },
      { x: sx + (ex - sx) * 0.25, y: groundY - 38 },
      { x: sx + (ex - sx) * 0.65, y: groundY - 6 + rootRand() * 8 },
      { x: ex, y: groundY + 4 + (rootRand() - 0.5) * 14 },
      13 - Math.abs(f - 0.5) * 8,
      1.8,
      b.trunkCore,
      col,
      0.38,
    );
  }
  tc.save();
  tc.globalCompositeOperation = 'destination-out';
  const rootFade = tc.createLinearGradient(0, groundY - 38, 0, groundY + 28);
  rootFade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rootFade.addColorStop(1, 'rgba(0, 0, 0, 0.92)');
  tc.fillStyle = rootFade;
  tc.fillRect(TRUNK_X - 180, groundY - 38, 360, 70);
  tc.restore();

  // Layered trunk silhouette, translucent core, and restrained energy fibers.
  tc.save();
  tc.shadowColor = b.trunkGlow;
  tc.shadowBlur = 34;
  tc.beginPath();
  tc.moveTo(TRUNK_X - 29, groundY - 8);
  tc.bezierCurveTo(
    TRUNK_X - 44,
    groundY - 150,
    TRUNK_X - 28,
    trunkTopY + 116,
    TRUNK_X - 20,
    trunkTopY + 26,
  );
  tc.quadraticCurveTo(TRUNK_X - 16, trunkTopY - 5, TRUNK_X, trunkTopY - 8);
  tc.quadraticCurveTo(TRUNK_X + 16, trunkTopY - 5, TRUNK_X + 20, trunkTopY + 26);
  tc.bezierCurveTo(
    TRUNK_X + 28,
    trunkTopY + 116,
    TRUNK_X + 44,
    groundY - 150,
    TRUNK_X + 29,
    groundY - 8,
  );
  tc.closePath();
  const bark = tc.createLinearGradient(TRUNK_X - 36, 0, TRUNK_X + 36, 0);
  bark.addColorStop(0, hexToRgba(b.trunkMid, 0.2));
  bark.addColorStop(0.5, hexToRgba(b.trunkCore, 0.5));
  bark.addColorStop(1, hexToRgba(b.trunkMid, 0.22));
  tc.fillStyle = bark;
  tc.fill();
  tc.shadowBlur = 0;

  const core = tc.createLinearGradient(TRUNK_X, groundY, TRUNK_X, trunkTopY);
  core.addColorStop(0, hexToRgba(b.trunkCore, 0.08));
  core.addColorStop(0.52, hexToRgba(b.trunkCore, 0.28));
  core.addColorStop(1, hexToRgba(b.trunkCore, 0.4));
  tc.globalCompositeOperation = 'lighter';
  tc.fillStyle = core;
  tc.beginPath();
  tc.moveTo(TRUNK_X - 12, groundY - 14);
  tc.bezierCurveTo(TRUNK_X - 18, groundY - 150, TRUNK_X - 10, trunkTopY + 90, TRUNK_X - 7, trunkTopY + 15);
  tc.quadraticCurveTo(TRUNK_X, trunkTopY + 2, TRUNK_X + 7, trunkTopY + 15);
  tc.bezierCurveTo(TRUNK_X + 10, trunkTopY + 90, TRUNK_X + 18, groundY - 150, TRUNK_X + 12, groundY - 14);
  tc.closePath();
  tc.fill();
  tc.restore();

  // Color-coded strands continue from the trunk into each main branch.
  mainBranches.forEach((branch, idx) => {
    const count = Math.max(1, mainBranches.length);
    const offset = (idx - (count - 1) / 2) * branchRootStep;
    const active = branch.totalMinutes > 0;
    const alpha = isBranchDormant(branch, branches, sumSubBranches) ? 0.18 : active ? 0.48 : 0.24;
    drawLuminousBranch(
      tc,
      { x: TRUNK_X + offset * 2.1, y: groundY - 8 },
      { x: TRUNK_X + offset * 0.7, y: groundY - 140 },
      { x: TRUNK_X + offset * 1.1, y: trunkTopY + 115 },
      { x: TRUNK_X + offset, y: trunkTopY + 38 },
      active ? 6.5 : 4.5,
      active ? 4.5 : 2,
      b.trunkCore,
      branch.colorHex,
      alpha,
    );
  });

  // Render a full glowing canopy when the tree is empty.
  if (geometries.length === 0) {
    const decorativeBranches = [
      { angle: -2.7, length: 390, color: '#fbbf24' },
      { angle: -2.08, length: 430, color: '#5eead4' },
      { angle: -1.06, length: 430, color: '#a78bfa' },
      { angle: -0.44, length: 390, color: '#5eead4' },
    ];
    decorativeBranches.forEach(({ angle, length, color }, i) => {
      drawDecorativeLimb(
        tc,
        { x: TRUNK_X + (i - 1.5) * 8, y: trunkTopY + 12 },
        angle,
        length,
        color,
        15,
        2,
        mulberry32(7341 + i * 97),
      );
    });
  }

  // Draw all user branches, sub-branches, fine procedural twigs & luminous almond leaves
  for (const g of geometries) {
    const isSub = g.branch.parentId !== null;
    const growth = Math.max(0.24, Math.min(1, Math.sqrt(Math.max(0, g.eff) / 600)));
    const alpha = g.dormant ? 0.2 : g.eff > 0 ? 0.34 + growth * 0.58 : 0.15;
    const col = g.dormant ? '#9486b8' : g.branch.colorHex;
    const wStart =
      (g.eff > 0
        ? isSub ? 3.5 + growth * 6 : 8 + growth * 17
        : isSub ? 2.2 + growth : 4.5 + growth * 2.5) * g.epoch.thicknessFactor;
    const wEnd = g.eff > 0 ? isSub ? 1.2 + growth : 1.5 + growth * 2.2 : 0.8;

    drawLuminousBranch(tc, g.start, g.cp1, g.cp2, g.end, wStart, wEnd, b.trunkCore, col, alpha);

    // Golden/crystal energy weave along matured branches (20h+ / 50h+)
    if (g.epoch.goldenStrands > 0 && !g.dormant) {
      tc.save();
      tc.globalCompositeOperation = 'lighter';
      tc.strokeStyle = g.epoch.crystalAura ? '#e0f2fe' : b.goldAccent;
      tc.globalAlpha = 0.55;
      tc.lineWidth = g.epoch.crystalAura ? 2.2 : 1.5;
      for (let s = 0; s < g.epoch.goldenStrands; s++) {
        tc.beginPath();
        for (let i = 0; i <= 18; i++) {
          const u = i / 18;
          const pt = evalCubic(g.start, g.cp1, g.cp2, g.end, u);
          const wv = Math.sin(u * Math.PI * 5 + s * 2.1) * (3 + s * 1.8);
          if (i === 0) tc.moveTo(pt.x + wv, pt.y);
          else tc.lineTo(pt.x + wv, pt.y);
        }
        tc.stroke();
      }
      tc.restore();
    }

    // Fine glowing twig forks & leaf petals along each branch
    const twigRand = mulberry32(g.branch.positionSeed + 911);
    const twigCount = g.eff > 0 ? (isSub ? 5 : 10) : isSub ? 1 : 3;
    for (let i = 0; i < twigCount; i++) {
      const u = 0.32 + (i / Math.max(1, twigCount - 1)) * 0.66;
      const pt = evalCubic(g.start, g.cp1, g.cp2, g.end, u);
      const ptNext = evalCubic(g.start, g.cp1, g.cp2, g.end, Math.min(1, u + 0.04));
      const baseAng = Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x);
      const side = i % 2 === 0 ? 1 : -1;
      const tAng = baseAng + side * (0.48 + twigRand() * 0.35);
      const tLen = (isSub ? 38 : 66) + twigRand() * (isSub ? 24 : 38);
      const tip = { x: pt.x + Math.cos(tAng) * tLen, y: pt.y + Math.sin(tAng) * tLen };
      const mid = {
        x: pt.x + Math.cos(tAng - side * 0.14) * tLen * 0.55,
        y: pt.y + Math.sin(tAng - side * 0.14) * tLen * 0.55,
      };

      drawLuminousBranch(tc, pt, mid, mid, tip, isSub ? 3.2 : 4.8, 1.1, col, col, alpha * 0.85);

      // Tip leaf + pair of side leaves
      drawGlowingLeaf(tc, tip.x, tip.y, tAng, 20 + twigRand() * 12, col, alpha);
      const sidePt = evalCubic(pt, mid, mid, tip, 0.58);
      drawGlowingLeaf(
        tc,
        sidePt.x,
        sidePt.y,
        tAng + side * 0.55,
        15 + twigRand() * 9,
        col,
        alpha * 0.9,
      );
      if (!isSub) {
        drawGlowingLeaf(
          tc,
          sidePt.x,
          sidePt.y,
          tAng - side * 0.55,
          14 + twigRand() * 8,
          col,
          alpha * 0.85,
        );

        for (const forkSide of [-1, 1]) {
          const forkAngle = tAng + forkSide * 0.72;
          const forkLength = 18 + twigRand() * 14;
          const forkTip = {
            x: sidePt.x + Math.cos(forkAngle) * forkLength,
            y: sidePt.y + Math.sin(forkAngle) * forkLength,
          };
          drawLuminousBranch(
            tc,
            sidePt,
            {
              x: sidePt.x + Math.cos(forkAngle) * forkLength * 0.38,
              y: sidePt.y + Math.sin(forkAngle) * forkLength * 0.38,
            },
            {
              x: sidePt.x + Math.cos(forkAngle) * forkLength * 0.74,
              y: sidePt.y + Math.sin(forkAngle) * forkLength * 0.74,
            },
            forkTip,
            1.8,
            0.7,
            col,
            col,
            alpha * 0.78,
          );
          drawGlowingLeaf(tc, forkTip.x, forkTip.y, forkAngle, 13 + twigRand() * 5, col, alpha);
        }
      }
    }

    // Crown tip leaf cluster
    const endPrev = evalCubic(g.start, g.cp1, g.cp2, g.end, 0.94);
    const tipAng = Math.atan2(g.end.y - endPrev.y, g.end.x - endPrev.x);
    drawGlowingLeaf(tc, g.end.x, g.end.y, tipAng, isSub ? 26 : 32, col, alpha);
    drawGlowingLeaf(tc, g.end.x, g.end.y, tipAng - 0.65, isSub ? 19 : 24, col, alpha * 0.9);
    drawGlowingLeaf(tc, g.end.x, g.end.y, tipAng + 0.65, isSub ? 19 : 24, col, alpha * 0.9);
  }

  let renderedCanvas = canvas;
  if (lightAppearance) {
    const colorAdjustedCanvas = document.createElement('canvas');
    colorAdjustedCanvas.width = canvas.width;
    colorAdjustedCanvas.height = canvas.height;
    const colorContext = colorAdjustedCanvas.getContext('2d')!;
    colorContext.filter = 'saturate(1.8) contrast(1.28) brightness(0.66)';
    colorContext.drawImage(canvas, 0, 0);
    renderedCanvas = colorAdjustedCanvas;
  }

  return {
    key: cacheKey,
    canvas: renderedCanvas,
    geometries,
    geometryById,
  };
}
