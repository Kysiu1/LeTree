import { memo } from 'react';
import { PauseIcon, PlayIcon, StopIcon } from '../../config/icons';
import type { FocusState } from '../../hooks/useFocusTimer';
import type { Translations } from '../../i18n/translations';
import type { SessionMode } from '../../types/domain';
import { formatClock } from '../../utils/format';

interface FocusOverlayProps {
  t: Translations;
  focus: FocusState;
  branchTitle: string;
  onSetMode: (mode: SessionMode) => void;
  onTogglePause: () => void;
  onFinish: () => void;
}

export const FocusOverlay = memo(function FocusOverlay({
  t,
  focus,
  branchTitle,
  onSetMode,
  onTogglePause,
  onFinish,
}: FocusOverlayProps) {
  if (!focus.active) return null;

  const modes: ReadonlyArray<readonly [SessionMode, string]> = [
    ['pomodoro', t.focus.pomodoro],
    ['deep', t.focus.deep],
    ['stopwatch', t.focus.stopwatch],
  ];
  const phaseLimit =
    focus.mode === 'pomodoro' ? (focus.phase === 'focus' ? 25 : 5) * 60 :
      focus.mode === 'deep' ? (focus.phase === 'focus' ? 50 : 10) * 60 : 0;
  const displayedSeconds = phaseLimit > 0 ? phaseLimit - focus.phaseElapsedSec : focus.elapsedSec;

  return (
    <div className="focus-overlay">
      <div
        className="small"
        style={{ letterSpacing: '1.4px', textTransform: 'uppercase', color: 'var(--accent-alt)', fontWeight: 700 }}
      >
        {t.focus.eyebrow}
      </div>
      <h2 style={{ fontSize: '22px' }}>{branchTitle}</h2>
      <div className="flex-wrap" style={{ justifyContent: 'center' }}>
        {modes.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            className={`pill-btn ${focus.mode === mode ? 'active' : ''}`}
            onClick={() => onSetMode(mode)}
          >
            {label}
          </button>
        ))}
      </div>
      {phaseLimit > 0 && <div className="muted">{focus.phase === 'focus' ? t.focus.workPhase : t.focus.breakPhase}</div>}
      <div className="focus-clock">{formatClock(displayedSeconds)}</div>
      <div className="muted">{t.focus.hint}</div>
      <div className="row-start" style={{ gap: '12px' }}>
        <button type="button" className="btn-secondary" onClick={onTogglePause}>
          {focus.paused ? (
            <>
              <PlayIcon /> {t.focus.resume}
            </>
          ) : (
            <>
              <PauseIcon /> {t.focus.pause}
            </>
          )}
        </button>
        <button type="button" className="btn-primary" onClick={onFinish}>
          <StopIcon /> {t.focus.finish}
        </button>
      </div>
    </div>
  );
});
