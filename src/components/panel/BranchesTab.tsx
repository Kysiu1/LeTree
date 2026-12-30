import { memo, useMemo } from 'react';
import { PlusIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Fruit, Quest } from '../../types/domain';
import { getEffectiveMinutes, isBranchDormant } from '../../utils/branchMetrics';
import { formatShort } from '../../utils/format';

interface BranchesTabProps {
  t: Translations;
  branches: readonly Branch[];
  fruits: readonly Fruit[];
  quests: readonly Quest[];
  sumSubBranches: boolean;
  onAddBranch: () => void;
  onOpenBranch: (branchId: string) => void;
}

export const BranchesTab = memo(function BranchesTab({
  t,
  branches,
  fruits,
  quests,
  sumSubBranches,
  onAddBranch,
  onOpenBranch,
}: BranchesTabProps) {
  const rows = useMemo(() => {
    const subCounts = new Map<string, number>();
    const mains: Branch[] = [];
    for (const b of branches) {
      if (b.parentId === null) mains.push(b);
      else subCounts.set(b.parentId, (subCounts.get(b.parentId) ?? 0) + 1);
    }

    const qCounts = new Map<string, number>();
    for (const q of quests) {
      if (!q.completed) qCounts.set(q.branchId, (qCounts.get(q.branchId) ?? 0) + 1);
    }

    const fCounts = new Map<string, number>();
    for (const f of fruits) {
      if (f.status === 'ready') fCounts.set(f.branchId, (fCounts.get(f.branchId) ?? 0) + 1);
    }

    return mains.map((br) => ({
      branch: br,
      eff: getEffectiveMinutes(br, branches, sumSubBranches),
      dormant: isBranchDormant(br, branches, sumSubBranches),
      qCount: qCounts.get(br.id) ?? 0,
      fCount: fCounts.get(br.id) ?? 0,
      subCount: subCounts.get(br.id) ?? 0,
    }));
  }, [branches, fruits, quests, sumSubBranches]);

  return (
    <>
      <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onAddBranch}>
        <PlusIcon /> {t.branches.addMain}
      </button>

      {rows.length === 0 ? (
        <div className="muted" style={{ textAlign: 'center', padding: '20px 0' }}>
          {t.branches.empty}
        </div>
      ) : (
        rows.map(({ branch, eff, dormant, qCount, fCount, subCount }) => (
          <button
            key={branch.id}
            type="button"
            className="card card-click"
            onClick={() => onOpenBranch(branch.id)}
          >
            <div className="row">
              <div className="row-start">
                <span className="dot" style={{ background: branch.colorHex }} />
                <strong>{branch.title}</strong>
              </div>
              <span className={`badge ${dormant ? 'badge-dormant' : 'badge-active'}`}>
                {dormant ? t.branches.dormant : formatShort(eff)}
              </span>
            </div>
            {(fCount > 0 || qCount > 0 || subCount > 0) && (
              <div className="flex-wrap" style={{ marginTop: '6px' }}>
                {fCount > 0 && (
                  <span className="badge badge-gold">
                    {fCount} {t.branches.readyFruit}
                  </span>
                )}
                {qCount > 0 && (
                  <span className="badge badge-quest">
                    {qCount} {t.branches.quest}
                  </span>
                )}
                {subCount > 0 && (
                  <span className="muted small">
                    {subCount} {t.branches.subShort}
                  </span>
                )}
              </div>
            )}
          </button>
        ))
      )}
    </>
  );
});
