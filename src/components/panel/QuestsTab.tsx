import { memo, useMemo } from 'react';
import { PlusIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Quest, QuestFilter } from '../../types/domain';
import { QuestCard } from './QuestCard';

interface QuestsTabProps {
  t: Translations;
  branches: readonly Branch[];
  branchById: Map<string, Branch>;
  quests: readonly Quest[];
  filter: QuestFilter;
  branchFilter: string;
  onSetFilter: (f: QuestFilter) => void;
  onSetBranchFilter: (branchId: string) => void;
  onAddQuest: (presetBranchId: string | null) => void;
  onEditQuest: (quest: Quest) => void;
  onToggleQuest: (questId: string) => void;
  onDeleteQuest: (questId: string) => void;
  onShowBranch: (branchId: string) => void;
}

export const QuestsTab = memo(function QuestsTab({
  t,
  branches,
  branchById,
  quests,
  filter,
  branchFilter,
  onSetFilter,
  onSetBranchFilter,
  onAddQuest,
  onEditQuest,
  onToggleQuest,
  onDeleteQuest,
  onShowBranch,
}: QuestsTabProps) {
  const filters: ReadonlyArray<readonly [QuestFilter, string]> = [
    ['active', t.quests.filterActive],
    ['done', t.quests.filterDone],
    ['all', t.quests.filterAll],
  ];

  const filtered = useMemo(() => {
    return quests.filter((q) => {
      if (filter === 'active' && q.completed) return false;
      if (filter === 'done' && !q.completed) return false;
      if (branchFilter !== 'all' && q.branchId !== branchFilter) return false;
      return true;
    });
  }, [quests, filter, branchFilter]);

  return (
    <>
      <button
        type="button"
        className="btn-primary"
        style={{ width: '100%' }}
        onClick={() => onAddQuest(branchFilter === 'all' ? null : branchFilter)}
      >
        <PlusIcon /> {t.quests.addNew}
      </button>

      <div className="sub-tabs">
        {filters.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`sub-tab ${filter === key ? 'active' : ''}`}
            onClick={() => onSetFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <select className="select" value={branchFilter} onChange={(e) => onSetBranchFilter(e.target.value)}>
        <option value="all">{t.quests.allBranches}</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.title}
          </option>
        ))}
      </select>

      <div className="stack-md">
        {filtered.length > 0 ? (
          filtered.map((q) => (
            <QuestCard
              key={q.id}
              t={t}
              quest={q}
              branch={branchById.get(q.branchId)}
              showBranchName
              onToggleComplete={onToggleQuest}
              onShowBranch={onShowBranch}
              onEdit={onEditQuest}
              onDelete={onDeleteQuest}
            />
          ))
        ) : (
          <div className="muted" style={{ textAlign: 'center', padding: '18px 0' }}>
            {t.quests.empty}
          </div>
        )}
      </div>
    </>
  );
});
