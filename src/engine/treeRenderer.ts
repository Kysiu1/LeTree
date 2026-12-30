import { BIOMES, isValidBiomeId } from '../config/biomes';
import { GROUND_SHORE_Y, TRUNK_X, WORLD_H, WORLD_W } from '../config/constants';
import type { InspectedNode, ZoomLevel } from '../types/domain';
import { formatShort } from '../utils/format';
import { distToSeg, drawRoundRect, evalCubic } from '../utils/math';
import { mulberry32 } from '../utils/random';
import { clampCamera, createInitialCamera, focusCamera, screenToWorld, stepCamera, worldToScreen } from './camera';
import { resolveLabels, TextMeasureCache } from './labelSolver';
import { buildBackgroundCache, buildTreeCache, getTreeCacheKey } from './sceneCache';
import type {
  BackgroundCache,
  BurstParticle,
  LabelBox,
  PulseAnim,
  RendererCallbacks,
  RendererSnapshot,
  TreeCache,
} from './types';

interface Star {
  x: number;
  y: number;
  r: number;
  p: number;
}

interface Firefly {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  hueIdx: number;
}

const FONT_MAIN = '600 12px Inter, system-ui, sans-serif';
const FONT_SUB = '500 11px Inter, system-ui, sans-serif';
const FONT_META = '500 10.5px Inter, system-ui, sans-serif';
const FONT_BADGE = '700 8.5px Inter, system-ui, sans-serif';

export class LeTreeRenderer {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: RendererCallbacks;
  private snapshot: RendererSnapshot;

  private viewW = 800;
  private viewH = 600;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private bgCache: BackgroundCache | null = null;
  private treeCache: TreeCache | null = null;
  private textMeasure = new TextMeasureCache();

  private cam = createInitialCamera();
  private pointer = { dragging: false, lastX: 0, lastY: 0, moved: false, pinchDist: 0 };
  private hitTargets: InspectedNode[] = [];
  private screenLabels: LabelBox[] = [];
  private pulseAnim: PulseAnim | null = null;
  private burstParticles: BurstParticle[] = [];

  private stars: Star[];
  private fireflies: Firefly[];

  constructor(
    canvas: HTMLCanvasElement,
    container: HTMLElement,
    initialSnapshot: RendererSnapshot,
    callbacks: RendererCallbacks,
  ) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d')!;
    this.snapshot = initialSnapshot;
    this.callbacks = callbacks;

    const starRand = mulberry32(99123);
    this.stars = Array.from({ length: 160 }, () => ({
      x: starRand() * WORLD_W,
      y: starRand() * WORLD_H,
      r: 0.7 + starRand() * 1.6,
      p: starRand() * Math.PI * 2,
    }));

    this.fireflies = Array.from({ length: 46 }, (_, i) => ({
      x: TRUNK_X + (Math.random() - 0.5) * 1100,
      y: 220 + Math.random() * 880,
      r: 1.4 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.06 - Math.random() * 0.16,
      a: 0.35 + Math.random() * 0.55,
      hueIdx: i % 3,
    }));

    this.resize();
    this.ensureCaches();
    this.focus(null, 'macro');
    this.bindEvents();
    this.startLoop();
  }

  public updateSnapshot(next: RendererSnapshot): void {
    this.snapshot = next;
  }

  public resize(): void {
    const rect = this.container.getBoundingClientRect();
    this.viewW = Math.max(240, rect.width || window.innerWidth);
    this.viewH = Math.max(320, rect.height || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(this.viewW * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.viewH * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    clampCamera(this.cam, this.viewW, this.viewH);
  }

  public focus(branchId: string | null, level: ZoomLevel): void {
    this.ensureCaches();
    focusCamera(this.cam, this.viewW, this.viewH, branchId, level, this.treeCache?.geometryById ?? null);
  }

  public zoomBy(factor: number): void {
    this.cam.targetZoom *= factor;
    clampCamera(this.cam, this.viewW, this.viewH);
  }

  public triggerPulse(branchId: string, color?: string, isQuestBurst = false): void {
    this.pulseAnim = { branchId, progress: 0, active: true, color: color ?? '#fde68a' };
    if (isQuestBurst) {
      const g = this.treeCache?.geometryById.get(branchId);
      if (g) {
        for (let i = 0; i < 24; i++) {
          const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
          const sp = 1.6 + Math.random() * 3.2;
          this.burstParticles.push({
            x: g.end.x,
            y: g.end.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 1,
            col: color ?? '#7dd3fc',
          });
        }
      }
    }
  }

  public destroy(): void {
    this.stopLoop();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleWindowResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    this.canvas.removeEventListener('touchend', this.handleTouchEnd);
  }

  private bindEvents(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('resize', this.handleWindowResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this.handleTouchEnd);
  }

  private handleWindowResize = (): void => {
    this.resize();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) this.stopLoop();
    else this.startLoop();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointer.dragging = true;
    this.pointer.moved = false;
    this.pointer.lastX = e.clientX;
    this.pointer.lastY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointer.dragging) return;
    const dx = e.clientX - this.pointer.lastX;
    const dy = e.clientY - this.pointer.lastY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) this.pointer.moved = true;
    this.cam.targetX -= dx / this.cam.zoom;
    this.cam.targetY -= dy / this.cam.zoom;
    clampCamera(this.cam, this.viewW, this.viewH);
    this.pointer.lastX = e.clientX;
    this.pointer.lastY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.pointer.dragging && !this.pointer.moved) {
      this.handleTap(e.clientX, e.clientY);
    }
    this.pointer.dragging = false;
  };

  private handlePointerCancel = (): void => {
    this.pointer.dragging = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      if (this.pointer.pinchDist > 0 && d > 0) {
        this.zoomBy(d / this.pointer.pinchDist);
      }
      this.pointer.pinchDist = d;
    }
  };

  private handleTouchEnd = (): void => {
    this.pointer.pinchDist = 0;
  };

  private handleTap(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    for (const box of this.screenLabels) {
      if (
        lx >= box.x - box.w / 2 &&
        lx <= box.x + box.w / 2 &&
        ly >= box.y - box.h / 2 &&
        ly <= box.y + box.h / 2
      ) {
        this.callbacks.onSelectBranch(box.branch.id);
        return;
      }
    }

    const pt = screenToWorld(this.cam, lx, ly, this.viewW, this.viewH);
    const radiusScale = Math.min(1.5, Math.max(0.5, this.cam.zoom));
    for (const target of this.hitTargets) {
      if (Math.hypot(pt.x - target.x, pt.y - target.y) <= target.r / radiusScale) {
        this.callbacks.onInspectNode(target);
        return;
      }
    }

    let bestBranchId: string | null = null;
    let bestD = 42;
    for (const g of this.treeCache?.geometries ?? []) {
      const d = Math.min(
        distToSeg(pt, g.start, g.cp1),
        distToSeg(pt, g.cp1, g.cp2),
        distToSeg(pt, g.cp2, g.end),
      );
      if (d < bestD) {
        bestD = d;
        bestBranchId = g.branch.id;
      }
    }
    if (bestBranchId) this.callbacks.onSelectBranch(bestBranchId);
  }

  private ensureCaches(): void {
    const biomeId = isValidBiomeId(this.snapshot.biomeId) ? this.snapshot.biomeId : 'biome_violet';
    const biome = BIOMES[biomeId];
    if (!this.bgCache || this.bgCache.biomeId !== biome.id) {
      this.bgCache = buildBackgroundCache(biome);
    }
    const key = getTreeCacheKey(
      biome.id,
      this.snapshot.sumSubBranches,
      this.snapshot.branches,
      this.snapshot.lightAppearance,
    );
    if (!this.treeCache || this.treeCache.key !== key) {
      this.treeCache = buildTreeCache(
        biome,
        this.snapshot.branches,
        this.snapshot.sumSubBranches,
        key,
        this.snapshot.lightAppearance,
      );
    }
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = (time: number) => {
      this.renderFrame(time);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private renderFrame(time: number): void {
    const ctx = this.ctx;
    const t = time * 0.001;
    const biomeId = isValidBiomeId(this.snapshot.biomeId) ? this.snapshot.biomeId : 'biome_violet';
    const b = BIOMES[biomeId];

    this.ensureCaches();
    const bgCache = this.bgCache!;
    const treeCache = this.treeCache!;

    stepCamera(this.cam, this.viewW, this.viewH);

    ctx.fillStyle = b.bgTop;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    if (this.snapshot.photoBackground) {
      const image = this.snapshot.photoBackground;
      const scale = Math.max(this.viewW / image.naturalWidth, this.viewH / image.naturalHeight) * 1.04;
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      const x = -(width - this.viewW) * (this.snapshot.photoPositionX / 100);
      const y = -(height - this.viewH) * (this.snapshot.photoPositionY / 100);
      ctx.save();
      ctx.filter = this.snapshot.photoBlur > 0 ? `blur(${this.snapshot.photoBlur}px)` : 'none';
      ctx.drawImage(image, x, y, width, height);
      ctx.filter = 'none';
      ctx.fillStyle = `rgba(0, 0, 0, ${this.snapshot.photoDim / 100})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.viewW / 2, this.viewH / 2);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);

    // Baked cosmic backdrop with orbital arcs and ground ripples
    ctx.globalAlpha = this.snapshot.photoBackground
      ? this.snapshot.lightAppearance ? 0.1 : 0.46
      : 1;
    ctx.drawImage(bgCache.canvas, 0, 0, WORLD_W, WORLD_H);
    ctx.globalAlpha = 1;

    // Soft twinkling background dust
    ctx.fillStyle = '#e9d5ff';
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      ctx.globalAlpha = (0.18 + 0.45 * Math.sin(t * 1.2 + s.p)) * 0.65;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Gentle animated ground energy ring breathing
    const groundY = GROUND_SHORE_Y - 125;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = b.ringColor;
    const pulsePhase = (t * 0.28) % 1;
    ctx.globalAlpha = (1 - pulsePhase) * 0.28;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(TRUNK_X, groundY, 140 + pulsePhase * 420, 28 + pulsePhase * 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Keep tree colors tied to the biome and branches; light appearance only softens the backdrop.
    ctx.drawImage(treeCache.canvas, 0, 0, WORLD_W, WORLD_H);

    // Slow breathing bloom around the trunk keeps the core luminous without washing it out.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = this.snapshot.lightAppearance ? 0.35 : 1;
    const trunkBloom = ctx.createRadialGradient(TRUNK_X, 790, 12, TRUNK_X, 790, 145);
    trunkBloom.addColorStop(0, `rgba(255,255,255,${0.018 + (Math.sin(t * 0.45) + 1) * 0.012})`);
    trunkBloom.addColorStop(0.38, b.trunkGlow);
    trunkBloom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = trunkBloom;
    ctx.fillRect(TRUNK_X - 150, 640, 300, 330);
    ctx.restore();

    const targets: InspectedNode[] = [];
    const {
      zoomLevel,
      sessionsByBranch,
      readyFruitsByBranch,
      activeQuestCountByBranch,
      selectedBranchId,
      labelMode,
      dormantLabel,
    } = this.snapshot;

    // Synergy bridges
    if (zoomLevel === 'macro' || this.cam.zoom < 1.25) {
      const drawn = new Set<string>();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -t * 20;
      ctx.strokeStyle = b.goldAccent;
      ctx.globalAlpha = 0.36 + 0.14 * Math.sin(t * 2);
      ctx.lineWidth = 2;

      for (const g of treeCache.geometries) {
        for (const sid of g.branch.synergyIds ?? []) {
          const pk = g.branch.id < sid ? `${g.branch.id}__${sid}` : `${sid}__${g.branch.id}`;
          if (drawn.has(pk)) continue;
          const other = treeCache.geometryById.get(sid);
          if (!other) continue;
          drawn.add(pk);
          ctx.beginPath();
          ctx.moveTo(g.end.x, g.end.y);
          ctx.quadraticCurveTo(
            (g.end.x + other.end.x) / 2,
            (g.end.y + other.end.y) / 2 - 80,
            other.end.x,
            other.end.y,
          );
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Crystal aura, dormancy pulse, time rings & ripening fruits
    for (const g of treeCache.geometries) {
      if (g.epoch.crystalAura && !g.dormant) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#7dd3fc';
        ctx.globalAlpha = 0.14 + 0.06 * Math.sin(t * 2);
        ctx.beginPath();
        ctx.arc(g.end.x, g.end.y, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (g.dormant) {
        const pr = Math.max(4, 10 + ((t * 14) % 26));
        ctx.strokeStyle = '#c084fc';
        ctx.globalAlpha = Math.max(0, 0.62 - (pr - 10) / 38);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(g.end.x, g.end.y, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (zoomLevel !== 'macro' || this.cam.zoom > 1.15) {
        const brSes = sessionsByBranch.get(g.branch.id);
        if (brSes && brSes.length > 0) {
          const visible = brSes.slice(-8);
          for (let si = 0; si < visible.length; si++) {
            const pt = evalCubic(g.start, g.cp1, g.cp2, g.end, 0.24 + (si / Math.max(1, visible.length)) * 0.6);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = '#fef08a';
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.96;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            targets.push({ type: 'session', x: pt.x, y: pt.y, r: 22, data: visible[si] });
          }
        }
      }

      const brFruits = readyFruitsByBranch.get(g.branch.id);
      if (brFruits && brFruits.length > 0) {
        const count = Math.min(brFruits.length, 3);
        for (let fi = 0; fi < count; fi++) {
          const fr = brFruits[fi];
          const fx = g.end.x + (fi - (count - 1) / 2) * 32;
          const fy = g.end.y + 20 + Math.sin(t * 2.1 + fi) * 4;
          const r = fr.tier === 'epoch' ? 14 : fr.tier === 'gold' ? 11.5 : 9;
          const col = fr.tier === 'epoch' ? '#7dd3fc' : fr.tier === 'gold' ? '#fbbf24' : '#5eead4';

          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx, fy - r - 10);
          ctx.lineTo(fx, fy - r);
          ctx.stroke();

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.35 + 0.14 * Math.sin(t * 3 + fi);
          ctx.beginPath();
          ctx.arc(fx, fy, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(fx, fy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          targets.push({ type: 'fruit', x: fx, y: fy, r: 26, data: fr });
        }

        const activeToday = sessionsByBranch.get(g.branch.id)?.some((session) => {
          const startedAt = new Date(session.startedAt);
          const now = new Date();
          return (
            session.durationMinutes > 0 &&
            startedAt.getFullYear() === now.getFullYear() &&
            startedAt.getMonth() === now.getMonth() &&
            startedAt.getDate() === now.getDate()
          );
        });
        if (activeToday) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let spark = 0; spark < 2; spark++) {
            const progress = (t * 0.055 + spark * 0.5) % 1;
            const point = evalCubic(g.start, g.cp1, g.cp2, g.end, progress);
            ctx.globalAlpha = 0.34 + 0.28 * Math.sin(t * 2 + spark);
            ctx.fillStyle = g.branch.colorHex;
            ctx.beginPath();
            ctx.arc(point.x, point.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // Floating luminous spark orbs & quest burst particles
    const orbPalette = [b.particleColor, b.uiAccentAlt, b.uiAccent];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];
      f.x += f.vx;
      f.y += f.vy;
      if (f.y < 140) f.y = groundY - 20;
      const col = orbPalette[f.hueIdx];
      const pulse = 0.45 + 0.55 * Math.sin(t * 2.2 + f.x * 0.02);
      ctx.fillStyle = col;
      ctx.globalAlpha = f.a * pulse * 0.35;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = f.a * pulse;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.022;
      if (p.life <= 0) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.col;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Energy pulse rising from roots along branch
    if (this.pulseAnim?.active) {
      this.pulseAnim.progress += 0.017;
      const g = treeCache.geometryById.get(this.pulseAnim.branchId);
      if (g && this.pulseAnim.progress <= 1.15) {
        const p = Math.min(1, this.pulseAnim.progress);
        const pt =
          p < 0.42
            ? { x: TRUNK_X, y: groundY - (groundY - 740) * (p / 0.42) }
            : evalCubic(g.start, g.cp1, g.cp2, g.end, (p - 0.42) / 0.58);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = this.pulseAnim.color;
        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.32;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        this.pulseAnim.active = false;
      }
    }

    ctx.restore();

    // Glassmorphic pill labels resolved with 2D AABB solver
    this.hitTargets = targets;
    if (labelMode !== 'hidden') {
      const raw: LabelBox[] = [];
      for (const g of treeCache.geometries) {
        const isMain = g.branch.parentId === null;
        if (labelMode === 'main' && !isMain && g.branch.parentId !== selectedBranchId && zoomLevel === 'macro') {
          continue;
        }
        const anchor = worldToScreen(this.cam, g.end.x, g.end.y - 16, this.viewW, this.viewH);
        const qCount = activeQuestCountByBranch.get(g.branch.id) ?? 0;
        const title = g.branch.title;
        const meta = g.dormant ? dormantLabel : formatShort(g.eff);
        const titleFont = isMain ? FONT_MAIN : FONT_SUB;
        const titleW = this.textMeasure.measure(ctx, titleFont, title);
        const metaW = this.textMeasure.measure(ctx, FONT_META, meta);
        const qExtra = qCount > 0 ? 22 : 0;
        const w = Math.ceil(titleW + metaW + 38 + qExtra);
        const hasFruit = (readyFruitsByBranch.get(g.branch.id)?.length ?? 0) > 0;
        raw.push({
          branch: g.branch,
          anchorX: anchor.x,
          anchorY: anchor.y,
          x: anchor.x + (g.end.x < TRUNK_X ? -14 : 14),
          y: anchor.y - 8,
          w,
          h: isMain ? 26 : 22,
          title,
          meta,
          dormant: g.dormant,
          qCount,
          isMain,
          hasFruit,
        });
      }

      this.screenLabels = resolveLabels(raw, 20, this.viewH - 115, this.viewW);
      ctx.textBaseline = 'middle';

      for (const box of this.screenLabels) {
        if (Math.hypot(box.x - box.anchorX, box.y - box.anchorY) > 14) {
          ctx.strokeStyle = box.branch.colorHex;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(box.anchorX, box.anchorY);
          ctx.lineTo(box.x, box.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        const rx = box.x - box.w / 2;
        const ry = box.y - box.h / 2;
        ctx.fillStyle = 'rgba(20, 16, 42, 0.78)';
        ctx.strokeStyle = box.branch.id === selectedBranchId ? '#ffffff' : box.branch.colorHex;
        ctx.lineWidth = box.branch.id === selectedBranchId ? 1.8 : 1.05;
        drawRoundRect(ctx, rx, ry, box.w, box.h, box.h / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = box.dormant ? '#c084fc' : box.hasFruit ? '#fbbf24' : box.branch.colorHex;
        ctx.beginPath();
        ctx.arc(rx + 11, box.y, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = box.isMain ? FONT_MAIN : FONT_SUB;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f5f3ff';
        ctx.fillText(box.title, rx + 20, box.y + 0.5);

        let rightX = rx + box.w - 10;
        if (box.qCount > 0) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(rightX - 7, box.y - 6);
          ctx.lineTo(rightX - 1, box.y);
          ctx.lineTo(rightX - 7, box.y + 6);
          ctx.lineTo(rightX - 13, box.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1c1200';
          ctx.font = FONT_BADGE;
          ctx.textAlign = 'center';
          ctx.fillText(String(box.qCount), rightX - 7, box.y + 0.5);
          rightX -= 19;
        }

        ctx.font = FONT_META;
        ctx.textAlign = 'right';
        ctx.fillStyle = box.dormant ? '#d8b4fe' : '#a6a0c6';
        ctx.fillText(box.meta, rightX, box.y + 0.5);
      }
    } else {
      this.screenLabels = [];
    }
  }
}
