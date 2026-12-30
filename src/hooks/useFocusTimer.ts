import { useCallback, useEffect, useRef, useState } from 'react';
import type { SessionMode } from '../types/domain';

export interface FocusState {
  active: boolean;
  branchId: string | null;
  mode: SessionMode;
  paused: boolean;
  elapsedSec: number;
}

const INITIAL_FOCUS: FocusState = {
  active: false,
  branchId: null,
  mode: 'pomodoro',
  paused: false,
  elapsedSec: 0,
};

export function useFocusTimer() {
  const [focus, setFocus] = useState<FocusState>(INITIAL_FOCUS);
  const intervalRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (focus.active && !focus.paused) {
      clearTimer();
      intervalRef.current = window.setInterval(() => {
        setFocus((prev) =>
          prev.active && !prev.paused ? { ...prev, elapsedSec: prev.elapsedSec + 1 } : prev,
        );
      }, 1000);
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [focus.active, focus.paused, clearTimer]);

  const start = useCallback((branchId: string) => {
    setFocus((prev) => ({
      active: true,
      branchId,
      mode: prev.mode === 'manual' ? 'pomodoro' : prev.mode,
      paused: false,
      elapsedSec: 0,
    }));
  }, []);

  const setMode = useCallback((mode: SessionMode) => {
    setFocus((prev) => ({ ...prev, mode }));
  }, []);

  const togglePause = useCallback(() => {
    setFocus((prev) => ({ ...prev, paused: !prev.paused }));
  }, []);

  const stop = useCallback((): { branchId: string; minutes: number; mode: SessionMode } | null => {
    clearTimer();
    let result: { branchId: string; minutes: number; mode: SessionMode } | null = null;
    setFocus((prev) => {
      if (prev.branchId) {
        result = {
          branchId: prev.branchId,
          minutes: Math.max(1, Math.round(prev.elapsedSec / 60)),
          mode: prev.mode,
        };
      }
      return { ...prev, active: false, paused: false, elapsedSec: 0 };
    });
    return result;
  }, [clearTimer]);

  return { focus, start, setMode, togglePause, stop };
}
