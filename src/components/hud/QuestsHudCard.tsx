import { memo, useEffect, useMemo, useState } from 'react';
import { CheckIcon, PlusIcon, TargetIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Quest } from '../../types/domain';
import { formatShort } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';
import { useDraggableHud } from '../../hooks/useDraggableHud';

interface QuestsHudCardProps {
  t: Translations;
  quests: readonly Quest[];
  onOpenQuests: () => void;
  onAddQuest: () => void;
}

export const QuestsHudCard = memo(function QuestsHudCard({
  t,
  quests,
  onOpenQuests,
  onAddQuest,
}: QuestsHudCardProps) {
  const draggable = useDraggableHud('letree.hud.quests.position');
  const [minimized, setMinimized] = useState(() => {
    try {
      return window.localStorage.getItem('letree.hud.quests.minimized') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('letree.hud.quests.minimized', String(minimized));
    } catch {
      // The panel remains usable when storage is unavailable.
    }
  }, [minimized]);
  useEffect(() => {
    const breakpoint = window.matchMedia('(max-width: 899px)');
    const collapseForSmallScreen = () => {
      if (breakpoint.matches) setMinimized(true);
    };
    collapseForSmallScreen();
    breakpoint.addEventListener('change', collapseForSmallScreen);
    return () => breakpoint.removeEventListener('change', collapseForSmallScreen);
  }, []);
  const topQuests = useMemo(
    () =>
      quests
        .filter((q) => !q.completed)
        .sort((a, b) => {
          const rank = (p: Quest['priority']) => (p === 'main' ? 0 : p === 'medium' ? 1 : 2);
          return rank(a.priority) - rank(b.priority);
        })
        .slice(0, 2),
    [quests],
  );

  return (
    <section
      ref={draggable.elementRef}
      style={draggable.style}
      {...draggable.dragProps}
      className={`hud-quests ${minimized ? 'minimized' : ''}`}
      aria-label={t.hud.questsTitle}
    >
      <div className="hud-header hud-drag-handle" {...draggable.dragHandleProps}>
        <span className="row-start">
          <TargetIcon style={{ color: 'var(--accent)' }} />
          <span>{t.hud.questsTitle}</span>
        </span>
        <button
          type="button"
          className="icon-btn hud-collapse-button"
          title={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-label={minimized ? t.hud.expandCard : t.hud.minimizeCard}
          aria-expanded={!minimized}
          aria-controls="quests-hud-content"
          onClick={() => setMinimized((value) => !value)}
        >
          {minimized ? '+' : '−'}
        </button>
      </div>

      <div id="quests-hud-content" hidden={minimized}>{topQuests.length === 0 ? (
        <div className="stack-sm">
          <div className="muted small" style={{ textAlign: 'center', padding: '6px 0' }}>
            {t.hud.noActiveQuests}
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', padding: '6px 10px', fontSize: '11.5px' }}
            onClick={onAddQuest}
          >
            <PlusIcon width="13" height="13" /> {t.hud.addQuestQuick}
          </button>
        </div>
      ) : (
        <div className="stack-sm">
          {topQuests.map((q) => {
            const pct =
              q.targetMinutes > 0
                ? Math.min(100, Math.round((q.progressMinutes / q.targetMinutes) * 100))
                : 0;
            const ready = q.targetMinutes > 0 && q.progressMinutes >= q.targetMinutes;
            return (
              <button
                key={q.id}
                type="button"
                className="hud-quest-row"
                title={q.title}
                aria-label={`${q.title}: ${t.hud.openQuestList}`}
                onClick={onOpenQuests}
              >
                <div className="row-start" style={{ alignItems: 'center' }}>
                  <span className="hud-quest-icon">
                    {ready ? <CheckIcon width="14" height="14" /> : <TargetIcon width="14" height="14" />}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      className="hud-quest-title"
                    >
                      {q.title}
                    </div>
                    <div className="row small muted" style={{ marginTop: '1px' }}>
                      <span>
                        {q.targetMinutes > 0
                          ? `${formatShort(q.progressMinutes)} / ${formatShort(q.targetMinutes)}`
                          : t.hud.noTarget}
                      </span>
                      {q.targetMinutes > 0 && (
                        <span style={{ color: ready ? 'var(--gold)' : 'var(--accent-alt)', fontWeight: 600 }}>
                          {ready ? t.hud.ready : `${pct}%`}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="small muted" aria-hidden="true">→</span>
                </div>
                {q.targetMinutes > 0 && (
                  <ProgressBar
                    percent={pct}
                    color="linear-gradient(90deg, var(--accent-alt), var(--accent))"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}</div>
    </section>
  );
});

