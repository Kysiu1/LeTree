import { memo } from 'react';
import { LeafIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';

interface EmptyCtaProps {
  t: Translations;
  onPlant: () => void;
}

export const EmptyCta = memo(function EmptyCta({ t, onPlant }: EmptyCtaProps) {
  return (
    <div className="empty-cta">
      <div className="empty-cta-card">
        <LeafIcon style={{ color: 'var(--accent-alt)' }} />
        <h2 style={{ fontSize: '18px' }}>{t.empty.title}</h2>
        <p className="muted">{t.empty.desc}</p>
        <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onPlant}>
          {t.empty.cta}
        </button>
      </div>
    </div>
  );
});
