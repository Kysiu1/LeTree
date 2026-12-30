import { memo, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ClockIcon, TreeIcon, UserIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Language, NavTab } from '../../types/domain';
import {
  formatExperience,
  formatShort,
  getPlayerLevel,
  getPlayerRank,
  getPlayerRankThreshold,
  getPlayerRanks,
} from '../../utils/format';

interface TopNavBarProps {
  t: Translations;
  language: Language;
  activeNav: NavTab;
  totalMinutes: number;
  experiencePoints: number;
  profileImage: string | null;
  onSelectNav: (tab: NavTab) => void;
  onSetProfileImage: (image: string) => void;
  onProfileImageError: () => void;
}

const NAV_ORDER: readonly NavTab[] = ['tree', 'branches', 'quests', 'bank', 'options'];
const MAX_PROFILE_IMAGE_BYTES = 8 * 1024 * 1024;
const PROFILE_IMAGE_SIZE = 192;

function resizeProfileImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return Promise.reject(new Error('Unsupported profile image format'));
  }
  if (file.size === 0 || file.size > MAX_PROFILE_IMAGE_BYTES) {
    return Promise.reject(new Error('Profile image size is out of range'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read profile image'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read profile image'));
        return;
      }

      const image = new Image();
      image.onerror = () => reject(new Error('Could not decode profile image'));
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = PROFILE_IMAGE_SIZE;
        canvas.height = PROFILE_IMAGE_SIZE;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Could not prepare profile image'));
          return;
        }

        const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
        const cropX = (image.naturalWidth - cropSize) / 2;
        const cropY = (image.naturalHeight - cropSize) / 2;
        try {
          context.drawImage(
            image,
            cropX,
            cropY,
            cropSize,
            cropSize,
            0,
            0,
            PROFILE_IMAGE_SIZE,
            PROFILE_IMAGE_SIZE,
          );
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          reject(new Error('Could not encode profile image'));
        }
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const TopNavBar = memo(function TopNavBar({
  t,
  language,
  activeNav,
  totalMinutes,
  experiencePoints,
  profileImage,
  onSelectNav,
  onSetProfileImage,
  onProfileImageError,
}: TopNavBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rankPickerRef = useRef<HTMLDivElement>(null);
  const [rankListOpen, setRankListOpen] = useState(false);
  const [timeAsHours, setTimeAsHours] = useState(() => {
    try {
      return window.localStorage.getItem('letree.stats.timeAsHours') === 'true';
    } catch {
      return false;
    }
  });
  const rank = getPlayerRank(experiencePoints, language);
  const level = getPlayerLevel(experiencePoints);
  const ranks = getPlayerRanks(language);

  useEffect(() => {
    try {
      window.localStorage.setItem('letree.stats.timeAsHours', String(timeAsHours));
    } catch {
      // The display preference is optional.
    }
  }, [timeAsHours]);

  useEffect(() => {
    if (!rankListOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rankPickerRef.current?.contains(event.target)) {
        setRankListOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setRankListOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [rankListOpen]);

  const handleProfileImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    let image: string;
    try {
      image = await resizeProfileImage(file);
    } catch {
      onProfileImageError();
      return;
    }
    onSetProfileImage(image);
  };

  return (
    <header className="top-nav">
      <div className="top-nav-left">
        <button type="button" className="brand-mark" onClick={() => onSelectNav('tree')}>
          <span className="brand-mark-icon">
            <TreeIcon />
          </span>
          <span className="brand-mark-copy">
            <span className="brand-mark-text">LeTree</span>
          </span>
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
          <button
            type="button"
            className="stats-time"
            title={t.stats.toggleTimeFormat}
            aria-label={t.stats.toggleTimeFormat}
            onClick={() => setTimeAsHours((value) => !value)}
          >
            {timeAsHours ? formatShort(totalMinutes) : `${Math.round(totalMinutes)} ${t.stats.minutesShort}`}
          </button>
          <span className="stats-pill-sep">·</span>
          <span title={t.stats.experience}>{formatExperience(experiencePoints)} {t.stats.experienceShort}</span>
          <span className="stats-pill-sep">·</span>
          <div className="rank-picker" ref={rankPickerRef}>
            <button
              type="button"
              className="stats-rank"
              title={`${t.stats.rankLabel}: ${rank}`}
              aria-haspopup="dialog"
              aria-expanded={rankListOpen}
              aria-controls="player-rank-list"
              onClick={() => setRankListOpen((open) => !open)}
            >
              {rank}
            </button>
            {rankListOpen && (
              <section
                className="rank-popover"
                role="dialog"
                aria-label={t.stats.rankProgression}
              >
                <div className="rank-popover-heading">{t.stats.rankProgression}</div>
                <div className="rank-popover-caption">
                  {t.stats.rankStudyTime} · {t.stats.expRule}
                  {level < ranks.length && (
                    <span className="rank-next-progress">
                      {formatExperience(Math.max(0, experiencePoints - getPlayerRankThreshold(level - 1)))}
                      {' / '}
                      {getPlayerRankThreshold(level) - getPlayerRankThreshold(level - 1)} {t.stats.experienceShort}
                    </span>
                  )}
                </div>
                <ol className="rank-list ranks-scroll" id="player-rank-list">
                  {ranks.map((name, index) => {
                    const isCurrent = index + 1 === level;
                    const unlocked = experiencePoints >= getPlayerRankThreshold(index);
                    return (
                      <li
                        key={name}
                        className={`rank-list-item ${isCurrent ? 'current' : ''} ${unlocked ? 'unlocked' : 'locked'}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        title={`${t.stats.level} ${index + 1}: ${getPlayerRankThreshold(index)} ${t.stats.experienceShort}`}
                      >
                        <span className="rank-thumb" aria-hidden="true">{isCurrent ? '🌳' : unlocked ? '🌱' : '🔒'}</span>
                        <span className="rank-level">
                          {t.stats.level} {index + 1}
                        </span>
                        <span className="rank-name">
                          {name}
                          <small className="rank-status">
                            {isCurrent ? t.stats.rankCurrent : unlocked ? t.stats.rankUnlocked : t.stats.rankLocked}
                          </small>
                        </span>
                        <span className="rank-time">
                          {getPlayerRankThreshold(index)} {t.stats.experienceShort}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <button
                  type="button"
                  className="btn-secondary rank-jump"
                  onClick={() => document.querySelector('#player-rank-list [aria-current="step"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                >
                  {t.stats.myRank}
                </button>
              </section>
            )}
          </div>
          <button
            type="button"
            className="avatar-placeholder"
            title={profileImage ? t.stats.profilePhotoChange : t.stats.profilePhotoAdd}
            aria-label={profileImage ? t.stats.profilePhotoChange : t.stats.profilePhotoAdd}
            onClick={() => fileInputRef.current?.click()}
          >
            {profileImage ? (
              <img src={profileImage} alt="" />
            ) : (
              <UserIcon width="13" height="13" />
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label={t.stats.profilePhotoAdd}
            onChange={handleProfileImageChange}
          />
        </div>
      </div>
    </header>
  );
});

