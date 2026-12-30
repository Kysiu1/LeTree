import { memo } from 'react';
import { CloseIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { InspectedNode, Language } from '../../types/domain';
import { formatLocaleDate, formatShort } from '../../utils/format';

interface NodePopoverProps {
  t: Translations;
  language: Language;
  node: InspectedNode | null;
  onClose: () => void;
  onClaimFruit: (fruitId: string) => void;
  onBankFruit: (fruitId: string) => void;
}

export const NodePopover = memo(function NodePopover({
  t,
  language,
  node,
  onClose,
  onClaimFruit,
  onBankFruit,
}: NodePopoverProps) {
  if (!node) return null;

  if (node.type === 'session') {
    const s = node.data;
    return (
      <div className="node-popover">
        <div className="row">
          <span className="small" style={{ color: 'var(--accent-alt)', fontWeight: 700 }}>
            {t.popover.timeRing}
          </span>
          <button type="button" className="icon-btn" aria-label={t.popover.close} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div style={{ fontWeight: 700, margin: '4px 0' }}>
          {formatShort(s.durationMinutes)} · {s.mode}
        </div>
        <div className="muted">{formatLocaleDate(s.startedAt, language)}</div>
        <p style={{ fontSize: '12.5px', marginTop: '6px' }}>{s.note || t.popover.noNote}</p>
      </div>
    );
  }

  const f = node.data;
  return (
    <div className="node-popover">
      <div className="row">
        <span className="small" style={{ color: 'var(--gold)', fontWeight: 700 }}>
          {t.fruits[f.tier]}
        </span>
        <button type="button" className="icon-btn" aria-label={t.popover.close} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div style={{ fontWeight: 700, margin: '6px 0 10px' }}>{f.label}</div>
      <div className="grid-2">
        <button type="button" className="btn-primary" onClick={() => onClaimFruit(f.id)}>
          {t.popover.claim}
        </button>
        <button type="button" className="btn-secondary" onClick={() => onBankFruit(f.id)}>
          {t.popover.toBank}
        </button>
      </div>
    </div>
  );
});
