import { DEFAULT_COSMETICS, isValidBiomeId } from '../config/biomes';
import { LEGACY_KEYS, SCHEMA_VERSION, STORAGE_KEY } from '../config/constants';
import type { LeTreeState, SoundscapeId } from '../types/domain';
import {
  EXPERIENCE_PER_STUDY_HOUR,
  getLocalDateKey,
  getPreviousLocalDateKey,
} from '../utils/format';
import { createDemoState } from './seedData';

let ramFallback: string | null = null;

function readRawStorage(): string | null {
  try {
    if (window.localStorage) {
      const current = window.localStorage.getItem(STORAGE_KEY);
      if (current) return current;
      for (const key of LEGACY_KEYS) {
        const legacy = window.localStorage.getItem(key);
        if (legacy) return legacy;
      }
    }
  } catch {
    // Ignore storage access errors (private browsing / sandboxed context)
  }
  return ramFallback;
}

function writeRawStorage(value: string): void {
  ramFallback = value;
  try {
    if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Fallback to in-memory copy
  }
}

const VALID_SOUNDSCAPES = new Set<SoundscapeId>(['sound_cosmic', 'sound_drops', 'sound_resonance']);

export function normalizeState(raw: unknown): LeTreeState | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<LeTreeState>;
  if (!Array.isArray(p.branches)) return null;

  const activeSoundscapeId =
    typeof p.activeSoundscapeId === 'string' && VALID_SOUNDSCAPES.has(p.activeSoundscapeId as SoundscapeId)
      ? (p.activeSoundscapeId as SoundscapeId)
      : 'sound_cosmic';
  const profileImage =
    typeof p.profileImage === 'string' &&
    p.profileImage.length <= 200_000 &&
    /^data:image\/(?:jpeg|png|webp);base64,/.test(p.profileImage)
      ? p.profileImage
      : null;
  const dailyGoal =
    p.dailyGoal &&
    typeof p.dailyGoal.dayKey === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.dailyGoal.dayKey) &&
    typeof p.dailyGoal.questId === 'string' &&
    p.dailyGoal.questId.length > 0
      ? { dayKey: p.dailyGoal.dayKey, questId: p.dailyGoal.questId }
      : null;
  const sessions = Array.isArray(p.sessions) ? p.sessions : [];
  const storedExperienceValue = p.experiencePoints;
  const hasStoredExperiencePoints =
    typeof storedExperienceValue === 'number' && Number.isFinite(storedExperienceValue);
  const storedExperiencePoints =
    hasStoredExperiencePoints
      ? Math.max(0, storedExperienceValue)
      : sessions.reduce(
          (sum, session) =>
            sum +
            (Math.max(0, Number(session.durationMinutes) || 0) / 60) * EXPERIENCE_PER_STUDY_HOUR,
          0,
        );
  const experiencePoints =
    storedExperiencePoints *
    (hasStoredExperiencePoints &&
    (typeof p.schemaVersion !== 'number' || p.schemaVersion < SCHEMA_VERSION)
      ? EXPERIENCE_PER_STUDY_HOUR
      : 1);
  const todayKey = getLocalDateKey();
  const lastDailyCheckDay =
    typeof p.lastDailyCheckDay === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.lastDailyCheckDay) &&
    p.lastDailyCheckDay <= todayKey
      ? p.lastDailyCheckDay
      : getPreviousLocalDateKey();

  return {
    schemaVersion: SCHEMA_VERSION,
    language: p.language === 'pl' ? 'pl' : 'en',
    activeBiomeId: isValidBiomeId(p.activeBiomeId) ? p.activeBiomeId : 'biome_violet',
    activeSoundscapeId,
    soundEnabled: Boolean(p.soundEnabled),
    profileImage,
    dailyGoal,
    experiencePoints,
    streakDays:
      typeof p.streakDays === 'number' && Number.isFinite(p.streakDays)
        ? Math.max(0, Math.floor(p.streakDays))
        : 0,
    missedDays:
      typeof p.missedDays === 'number' && Number.isFinite(p.missedDays)
        ? Math.max(0, Math.floor(p.missedDays))
        : 0,
    lastDailyCheckDay,
    sumSubBranches: p.sumSubBranches !== undefined ? Boolean(p.sumSubBranches) : true,
    branches: p.branches,
    sessions,
    fruits: Array.isArray(p.fruits) ? p.fruits : [],
    quests: Array.isArray(p.quests) ? p.quests : [],
    cosmetics:
      Array.isArray(p.cosmetics) && p.cosmetics.length > 0
        ? p.cosmetics
        : DEFAULT_COSMETICS.map((c) => ({ ...c })),
  };
}

export function loadState(): LeTreeState {
  try {
    const raw = readRawStorage();
    if (!raw) return createDemoState();
    return normalizeState(JSON.parse(raw)) ?? createDemoState();
  } catch {
    return createDemoState();
  }
}

export function persistState(state: LeTreeState): void {
  try {
    writeRawStorage(JSON.stringify(state));
  } catch {
    // Ignore serialization errors
  }
}

export function exportStateJson(state: LeTreeState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'letree-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
