import { memo } from 'react';
import { ClockIcon, TreeIcon, UserIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { NavTab } from '../../types/domain';
import { getPlayerLevel } from '../../utils/format';

interface TopNavBarProps {
  t: Translations;
  activeNav: NavTab;
  totalMinutes: number;
  onSelectNav: (tab: NavTab) => void;
}

const NAV_ORDER: readonly NavTab[] = ['tree', 'branches', 'quests', 'bank', 'options'];

export const TopNavBar = memo(function TopNavBar({
  t,
  activeNav,
  totalMinutes,
  onSelectNav,
}: TopNavBarProps) {
  const level = getPlayerLevel(totalMinutes);

  return (
    <header className="top-nav">
      <div className="top-nav-left">
        <button type="button" className="brand-mark" onClick={() => onSelectNav('tree')}>
          <span className="brand-mark-icon">
            <TreeIcon />
          </span>
          <span className="brand-mark-text">LeTree</span>
        </button>

        <nav className="top-nav-tabs" aria-label="Primary">
          {NAV_ORDER.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`nav-tab ${activeNav === tab ? 'active' : ''}`}
              onClick={() => onSelectNav(tab)}
            >
              {t.nav[tab]}
            </button>
          ))}
        </nav>
      </div>

      <div className="top-nav-right">
        <div className="stats-pill">
          <span className="stats-pill-icon">
            <ClockIcon width="14" height="14" />
          </span>
          <span>
            {Math.round(totalMinutes)} {t.stats.minutesShort}
          </span>
          <span className="stats-pill-sep">·</span>
          <span>
            {t.stats.level} {level}
          </span>
          <span
            className="avatar-placeholder"
            title={t.stats.profilePlaceholder}
            aria-label={t.stats.profilePlaceholder}
          >
            <UserIcon width="13" height="13" />
          </span>
        </div>
      </div>
    </header>
  );
});

