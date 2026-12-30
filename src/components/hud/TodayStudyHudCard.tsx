import { memo } from 'react';
import type { Translations } from '../../i18n/translations';
import type { TodaySegment } from '../../state/useLeTreeStore';
import { formatShort } from '../../utils/format';

interface TodayStudyHudCardProps {
  t: Translations;
  totalMinutes: number;
  segments: readonly TodaySegment[];
  onOpenBranch: (branchId: string) => void;
}

export const TodayStudyHudCard = memo(function TodayStudyHudCard({
  t,
  totalMinutes,
  segments,
  onOpenBranch,
}: TodayStudyHudCardProps) {
  return (
    <section className="hud-today" aria-label={t.hud.todayStudy}>
      <div className="today-title">
        {t.hud.todayStudy}: <span>+{formatShort(totalMinutes)}</span>
      </div>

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

      <div className="placeholder-slot">{t.hud.dailyGoalPlaceholder}</div>
    </section>
  );
});

