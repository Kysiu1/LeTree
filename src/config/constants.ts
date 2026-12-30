import type { FruitTier } from '../types/domain';

export const WORLD_W = 2400;
export const WORLD_H = 1550;
export const TRUNK_X = 1170;
export const GROUND_SHORE_Y = 1235;
export const WORLD_BOTTOM_Y = 1480;
export const SCENE_CACHE_SCALE = 0.65;

/** Fruit ripening thresholds in minutes: 10h (600), 20h (1200), 50h (3000) */
export const FRUIT_THRESHOLDS: Record<FruitTier, number> = {
  small: 600,
  gold: 1200,
  epoch: 3000,
};

export const FRUIT_TIERS: readonly FruitTier[] = ['small', 'gold', 'epoch'];

export const FRUIT_LABELS: Record<FruitTier, string> = {
  small: 'Mały Owoc (10h)',
  gold: 'Złoty Owoc (20h)',
  epoch: 'Owoc Epoki (50h)',
};

export const FRUIT_COLORS: Record<FruitTier, string> = {
  small: '#34d399',
  gold: '#fbbf24',
  epoch: '#7dd3fc',
};

export const DORMANCY_DAYS = 14;
export const STORAGE_KEY = 'letree_state_v2';
export const LEGACY_KEYS = ['letree_state_v1', 'splot_state_v1', 'splot_app_state_v2'] as const;
export const SCHEMA_VERSION = 2;
export const MOBILE_BREAKPOINT = 900;

export const BRANCH_COLORS = ['#34d399', '#38bdf8', '#fbbf24', '#c084fc', '#fb7185'] as const;

export const TEST_ADD_MINUTES: ReadonlyArray<readonly [number, string]> = [
  [15, '+15 min'],
  [60, '+1 godz.'],
  [600, '+10 godz.'],
  [1200, '+20 godz.'],
  [3000, '+50 godz.'],
];
