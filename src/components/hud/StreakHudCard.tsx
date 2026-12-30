import { memo } from 'react';
import type { Translations } from '../../i18n/translations';

interface StreakHudCardProps {
  t: Translations;
  streakDays: number;
}

export const StreakHudCard = memo(function StreakHudCard({ t, streakDays }: StreakHudCardProps) {
  return (
    <section className="hud-streak" aria-label={`${t.stats.streak}: ${streakDays}`}>
      <div className="hud-streak-display">
        <span aria-hidden="true">🔥</span>
        <span>{t.stats.streak}</span>
        <strong>{streakDays}</strong>
      </div>
    </section>
  );
});
