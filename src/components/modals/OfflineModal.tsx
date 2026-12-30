import { useState } from 'react';
import type { Translations } from '../../i18n/translations';
import type { Branch } from '../../types/domain';
import { ModalShell } from './ModalShell';

interface OfflineModalProps {
  t: Translations;
  branch: Branch;
  onClose: () => void;
  onSave: (branchId: string, minutes: number, note: string) => void;
}

export function OfflineModal({ t, branch, onClose, onSave }: OfflineModalProps) {
  const [minutes, setMinutes] = useState('25');
  const [note, setNote] = useState('');

  const handleSave = () => {
    const parsed = Math.max(1, Number(minutes) || 1);
    onSave(branch.id, parsed, note);
  };

  return (
    <ModalShell title={t.modals.offlineTitle} onClose={onClose}>
      <div className="muted">
        {branch.title} ({t.focus.hint})
      </div>
      <div>
        <label className="field-label" htmlFor="offMin">
          {t.modals.minutesLabel}
        </label>
        <input
          id="offMin"
          type="number"
          min={1}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          className="input"
        />
      </div>
      <div>
        <label className="field-label" htmlFor="offNote">
          {t.modals.noteOpt}
        </label>
        <textarea
          id="offNote"
          className="textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t.modals.notePh}
        />
      </div>
      <div className="grid-2">
        <button type="button" className="btn-secondary" onClick={onClose}>
          {t.modals.cancel}
        </button>
        <button type="button" className="btn-primary" onClick={handleSave}>
          {t.modals.save}
        </button>
      </div>
    </ModalShell>
  );
}
