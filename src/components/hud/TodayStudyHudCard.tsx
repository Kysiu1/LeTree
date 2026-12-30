import { memo, useState } from 'react';
import type { Translations } from '../../i18n/translations';
import type { TodaySegment } from '../../state/useLeTreeStore';
import type { Quest } from '../../types/domain';
import { formatShort } from '../../utils/format';

interface TodayStudyHudCardProps {
  t: Translations;
  totalMinutes: number;
  segments: readonly TodaySegment[];
  dailyGoal: Quest | null;
  onOpenDailyGoal: () => void;
  onOpenBranch: (branchId: string) => void;
}

export const TodayStudyHudCard = memo(function TodayStudyHudCard({
  t,
  totalMinutes,
  segments,
  dailyGoal,
  onOpenDailyGoal,
  onOpenBranch,
}: TodayStudyHudCardProps) {
  const [minimized, setMinimized] = useState(false);
  const goalProgress = dailyGoal && dailyGoal.targetMinutes > 0
    ? Math.min(100, Math.round((totalMinutes / dailyGoal.targetMinutes) * 100))
    : 0;

  return (
    <section className="hud-today" aria-label={t.hud.todayStudy}>
      <div className="today-header">
        <span aria-hidden="true" />
        <div className="today-title">
          {t.hud.todayStudy}: <span>+{formatShort(totalMinutes)}</span>
        </div>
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

      <div id="today-study-content" hidden={minimized}>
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
          <button type="button" className="placeholder-slot daily-goal-trigger" onClick={onOpenDailyGoal}>
            {t.hud.dailyGoalPlaceholder}
          </button>
        )}
      </div>
    </section>
  );
});

