import { memo, useState } from 'react';
import {
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { SoundscapeId } from '../../types/domain';

interface AudioHudCardProps {
  t: Translations;
  soundEnabled: boolean;
  activeSoundscapeId: SoundscapeId;
  onToggleSound: () => void;
  onCycleSoundscape: (dir: -1 | 1) => void;
}

export const AudioHudCard = memo(function AudioHudCard({
  t,
  soundEnabled,
  activeSoundscapeId,
  onToggleSound,
  onCycleSoundscape,
}: AudioHudCardProps) {
  const [minimized, setMinimized] = useState(false);

  return (
    <section className="hud-audio" aria-label={t.hud.ambientLabel}>
      <div className="row" style={{ gap: '10px' }}>
        <div className="row-start" style={{ minWidth: 0, flex: 1 }}>
          <span className="hud-audio-icon">
            <HeadphonesIcon />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t.soundscapes[activeSoundscapeId]}
            </div>
            <div className="small muted">{t.hud.ambientLabel}</div>
          </div>
        </div>
        <div className={`waveform ${soundEnabled ? 'playing' : ''}`} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <button
          type="button"
          className="icon-btn hud-collapse-button"
          title={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-label={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-expanded={!minimized}
          aria-controls="audio-hud-content"
          onClick={() => setMinimized((value) => !value)}
        >
          {minimized ? '+' : '−'}
        </button>
      </div>

      <div id="audio-hud-content" hidden={minimized}>
          <div className="row" style={{ justifyContent: 'center', gap: '14px', marginTop: '10px' }}>
            <button
              type="button"
              className="icon-btn"
              title={t.hud.prevSound}
              aria-label={t.hud.prevSound}
              onClick={() => onCycleSoundscape(-1)}
            >
              <SkipBackIcon />
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '34px', height: '34px', padding: 0, borderRadius: '50%' }}
              title={soundEnabled ? t.hud.pauseSound : t.hud.playSound}
              aria-label={soundEnabled ? t.hud.pauseSound : t.hud.playSound}
              onClick={onToggleSound}
            >
              {soundEnabled ? <PauseIcon width="14" height="14" /> : <PlayIcon width="13" height="13" />}
            </button>
            <button
              type="button"
              className="icon-btn"
              title={t.hud.nextSound}
              aria-label={t.hud.nextSound}
              onClick={() => onCycleSoundscape(1)}
            >
              <SkipForwardIcon />
            </button>
          </div>

          <div className="placeholder-slot">{t.hud.lofiPlaceholder}</div>
      </div>
    </section>
  );
});

