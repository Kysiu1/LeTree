import type { Translations } from '../../i18n/translations';
import { ModalShell } from './ModalShell';

interface DailyGoalModalProps {
  t: Translations;
  hasRandomQuest: boolean;
  onClose: () => void;
  onCreateQuest: () => void;
  onRandomQuest: () => void;
}

export function DailyGoalModal({
  t,
  hasRandomQuest,
  onClose,
  onCreateQuest,
  onRandomQuest,
}: DailyGoalModalProps) {
  return (
    <ModalShell title={t.hud.dailyGoalTitle} onClose={onClose}>
      <p className="muted">{t.hud.dailyGoalChoose}</p>
      <button type="button" className="btn-primary" onClick={onCreateQuest}>
        {t.hud.dailyGoalCreate}
      </button>
      <button
        type="button"
        className="btn-secondary"
        disabled={!hasRandomQuest}
        onClick={onRandomQuest}
      >
        {t.hud.dailyGoalRandom}
      </button>
      {!hasRandomQuest && <p className="muted small">{t.hud.dailyGoalNoRandom}</p>}
      <button type="button" className="btn-secondary" onClick={onClose}>
        {t.modals.cancel}
      </button>
    </ModalShell>
  );
}
