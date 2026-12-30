import type { Branch, EpochInfo, Fruit, InspectedNode, LabelMode, Session, ZoomLevel } from '../types/domain';
import type { Point2D } from '../utils/math';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
}

export interface BranchGeometry {
  branch: Branch;
  start: Point2D;
  cp1: Point2D;
  cp2: Point2D;
  end: Point2D;
  eff: number;
  epoch: EpochInfo;
  dormant: boolean;
}

export interface TreeCache {
  key: string;
  canvas: HTMLCanvasElement;
  geometries: BranchGeometry[];
  geometryById: Map<string, BranchGeometry>;
}

export interface BackgroundCache {
  biomeId: string;
  canvas: HTMLCanvasElement;
}

export interface PulseAnim {
  branchId: string;
  progress: number;
  active: boolean;
  color: string;
}

export interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

export interface LabelBox {
  branch: Branch;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  meta: string;
  dormant: boolean;
  qCount: number;
  isMain: boolean;
  hasFruit: boolean;
}

export interface RendererSnapshot {
  biomeId: string;
  photoBackground: HTMLImageElement | null;
  photoDim: number;
  photoBlur: number;
  photoPositionX: number;
  photoPositionY: number;
  lightAppearance: boolean;
  sumSubBranches: boolean;
  branches: readonly Branch[];
  sessionsByBranch: Map<string, Session[]>;
  readyFruitsByBranch: Map<string, Fruit[]>;
  activeQuestCountByBranch: Map<string, number>;
  selectedBranchId: string | null;
  zoomLevel: ZoomLevel;
  labelMode: LabelMode;
  dormantLabel: string;
}

export interface RendererCallbacks {
  onSelectBranch: (branchId: string) => void;
  onInspectNode: (node: InspectedNode) => void;
}
