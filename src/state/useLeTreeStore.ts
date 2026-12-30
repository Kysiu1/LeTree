import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { BIOMES } from '../config/biomes';
import { audioEngine } from '../services/audio';
import { loadState, persistState } from '../services/storage';
import type { Fruit, Session } from '../types/domain';
import { isSameLocalDay } from '../utils/format';
import { domainReducer } from './domainReducer';

export interface TodaySegment {
  branchId: string;
  title: string;
  colorHex: string;
  minutes: number;
}

export function useLeTreeStore() {
  const [state, dispatch] = useReducer(domainReducer, undefined, loadState);
  const stateRef = useRef(state);
  const persistTimerRef = useRef<number | null>(null);
  stateRef.current = state;

  // Debounced persistence
  useEffect(() => {
    if (persistTimerRef.current !== null) window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      persistState(stateRef.current);
      persistTimerRef.current = null;
    }, 220);
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, [state]);

  // Flush pending state on tab close / hide
  useEffect(() => {
    const flush = () => persistState(stateRef.current);
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  // Sync biome CSS custom properties
  useEffect(() => {
    const b = BIOMES[state.activeBiomeId] ?? BIOMES.biome_violet;
    document.documentElement.style.setProperty('--accent', b.uiAccent);
    document.documentElement.style.setProperty('--accent-alt', b.uiAccentAlt);
    document.documentElement.style.setProperty('--bg-deep', b.bgTop);
  }, [state.activeBiomeId]);

  // Sync document language attribute
  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => audioEngine.stop();
  }, []);

  // Pre-indexed derived maps for O(1) lookups in both React UI and Canvas 2D renderer
  const derived = useMemo(() => {
    const branchById = new Map(state.branches.map((b) => [b.id, b]));
    const sessionsByBranch = new Map<string, Session[]>();
    const todayByBranch = new Map<string, number>();
    let todayTotalMinutes = 0;
    const now = new Date();

    for (const s of state.sessions) {
      const list = sessionsByBranch.get(s.branchId);
      if (list) list.push(s);
      else sessionsByBranch.set(s.branchId, [s]);

      if (isSameLocalDay(s.startedAt, now)) {
        const mins = Math.max(0, s.durationMinutes || 0);
        todayTotalMinutes += mins;
        todayByBranch.set(s.branchId, (todayByBranch.get(s.branchId) ?? 0) + mins);
      }
    }

    const todaySegments: TodaySegment[] = [];
    for (const [branchId, minutes] of todayByBranch) {
      const br = branchById.get(branchId);
      if (!br || minutes <= 0) continue;
      todaySegments.push({ branchId, title: br.title, colorHex: br.colorHex, minutes });
    }
    todaySegments.sort((a, b) => b.minutes - a.minutes);

    const readyFruitsByBranch = new Map<string, Fruit[]>();
    let readyFruitsCount = 0;
    const smallPool: Fruit[] = [];
    for (const f of state.fruits) {
      if (f.status === 'ready') {
        readyFruitsCount++;
        const list = readyFruitsByBranch.get(f.branchId);
        if (list) list.push(f);
        else readyFruitsByBranch.set(f.branchId, [f]);
      }
      if (f.tier === 'small' && (f.status === 'banked' || f.status === 'ready')) {
        smallPool.push(f);
      }
    }

    const activeQuestCountByBranch = new Map<string, number>();
    let activeQuestsCount = 0;
    for (const q of state.quests) {
      if (!q.completed) {
        activeQuestsCount++;
        activeQuestCountByBranch.set(q.branchId, (activeQuestCountByBranch.get(q.branchId) ?? 0) + 1);
      }
    }

    let totalMinutes = 0;
    for (const b of state.branches) totalMinutes += b.totalMinutes || 0;

    return {
      branchById,
      sessionsByBranch,
      readyFruitsByBranch,
      activeQuestCountByBranch,
      readyFruitsCount,
      activeQuestsCount,
      totalMinutes,
      smallPool,
      todayTotalMinutes,
      todaySegments,
    };
  }, [state.branches, state.sessions, state.fruits, state.quests]);

  const flushNow = useCallback(() => {
    persistState(stateRef.current);
  }, []);

  return { state, dispatch, derived, stateRef, flushNow };
}
