import { memo, useMemo } from 'react';
import type { Translations } from '../../i18n/translations';
import type { Quest, Session } from '../../types/domain';
import { getLocalDateKey } from '../../utils/format';
import { useDraggableHud } from '../../hooks/useDraggableHud';

interface StreakHudCardProps {
  t: Translations;
  streakDays: number;
  sessions: readonly Session[];
  quests: readonly Quest[];
}

export const StreakHudCard = memo(function StreakHudCard({ t, streakDays, sessions, quests }: StreakHudCardProps) {
  const draggable = useDraggableHud('letree.hud.streak.position');
  const recentDays = useMemo(() => {
    const activeDates = new Set<string>();
    for (const session of sessions) {
      if (session.durationMinutes > 0) activeDates.add(getLocalDateKey(new Date(session.startedAt)));
    }
    for (const quest of quests) {
      if (quest.completedAt) activeDates.add(getLocalDateKey(new Date(quest.completedAt)));
    }
    const todayKey = getLocalDateKey();
    return {
      todayActive: activeDates.has(todayKey),
      days: Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        const key = getLocalDateKey(date);
        return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), active: activeDates.has(key) };
      }),
    };
  }, [sessions, quests]);

  return (
    <section
      ref={draggable.elementRef}
      style={draggable.style}
      {...draggable.dragProps}
      className="hud-streak"
      aria-label={`${t.stats.streak}: ${streakDays}`}
      tabIndex={0}
    >
      <div className="hud-streak-display hud-drag-handle" {...draggable.dragHandleProps}>
        <span aria-hidden="true">🔥</span>
        <span>{t.stats.streak}</span>
        <strong>{streakDays}</strong>
      </div>
      <div className="streak-popover">
        <div className="streak-popover-title">{t.stats.streakDays(streakDays)}</div>
        <div className="streak-week">
          {recentDays.days.map((day) => (
            <div key={day.key} className="streak-day">
              <span>{day.label}</span>
              <i className={day.active ? 'active' : ''} />
            </div>
          ))}
        </div>
        <div className="small muted">{t.hud.streakMinutesHint(recentDays.todayActive ? 0 : 1)}</div>
      </div>
    </section>
  );
});
