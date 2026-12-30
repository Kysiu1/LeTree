import { useState } from 'react';
import type { Translations } from '../../i18n/translations';
import type { Branch, Fruit } from '../../types/domain';
import { ModalShell } from './ModalShell';

interface SummaryModalProps {
  t: Translations;
  branch: Branch;
  minutes: number;
  newFruits: readonly Fruit[];
  onClose: () => void;
  onSave: (branchId: string, note: string, nextStep: string) => void;
}

export function SummaryModal({ t, branch, minutes, newFruits, onClose, onSave }: SummaryModalProps) {
  const [note, setNote] = useState('');
  const [nextStep, setNextStep] = useState(branch.nextStepNote || '');

  return (
    <ModalShell onClose={onClose}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ color: 'var(--gold)', fontSize: '13px', fontWeight: 700 }}>
          {t.modals.summaryTitle}
        </div>
        <h2 style={{ fontSize: '20px', margin: '4px 0' }}>
          +{minutes} {t.stats.sparks}
        </h2>
        <div className="muted">{branch.title}</div>
      </div>
      {newFruits.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--gold)' }}>
          <div className="small" style={{ color: 'var(--gold)', fontWeight: 700 }}>
            {t.modals.fruitRipened}
          </div>
          {newFruits.map((f) => (
            <div key={f.id}>{f.label}</div>
          ))}
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="sumNote">
          {t.modals.whatLearned}
        </label>
        <textarea
          id="sumNote"
          className="textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t.modals.whatLearnedPh}
        />
      </div>
      <div>
        <label className="field-label" htmlFor="sumNext">
          {t.modals.nextStepFuture}
        </label>
        <input
          id="sumNext"
          className="input"
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
        />
      </div>
      <div className="grid-2">
        <button type="button" className="btn-secondary" onClick={onClose}>
          {t.modals.skip}
        </button>
        <button type="button" className="btn-primary" onClick={() => onSave(branch.id, note.trim(), nextStep.trim())}>
          {t.modals.saveNote}
        </button>
      </div>
    </ModalShell>
  );
}
