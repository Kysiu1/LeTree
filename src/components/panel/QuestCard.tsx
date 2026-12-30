import { memo } from 'react';
import { CheckIcon, TrashIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Quest } from '../../types/domain';
import { formatShort } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';

interface QuestCardProps {
  t: Translations;
  quest: Quest;
  branch?: Branch;
  showBranchName: boolean;
  onToggleComplete: (questId: string) => void;
  onShowBranch: (branchId: string) => void;
  onEdit: (quest: Quest) => void;
  onDelete: (questId: string) => void;
}

const PRIO_BADGE = {
  main: 'badge-gold',
  easy: 'badge-active',
  medium: 'badge-quest',
} as const;

export const QuestCard = memo(function QuestCard({
  t,
  quest,
  branch,
  showBranchName,
  onToggleComplete,
  onShowBranch,
  onEdit,
  onDelete,
}: QuestCardProps) {
  const pct =
    quest.targetMinutes > 0
      ? Math.min(100, Math.round((quest.progressMinutes / quest.targetMinutes) * 100))
      : 0;
  const ready =
    quest.targetMinutes > 0 && quest.progressMinutes >= quest.targetMinutes && !quest.completed;
  const prioLabel =
    quest.priority === 'main'
      ? t.quests.prioMain
      : quest.priority === 'easy'
        ? t.quests.prioEasy
        : t.quests.prioMedium;

  return (
    <div className={`card quest-item prio-${quest.priority} ${quest.completed ? 'done' : ''}`}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: quest.completed ? 'line-through' : undefined,
            }}
          >
            {quest.title}
          </div>
          {showBranchName && branch && (
            <div className="small" style={{ color: branch.colorHex, marginTop: '2px' }}>
              ● {branch.title}
            </div>
          )}
        </div>
        <span className={`badge ${PRIO_BADGE[quest.priority]}`}>{prioLabel}</span>
      </div>

      {quest.description && (
        <p className="muted" style={{ marginTop: '5px' }}>
          {quest.description}
        </p>
      )}

      {quest.targetMinutes > 0 && (
        <div style={{ marginTop: '8px' }}>
          <div className="row small muted" style={{ marginBottom: '3px' }}>
            <span>
              {t.quests.progress}: {formatShort(quest.progressMinutes)} / {formatShort(quest.targetMinutes)}
            </span>
            <span style={ready ? { color: 'var(--gold)', fontWeight: 700 } : undefined}>
              {ready ? t.hud.ready : `${pct}%`}
            </span>
          </div>
          <ProgressBar
            percent={pct}
            color={ready ? 'var(--gold)' : 'linear-gradient(90deg, var(--accent-alt), var(--accent))'}
          />
        </div>
      )}

      {(quest.bonusSparks > 0 || quest.rewardLabel) && (
        <div className="flex-wrap" style={{ marginTop: '8px', alignItems: 'center' }}>
          {quest.bonusSparks > 0 && (
            <span className="badge badge-gold">
              +{quest.bonusSparks} {t.stats.sparks}
            </span>
          )}
          {quest.rewardLabel && <span className="badge badge-epoch">{quest.rewardLabel}</span>}
        </div>
      )}

      <div className="row" style={{ marginTop: '9px' }}>
        <button
          type="button"
          className={quest.completed ? 'btn-secondary' : 'btn-primary'}
          style={{ padding: '6px 10px', fontSize: '11.5px' }}
          onClick={() => onToggleComplete(quest.id)}
        >
          <CheckIcon /> {quest.completed ? t.quests.restore : t.quests.complete}
        </button>
        <div className="row-start">
          {showBranchName && (
            <button type="button" className="pill-btn" onClick={() => onShowBranch(quest.branchId)}>
              {t.quests.show}
            </button>
          )}
          <button type="button" className="pill-btn" onClick={() => onEdit(quest)}>
            {t.quests.edit}
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ color: 'var(--danger)' }}
            title={t.quests.delete}
            aria-label={t.quests.delete}
            onClick={() => onDelete(quest.id)}
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </div>
  );
});
