import { useState } from 'react';
import type { Translations } from '../../i18n/translations';
import type { Branch, Quest, QuestPriority } from '../../types/domain';
import { ModalShell } from './ModalShell';

interface QuestModalProps {
  t: Translations;
  branches: readonly Branch[];
  presetBranchId: string | null;
  existingQuest: Quest | null;
  onClose: () => void;
  onSave: (payload: {
    existingId?: string;
    branchId: string;
    title: string;
    description: string;
    targetMinutes: number;
    bonusSparks: number;
    priority: QuestPriority;
    rewardLabel: string;
  }) => void;
}

export function QuestModal({
  t,
  branches,
  presetBranchId,
  existingQuest,
  onClose,
  onSave,
}: QuestModalProps) {
  const [branchId, setBranchId] = useState(
    existingQuest?.branchId ?? presetBranchId ?? branches[0]?.id ?? '',
  );
  const [title, setTitle] = useState(existingQuest?.title ?? '');
  const [description, setDescription] = useState(existingQuest?.description ?? '');
  const [targetMinutes, setTargetMinutes] = useState(String(existingQuest?.targetMinutes ?? 60));
  const [bonusSparks, setBonusSparks] = useState(String(existingQuest?.bonusSparks ?? 30));
  const [priority, setPriority] = useState<QuestPriority>(existingQuest?.priority ?? 'medium');
  const [rewardLabel, setRewardLabel] = useState(existingQuest?.rewardLabel ?? '');

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed || !branchId) return;
    onSave({
      existingId: existingQuest?.id,
      branchId,
      title: trimmed,
      description: description.trim(),
      targetMinutes: Math.max(0, Number(targetMinutes) || 0),
      bonusSparks: Math.max(0, Math.min(180, Number(bonusSparks) || 0)),
      priority,
      rewardLabel: rewardLabel.trim(),
    });
  };

  return (
    <ModalShell title={existingQuest ? t.modals.questEdit : t.modals.questNew} onClose={onClose}>
      <div>
        <label className="field-label" htmlFor="qBr">
          {t.modals.branchLabel}
        </label>
        <select id="qBr" className="select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="field-label" htmlFor="qTitle">
          {t.modals.questTitle}
        </label>
        <input
          id="qTitle"
          className="input"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.modals.questTitlePh}
        />
      </div>
      <div>
        <label className="field-label" htmlFor="qDesc">
          {t.modals.descOpt}
        </label>
        <textarea
          id="qDesc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.modals.questDescPh}
        />
      </div>
      <div className="grid-2">
        <div>
          <label className="field-label" htmlFor="qTarget">
            {t.modals.targetMin}
          </label>
          <input
            id="qTarget"
            type="number"
            min={0}
            value={targetMinutes}
            onChange={(e) => setTargetMinutes(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="qBonus">
            {t.modals.bonusSparks}
          </label>
          <input
            id="qBonus"
            type="number"
            min={0}
            max={180}
            value={bonusSparks}
            onChange={(e) => setBonusSparks(e.target.value)}
            className="input"
          />
        </div>
      </div>
      <div className="grid-2">
        <div>
          <label className="field-label" htmlFor="qPrio">
            {t.modals.priority}
          </label>
          <select
            id="qPrio"
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value as QuestPriority)}
          >
            <option value="easy">{t.quests.prioEasy}</option>
            <option value="medium">{t.quests.prioMedium}</option>
            <option value="main">{t.quests.prioMain}</option>
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="qRew">
            {t.modals.rewardOpt}
          </label>
          <input
            id="qRew"
            className="input"
            value={rewardLabel}
            onChange={(e) => setRewardLabel(e.target.value)}
            placeholder={t.modals.rewardPh}
          />
        </div>
      </div>
      <div className="grid-2">
        <button type="button" className="btn-secondary" onClick={onClose}>
          {t.modals.cancel}
        </button>
        <button type="button" className="btn-primary" onClick={handleSave}>
          {existingQuest ? t.modals.saveChanges : t.modals.addQuest}
        </button>
      </div>
    </ModalShell>
  );
}
