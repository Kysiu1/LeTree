import { memo, useEffect, useState } from 'react';
import {
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { SoundscapeId } from '../../types/domain';
import { audioEngine } from '../../services/audio';
import { useDraggableHud } from '../../hooks/useDraggableHud';

interface AudioHudCardProps {
  t: Translations;
  soundEnabled: boolean;
  activeSoundscapeId: SoundscapeId;
  volumePercent: number;
  onSetVolume: (volume: number) => void;
  onToggleSound: () => void;
  onCycleSoundscape: (dir: -1 | 1) => void;
}

export const AudioHudCard = memo(function AudioHudCard({
  t,
  soundEnabled,
  activeSoundscapeId,
  volumePercent,
  onSetVolume,
  onToggleSound,
  onCycleSoundscape,
}: AudioHudCardProps) {
  const draggable = useDraggableHud('letree.hud.audio.position');
  const [minimized, setMinimized] = useState(() => {
    try {
      return window.localStorage.getItem('letree.hud.audio.minimized') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const breakpoint = window.matchMedia('(max-width: 899px)');
    const collapseForSmallScreen = () => {
      if (breakpoint.matches) setMinimized(true);
    };
    collapseForSmallScreen();
    breakpoint.addEventListener('change', collapseForSmallScreen);
    return () => breakpoint.removeEventListener('change', collapseForSmallScreen);
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem('letree.hud.audio.minimized', String(minimized));
    } catch {
      // The panel remains usable when storage is unavailable.
    }
  }, [minimized]);

  return (
    <section
      ref={draggable.elementRef}
      style={draggable.style}
      {...draggable.dragProps}
      className={`hud-audio ${minimized ? 'minimized' : ''}`}
      aria-label={t.hud.ambientLabel}
    >
      <div className="row" style={{ gap: '10px' }}>
        <div className="row-start hud-drag-handle" style={{ minWidth: 0, flex: 1 }} {...draggable.dragHandleProps}>
          <span className="hud-audio-icon">
            <HeadphonesIcon />
          </span>
          <div className="hud-audio-copy" style={{ minWidth: 0 }}>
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
        <button
          type="button"
          className="btn-secondary audio-quick-toggle"
          title={soundEnabled ? t.hud.pauseSound : t.hud.playSound}
          aria-label={soundEnabled ? t.hud.pauseSound : t.hud.playSound}
          onClick={onToggleSound}
        >
          {soundEnabled ? <PauseIcon width="13" height="13" /> : <PlayIcon width="12" height="12" />}
        </button>
        <div className={`waveform ${soundEnabled ? 'playing' : ''}`} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <label className="audio-volume-compact" title={t.hud.volume}>
          <span className="sr-only">{t.hud.volume}</span>
          <input
            type="range"
            min="0"
            max="100"
            value={volumePercent}
            onChange={(event) => {
              const nextVolume = Number(event.target.value);
              onSetVolume(nextVolume);
              audioEngine.setVolume(nextVolume);
            }}
            aria-label={t.hud.volume}
          />
        </label>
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
          <label className="audio-volume">
            <span>{t.hud.volume}</span>
            <input
              type="range"
              min="0"
              max="100"
              value={volumePercent}
              onChange={(event) => {
                const nextVolume = Number(event.target.value);
                onSetVolume(nextVolume);
                audioEngine.setVolume(nextVolume);
              }}
              aria-label={t.hud.volume}
            />
          </label>
      </div>
    </section>
  );
});

