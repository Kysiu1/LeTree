import type { ReactNode } from 'react';
import { CloseIcon, QuestIcon, TrophyIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { PanelTab } from '../../types/domain';

interface SidePanelProps {
  t: Translations;
  open: boolean;
  activeTab: PanelTab;
  readyFruitsCount: number;
  activeQuestsCount: number;
  onClose: () => void;
  children: ReactNode;
}

export function SidePanel({
  t,
  open,
  activeTab,
  readyFruitsCount,
  activeQuestsCount,
  onClose,
  children,
}: SidePanelProps) {
  return (
    <aside
      className={`side-panel ${open ? '' : 'closed'}`}
      aria-label={t.nav[activeTab]}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="panel-header">
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>{t.nav[activeTab]}</h2>
          <div className="row-start" style={{ marginTop: '3px', gap: '10px' }}>
            <span className="stat-badge gold">
              <TrophyIcon width="13" height="13" /> {readyFruitsCount} {t.stats.fruits}
            </span>
            <span className="stat-badge quest">
              <QuestIcon width="13" height="13" /> {activeQuestsCount} {t.stats.quests}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          title={t.stats.closeMenu}
          aria-label={t.stats.closeMenu}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="panel-body">{children}</div>
    </aside>
  );
}
