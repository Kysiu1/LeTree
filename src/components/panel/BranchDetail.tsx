import { memo, useMemo } from 'react';
import { FRUIT_COLORS, FRUIT_THRESHOLDS, FRUIT_TIERS } from '../../config/constants';
import { BackIcon, ClockIcon, LinkIcon, PlayIcon, PlusIcon, TrashIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Language, PlannedRewards, Quest, Session } from '../../types/domain';
import { getEffectiveMinutes, getEpochInfo, isBranchDormant } from '../../utils/branchMetrics';
import { formatDurationSparks, formatLocaleDate, formatShort, getDaysInactive } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';
import { QuestCard } from './QuestCard';

interface BranchDetailProps {
  t: Translations;
  language: Language;
  branch: Branch;
  allBranches: readonly Branch[];
  quests: readonly Quest[];
  sessions: readonly Session[];
  sumSubBranches: boolean;
  onBack: () => void;
  onUpdateNextStep: (branchId: string, value: string) => void;
  onStartFocus: (branchId: string) => void;
  onOpenOffline: (branchId: string) => void;
  onAddQuest: (branchId: string) => void;
  onEditQuest: (quest: Quest) => void;
  onToggleQuest: (questId: string) => void;
  onDeleteQuest: (questId: string) => void;
  onAddSubBranch: (parentId: string) => void;
  onOpenBranch: (branchId: string) => void;
  onToggleSynergy: (branchId: string, otherId: string) => void;
  onUpdatePlannedReward: (branchId: string, tier: keyof PlannedRewards, value: string) => void;
  onDeleteBranch: (branchId: string) => void;
}

export const BranchDetail = memo(function BranchDetail({
  t,
  language,
  branch,
  allBranches,
  quests,
  sessions,
  sumSubBranches,
  onBack,
  onUpdateNextStep,
  onStartFocus,
  onOpenOffline,
  onAddQuest,
  onEditQuest,
  onToggleQuest,
  onDeleteQuest,
  onAddSubBranch,
  onOpenBranch,
  onToggleSynergy,
  onUpdatePlannedReward,
  onDeleteBranch,
}: BranchDetailProps) {
  const { eff, dormant, daysOff, epoch, subs, others, brQuests, activeQCount, brSessions } = useMemo(() => {
    const minutes = getEffectiveMinutes(branch, allBranches, sumSubBranches);
    return {
      eff: minutes,
      dormant: isBranchDormant(branch, allBranches, sumSubBranches),
      daysOff: getDaysInactive(branch.lastSessionAt),
      epoch: getEpochInfo(minutes),
      subs: allBranches.filter((b) => b.parentId === branch.id),
      others: allBranches.filter((b) => b.parentId === null && b.id !== branch.id),
      brQuests: quests.filter((q) => q.branchId === branch.id),
      activeQCount: quests.filter((q) => q.branchId === branch.id && !q.completed).length,
      brSessions: sessions.filter((s) => s.branchId === branch.id).slice(0, 6),
    };
  }, [branch, allBranches, quests, sessions, sumSubBranches]);

  return (
    <>
      <button
        type="button"
        className="pill-btn"
        style={{ alignSelf: 'flex-start', marginBottom: '2px' }}
        onClick={onBack}
      >
        <BackIcon /> {t.branches.backAll}
      </button>

      <div className="card">
        <div className="row">
          <div className="row-start">
            <span className="dot" style={{ background: branch.colorHex }} />
            <h2 style={{ fontSize: '18px' }}>{branch.title}</h2>
          </div>
          <span className={`badge ${dormant ? 'badge-dormant' : 'badge-active'}`}>
            {dormant ? `${t.branches.dormant} · ${daysOff}d` : t.branches.active}
          </span>
        </div>
        <div className="muted" style={{ marginTop: '4px' }}>
          {t.epochs[epoch.labelKey]} · {formatDurationSparks(eff, t.stats.sparks)}
        </div>
        <div style={{ marginTop: '10px' }}>
          <label
            className="field-label"
            htmlFor="brNextInput"
            style={{ color: 'var(--accent-alt)', fontWeight: 700 }}
          >
            {t.branches.nextStep}
          </label>
          <input
            id="brNextInput"
            className="input"
            value={branch.nextStepNote || ''}
            onChange={(e) => onUpdateNextStep(branch.id, e.target.value)}
            placeholder={t.branches.nextStepPh}
          />
        </div>
        <div className="grid-2" style={{ marginTop: '10px' }}>
          <button type="button" className="btn-primary" onClick={() => onStartFocus(branch.id)}>
            <PlayIcon /> {t.branches.startSession}
          </button>
          <button type="button" className="btn-secondary" onClick={() => onOpenOffline(branch.id)}>
            <ClockIcon /> {t.branches.offline}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-title">{t.branches.fruitProgress}</div>
        {FRUIT_TIERS.map((tier) => {
          const step = FRUIT_THRESHOLDS[tier];
          const pct = ((eff % step) / step) * 100;
          return (
            <div key={tier} style={{ marginBottom: '7px' }}>
              <div className="row small" style={{ marginBottom: '3px' }}>
                <span>{t.fruits[tier]}</span>
                <span className="muted">{Math.round(pct)}%</span>
              </div>
              <ProgressBar percent={pct} color={FRUIT_COLORS[tier]} />
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="row" style={{ marginBottom: '6px' }}>
          <div className="section-title" style={{ margin: 0 }}>
            {t.branches.branchQuests} ({activeQCount} {t.branches.activeShort})
          </div>
          <button
            type="button"
            className="pill-btn"
            style={{ color: 'var(--accent-alt)' }}
            onClick={() => onAddQuest(branch.id)}
          >
            <PlusIcon /> {t.branches.addQuest}
          </button>
        </div>
        <div className="stack-md">
          {brQuests.length > 0 ? (
            brQuests.map((q) => (
              <QuestCard
                key={q.id}
                t={t}
                quest={q}
                showBranchName={false}
                onToggleComplete={onToggleQuest}
                onShowBranch={onOpenBranch}
                onEdit={onEditQuest}
                onDelete={onDeleteQuest}
              />
            ))
          ) : (
            <div className="muted">{t.branches.noQuests}</div>
          )}
        </div>
      </div>

      {branch.parentId === null && (
        <>
          <div className="card">
            <div className="row" style={{ marginBottom: '6px' }}>
              <div className="section-title" style={{ margin: 0 }}>
                {t.branches.subBranches} ({subs.length})
              </div>
              <button
                type="button"
                className="pill-btn"
                style={{ color: 'var(--accent-alt)' }}
                onClick={() => onAddSubBranch(branch.id)}
              >
                <PlusIcon /> {t.branches.addSub}
              </button>
            </div>
            <div className="stack-sm">
              {subs.length > 0 ? (
                subs.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="row card card-click"
                    style={{ padding: '8px 10px' }}
                    onClick={() => onOpenBranch(s.id)}
                  >
                    <span className="row-start">
                      <span className="dot" style={{ background: s.colorHex }} />
                      {s.title}
                    </span>
                    <span className="muted">{formatShort(s.totalMinutes)}</span>
                  </button>
                ))
              ) : (
                <div className="muted">{t.branches.noSubs}</div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="section-title">{t.branches.synergy}</div>
            <div className="flex-wrap">
              {others.length > 0 ? (
                others.map((o) => {
                  const on = (branch.synergyIds ?? []).includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      className={`pill-btn ${on ? 'active' : ''}`}
                      onClick={() => onToggleSynergy(branch.id, o.id)}
                    >
                      <LinkIcon /> {o.title}
                    </button>
                  );
                })
              ) : (
                <div className="muted">{t.branches.noSynergy}</div>
              )}
            </div>
          </div>
        </>
      )}

      <div className="card">
        <div className="section-title">{t.branches.plannedRewards}</div>
        <div className="stack-sm">
          {FRUIT_TIERS.map((tier) => (
            <input
              key={tier}
              className="input"
              value={branch.plannedRewards?.[tier] ?? ''}
              onChange={(e) => onUpdatePlannedReward(branch.id, tier, e.target.value)}
              placeholder={`${t.fruits[tier]}...`}
            />
          ))}
        </div>
      </div>

      <div className="card">
        <div className="section-title">{t.branches.timeRings}</div>
        <div className="stack-sm">
          {brSessions.length > 0 ? (
            brSessions.map((s) => (
              <div key={s.id} className="session-item">
                <div className="row small muted">
                  <span>
                    {formatLocaleDate(s.startedAt, language)} · {s.mode}
                  </span>
                  <span>{formatShort(s.durationMinutes)}</span>
                </div>
                <div style={{ fontSize: '12.5px', marginTop: '2px' }}>
                  {s.note || t.branches.sessionFallback}
                </div>
              </div>
            ))
          ) : (
            <div className="muted">{t.branches.noSessions}</div>
          )}
        </div>
      </div>

      <button type="button" className="btn-danger" onClick={() => onDeleteBranch(branch.id)}>
        <TrashIcon /> {t.branches.deleteBranch}
      </button>
    </>
  );
});
