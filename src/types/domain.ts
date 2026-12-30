export type Language = 'pl' | 'en';
export type FruitTier = 'small' | 'gold' | 'epoch';
export type FruitStatus = 'ready' | 'banked' | 'claimed' | 'merged';
export type SessionMode = 'pomodoro' | 'deep' | 'stopwatch' | 'manual';
export type QuestPriority = 'easy' | 'medium' | 'main';
export type CosmeticCategory = 'biome' | 'aura' | 'soundscape';

export type BiomeId = 'biome_emerald' | 'biome_autumn' | 'biome_violet' | 'biome_ocean';
export type SoundscapeId = 'sound_cosmic' | 'sound_drops' | 'sound_resonance';

export type NavTab = 'tree' | 'branches' | 'quests' | 'bank' | 'options';
export type PanelTab = 'branches' | 'quests' | 'bank' | 'options';
export type BankSubTab = 'fruits' | 'history' | 'cosmetics';
export type QuestFilter = 'active' | 'done' | 'all';
export type ZoomLevel = 'macro' | 'meso' | 'micro';
export type LabelMode = 'main' | 'all' | 'hidden';

export interface PlannedRewards {
  small?: string;
  gold?: string;
  epoch?: string;
}

export interface Branch {
  id: string;
  parentId: string | null;
  title: string;
  description?: string;
  colorHex: string;
  auraId: string | null;
  positionSeed: number;
  totalMinutes: number;
  lastSessionAt: string;
  nextStepNote: string;
  synergyIds: string[];
  plannedRewards: PlannedRewards;
  createdAt: string;
}

export interface Session {
  id: string;
  branchId: string;
  startedAt: string;
  durationMinutes: number;
  mode: SessionMode;
  note: string;
  nextStep?: string;
}

export interface Fruit {
  id: string;
  branchId: string;
  tier: FruitTier;
  milestoneMinutes: number;
  status: FruitStatus;
  rewardType: 'real_life' | 'cosmetic' | 'custom';
  label: string;
  earnedAt: string;
  resolvedAt?: string;
}

export interface Quest {
  id: string;
  branchId: string;
  title: string;
  description: string;
  targetMinutes: number;
  progressMinutes: number;
  bonusSparks: number;
  rewardLabel: string;
  priority: QuestPriority;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface DailyGoal {
  dayKey: string;
  questId: string;
}

export interface CosmeticItem {
  id: string;
  category: CosmeticCategory;
  name: string;
  costSmallFruits: number;
  unlocked: boolean;
}

export interface LeTreeState {
  schemaVersion: number;
  language: Language;
  activeBiomeId: BiomeId;
  activeSoundscapeId: SoundscapeId;
  soundEnabled: boolean;
  profileImage: string | null;
  dailyGoal: DailyGoal | null;
  experiencePoints: number;
  streakDays: number;
  missedDays: number;
  lastDailyCheckDay: string;
  sumSubBranches: boolean;
  branches: Branch[];
  sessions: Session[];
  fruits: Fruit[];
  quests: Quest[];
  cosmetics: CosmeticItem[];
}

export interface EpochInfo {
  level: number;
  labelKey: 'epoch0' | 'epoch1' | 'epoch2' | 'epoch3';
  thicknessFactor: number;
  goldenStrands: number;
  crystalAura: boolean;
}

export interface BiomePalette {
  id: BiomeId;
  name: string;
  bgTop: string;
  bgCenter: string;
  bgBottom: string;
  nebulaA: string;
  nebulaB: string;
  orbitColor: string;
  ringColor: string;
  trunkCore: string;
  trunkMid: string;
  trunkGlow: string;
  particleColor: string;
  goldAccent: string;
  uiAccent: string;
  uiAccentAlt: string;
}

export type InspectedNode =
  | { type: 'session'; x: number; y: number; r: number; data: Session }
  | { type: 'fruit'; x: number; y: number; r: number; data: Fruit };
