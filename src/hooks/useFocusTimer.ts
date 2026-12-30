import { useCallback, useEffect, useRef, useState } from 'react';
import type { SessionMode } from '../types/domain';

export interface FocusState {
  active: boolean;
  branchId: string | null;
  mode: SessionMode;
  paused: boolean;
  elapsedSec: number;
  phaseElapsedSec: number;
  phase: 'focus' | 'break';
}

const INITIAL_FOCUS: FocusState = {
  active: false,
  branchId: null,
  mode: 'pomodoro',
  paused: false,
  elapsedSec: 0,
  phaseElapsedSec: 0,
  phase: 'focus',
};

export function useFocusTimer() {
  const [focus, setFocus] = useState<FocusState>(INITIAL_FOCUS);
  const focusRef = useRef(focus);
  focusRef.current = focus;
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
        setFocus((prev) => {
          if (!prev.active || prev.paused) return prev;
          if (prev.mode === 'stopwatch' || prev.mode === 'manual') {
            return { ...prev, elapsedSec: prev.elapsedSec + 1 };
          }
          const phaseLimit =
            prev.phase === 'focus'
              ? prev.mode === 'pomodoro' ? 25 * 60 : 50 * 60
              : prev.mode === 'pomodoro' ? 5 * 60 : 10 * 60;
          const phaseElapsedSec = prev.phaseElapsedSec + 1;
          if (phaseElapsedSec >= phaseLimit) {
            return {
              ...prev,
              elapsedSec: prev.phase === 'focus' ? prev.elapsedSec + 1 : prev.elapsedSec,
              phase: prev.phase === 'focus' ? 'break' : 'focus',
              phaseElapsedSec: 0,
            };
          }
          return {
            ...prev,
            elapsedSec: prev.phase === 'focus' ? prev.elapsedSec + 1 : prev.elapsedSec,
            phaseElapsedSec,
          };
        });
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
      phaseElapsedSec: 0,
      phase: 'focus',
    }));
  }, []);

  const setMode = useCallback((mode: SessionMode) => {
    setFocus((prev) => ({ ...prev, mode, phase: 'focus', phaseElapsedSec: 0 }));
  }, []);

  const togglePause = useCallback(() => {
    setFocus((prev) => ({ ...prev, paused: !prev.paused }));
  }, []);

  const stop = useCallback((): { branchId: string; minutes: number; mode: SessionMode } | null => {
    clearTimer();
    const current = focusRef.current;
    focusRef.current = { ...INITIAL_FOCUS, mode: current.mode };
    setFocus(focusRef.current);
    if (!current.branchId) return null;
    return {
      branchId: current.branchId,
      minutes: Math.max(1, Math.round(current.elapsedSec / 60)),
      mode: current.mode,
    };
  }, [clearTimer]);

  return { focus, start, setMode, togglePause, stop };
}
