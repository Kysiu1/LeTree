import { DEFAULT_COSMETICS, isValidBiomeId } from '../config/biomes';
import { LEGACY_KEYS, SCHEMA_VERSION, STORAGE_KEY } from '../config/constants';
import type { LeTreeState, SoundscapeId } from '../types/domain';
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

  return {
    schemaVersion: SCHEMA_VERSION,
    language: p.language === 'en' ? 'en' : 'pl',
    activeBiomeId: isValidBiomeId(p.activeBiomeId) ? p.activeBiomeId : 'biome_violet',
    activeSoundscapeId,
    soundEnabled: Boolean(p.soundEnabled),
    sumSubBranches: p.sumSubBranches !== undefined ? Boolean(p.sumSubBranches) : true,
    branches: p.branches,
    sessions: Array.isArray(p.sessions) ? p.sessions : [],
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
