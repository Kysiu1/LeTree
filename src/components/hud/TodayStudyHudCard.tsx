import { memo, useEffect, useState } from 'react';
import { TargetIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { TodaySegment } from '../../state/useLeTreeStore';
import type { Branch, Quest } from '../../types/domain';
import { formatShort } from '../../utils/format';
import { useDraggableHud } from '../../hooks/useDraggableHud';

interface TodayStudyHudCardProps {
  t: Translations;
  totalMinutes: number;
  segments: readonly TodaySegment[];
  dailyGoal: Quest | null;
  branches: readonly Branch[];
  onOpenDailyGoal: () => void;
  onOpenBranch: (branchId: string) => void;
  onStartSession: (branchId: string) => void;
}

export const TodayStudyHudCard = memo(function TodayStudyHudCard({
  t,
  totalMinutes,
  segments,
  dailyGoal,
  branches,
  onOpenDailyGoal,
  onOpenBranch,
  onStartSession,
}: TodayStudyHudCardProps) {
  const draggable = useDraggableHud('letree.hud.today.position');
  const [minimized, setMinimized] = useState(() => {
    try {
      return window.localStorage.getItem('letree.hud.today.minimized') === 'true';
    } catch {
      return false;
    }
  });
  const [sessionBranchId, setSessionBranchId] = useState(branches[0]?.id ?? '');
  useEffect(() => {
    if (!branches.some((branch) => branch.id === sessionBranchId)) {
      setSessionBranchId(branches[0]?.id ?? '');
    }
  }, [branches, sessionBranchId]);
  useEffect(() => {
    try {
      window.localStorage.setItem('letree.hud.today.minimized', String(minimized));
    } catch {
      // The panel remains usable when storage is unavailable.
    }
  }, [minimized]);
  useEffect(() => {
    const breakpoint = window.matchMedia('(max-width: 899px)');
    const collapseForSmallScreen = () => {
      if (breakpoint.matches) setMinimized(true);
    };
    collapseForSmallScreen();
    breakpoint.addEventListener('change', collapseForSmallScreen);
    return () => breakpoint.removeEventListener('change', collapseForSmallScreen);
  }, []);
  const goalProgress = dailyGoal && dailyGoal.targetMinutes > 0
    ? Math.min(100, Math.round((totalMinutes / dailyGoal.targetMinutes) * 100))
    : 0;

  return (
    <section
      ref={draggable.elementRef}
      style={draggable.style}
      {...draggable.dragProps}
      className={`hud-today ${minimized ? 'minimized' : ''}`}
      aria-label={t.hud.todayStudy}
    >
      <div className="today-header hud-drag-handle" {...draggable.dragHandleProps}>
        {minimized ? (
          <span className="today-title">
            {t.hud.todayStudy}: <span>+{formatShort(totalMinutes)}</span>
          </span>
        ) : <span aria-hidden="true" />}
        {!minimized && <div className="today-title">
          {t.hud.todayStudy}: <span>+{formatShort(totalMinutes)}</span>
        </div>}
        <button
          type="button"
          className="icon-btn hud-collapse-button"
          title={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-label={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-expanded={!minimized}
          aria-controls="today-study-content"
          onClick={() => setMinimized((value) => !value)}
        >
          {minimized ? '+' : '−'}
        </button>
      </div>

      {!minimized && <div id="today-study-content">
          {branches.length > 0 && (
            <div className="today-session-start">
              <select
                className="select"
                value={sessionBranchId}
                onChange={(event) => setSessionBranchId(event.target.value)}
                aria-label={t.focus.chooseBranch}
              >
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.title}</option>)}
              </select>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onStartSession(sessionBranchId)}
              >
                {t.focus.startSession}
              </button>
            </div>
          )}
          <div className="segmented-bar">
            {totalMinutes > 0 &&
              segments.map((seg) => (
                <div
                  key={seg.branchId}
                  style={{
                    width: `${(seg.minutes / totalMinutes) * 100}%`,
                    background: seg.colorHex,
                    transition: 'width 0.35s ease',
                  }}
                />
              ))}
          </div>

          {segments.length > 0 ? (
            <div className="today-chips">
              {segments.slice(0, 3).map((seg) => (
                <button
                  key={seg.branchId}
                  type="button"
                  className="today-chip"
                  onClick={() => onOpenBranch(seg.branchId)}
                >
                  <span className="dot" style={{ width: '7px', height: '7px', background: seg.colorHex }} />
                  <span>{seg.title}</span>
                  <span style={{ color: 'var(--text)', fontWeight: 600 }}>{formatShort(seg.minutes)}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="muted small">{t.hud.noStudyToday}</div>
          )}

        {dailyGoal ? (
          <div className="daily-goal-card">
            <div className="row daily-goal-header">
              <div className="daily-goal-name">
                <span className="muted small">{t.hud.dailyGoalLabel}</span>
                <strong title={dailyGoal.title}>{dailyGoal.title}</strong>
              </div>
              <button
                type="button"
                className="pill-btn daily-goal-change"
                onClick={onOpenDailyGoal}
              >
                {t.hud.dailyGoalChange}
              </button>
            </div>
            <div className="row daily-goal-progress-label">
              <span>{t.hud.dailyGoalProgress}</span>
              <strong>
                {formatShort(totalMinutes)} / {formatShort(dailyGoal.targetMinutes)}
              </strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={t.hud.dailyGoalLabel}
              aria-valuemin={0}
              aria-valuemax={dailyGoal.targetMinutes}
              aria-valuenow={Math.min(totalMinutes, dailyGoal.targetMinutes)}
            >
              <div
                className="progress-fill daily-goal-progress-fill"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="icon-btn daily-goal-trigger"
            title={t.hud.dailyGoalPlaceholder}
            aria-label={t.hud.dailyGoalPlaceholder}
            onClick={onOpenDailyGoal}
          >
            <TargetIcon width="16" height="16" />
          </button>
        )}
      </div>}
    </section>
  );
});

