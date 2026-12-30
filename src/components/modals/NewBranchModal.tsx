import { useState } from 'react';
import { BRANCH_COLORS } from '../../config/constants';
import type { Translations } from '../../i18n/translations';
import { ModalShell } from './ModalShell';

interface NewBranchModalProps {
  t: Translations;
  parentId: string | null;
  onClose: () => void;
  onCreate: (payload: { parentId: string | null; title: string; description: string; colorHex: string }) => void;
}

export function NewBranchModal({ t, parentId, onClose, onCreate }: NewBranchModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [colorHex, setColorHex] = useState<string>(BRANCH_COLORS[0]);

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onCreate({ parentId, title: trimmed, description: description.trim(), colorHex });
  };

  return (
    <ModalShell title={parentId ? t.modals.newSubBranch : t.modals.newBranch} onClose={onClose}>
      <div>
        <label className="field-label" htmlFor="nbTitle">
          {t.modals.skillName}
        </label>
        <input
          id="nbTitle"
          className="input"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder={t.modals.skillPh}
        />
      </div>
      <div>
        <label className="field-label" htmlFor="nbDesc">
          {t.modals.descOpt}
        </label>
        <input
          id="nbDesc"
          className="input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.modals.descPh}
        />
      </div>
      <div>
        <span className="field-label">{t.modals.colorLabel}</span>
        <div className="row-start">
          {BRANCH_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`color-swatch ${c === colorHex ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={c}
              onClick={() => setColorHex(c)}
            />
          ))}
        </div>
      </div>
      <div className="grid-2">
        <button type="button" className="btn-secondary" onClick={onClose}>
          {t.modals.cancel}
        </button>
        <button type="button" className="btn-primary" onClick={handleSave}>
          {t.modals.plant}
        </button>
      </div>
    </ModalShell>
  );
}
