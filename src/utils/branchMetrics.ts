import { DORMANCY_DAYS, FRUIT_THRESHOLDS, FRUIT_TIERS } from '../config/constants';
import type { Branch, EpochInfo, Fruit, FruitTier } from '../types/domain';
import { genId } from './random';

export function getEffectiveMinutes(
  branch: Branch,
  allBranches: readonly Branch[],
  sumSubBranches: boolean,
): number {
  if (!sumSubBranches || branch.parentId !== null) return branch.totalMinutes || 0;
  let sum = branch.totalMinutes || 0;
  for (const b of allBranches) {
    if (b.parentId === branch.id) sum += b.totalMinutes || 0;
  }
  return sum;
}

export function isBranchDormant(
  branch: Branch,
  allBranches: readonly Branch[],
  sumSubBranches: boolean,
): boolean {
  let latest = branch.lastSessionAt ? new Date(branch.lastSessionAt).getTime() : 0;
  if (Number.isNaN(latest)) latest = 0;

  if (sumSubBranches && branch.parentId === null) {
    for (const b of allBranches) {
      if (b.parentId === branch.id && b.lastSessionAt) {
        const ct = new Date(b.lastSessionAt).getTime();
        if (!Number.isNaN(ct) && ct > latest) latest = ct;
      }
    }
  }

  if (latest === 0) return false;
  return Math.floor((Date.now() - latest) / 86400000) >= DORMANCY_DAYS;
}

export function getEpochInfo(minutes: number): EpochInfo {
  const m = Math.max(0, Number.isFinite(minutes) ? minutes : 0);
  if (m >= FRUIT_THRESHOLDS.epoch) {
    return {
      level: 3,
      labelKey: 'epoch3',
      thicknessFactor: 1.5 + Math.min(0.35, Math.log10(m / FRUIT_THRESHOLDS.epoch + 1) * 0.35),
      goldenStrands: 3,
      crystalAura: true,
    };
  }
  if (m >= FRUIT_THRESHOLDS.gold) {
    return {
      level: 2,
      labelKey: 'epoch2',
      thicknessFactor: 1.2 + ((m - FRUIT_THRESHOLDS.gold) / 1800) * 0.3,
      goldenStrands: 2,
      crystalAura: false,
    };
  }
  if (m >= FRUIT_THRESHOLDS.small) {
    return {
      level: 1,
      labelKey: 'epoch1',
      thicknessFactor: 1.0 + ((m - FRUIT_THRESHOLDS.small) / 600) * 0.2,
      goldenStrands: 0,
      crystalAura: false,
    };
  }
  return {
    level: 0,
    labelKey: 'epoch0',
    thicknessFactor: 0.85 + (m / 600) * 0.15,
    goldenStrands: 0,
    crystalAura: false,
  };
}

const DEFAULT_REWARD_LABELS: Record<FruitTier, { pl: string; en: string }> = {
  small: { pl: 'Mała nagroda / kosmetyk', en: 'Small reward / cosmetic' },
  gold: { pl: 'Prezent z listy życzeń', en: 'Wishlist gift' },
  epoch: { pl: 'Wielka nagroda Epoki', en: 'Grand Epoch reward' },
};

export function syncFruitsForBranch(
  branch: Branch,
  effMinutes: number,
  existingFruits: readonly Fruit[],
  lang: 'pl' | 'en' = 'pl',
): Fruit[] {
  const created: Fruit[] = [];
  const existingKeys = new Set<string>();
  for (const f of existingFruits) {
    if (f.branchId === branch.id) existingKeys.add(`${f.tier}:${f.milestoneMinutes}`);
  }

  for (const tier of FRUIT_TIERS) {
    const step = FRUIT_THRESHOLDS[tier];
    const count = Math.floor(effMinutes / step);
    for (let i = 1; i <= count; i++) {
      const milestone = i * step;
      if (existingKeys.has(`${tier}:${milestone}`)) continue;
      const planned = branch.plannedRewards?.[tier]?.trim();
      created.push({
        id: genId('fr'),
        branchId: branch.id,
        tier,
        milestoneMinutes: milestone,
        status: 'ready',
        rewardType: planned ? 'custom' : 'real_life',
        label: planned || `${DEFAULT_REWARD_LABELS[tier][lang]} (${milestone / 60}h)`,
        earnedAt: new Date().toISOString(),
      });
    }
  }
  return created;
}
