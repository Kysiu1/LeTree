import { memo } from 'react';
import { MinusIcon, PlusIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { LabelMode, ZoomLevel } from '../../types/domain';

interface SceneControlsProps {
  t: Translations;
  zoomLevel: ZoomLevel;
  labelMode: LabelMode;
  onSetZoom: (level: ZoomLevel) => void;
  onResetView: () => void;
  onCycleLabelMode: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const SceneControls = memo(function SceneControls({
  t,
  zoomLevel,
  labelMode,
  onSetZoom,
  onResetView,
  onCycleLabelMode,
  onZoomIn,
  onZoomOut,
}: SceneControlsProps) {
  const presets: ReadonlyArray<readonly [ZoomLevel, string]> = [
    ['macro', t.scene.macro],
    ['meso', t.scene.meso],
    ['micro', t.scene.micro],
  ];

  const labelText =
    labelMode === 'all' ? t.scene.labelsAll : labelMode === 'main' ? t.scene.labelsMain : t.scene.labelsHidden;

  return (
    <div className="scene-controls">
      {presets.map(([level, label]) => (
        <button
          key={level}
          type="button"
          className={`pill-btn ${zoomLevel === level ? 'active' : ''}`}
          onClick={() => onSetZoom(level)}
        >
          {label}
        </button>
      ))}
      <button type="button" className="pill-btn" title={t.scene.wholeTitle} onClick={onResetView}>
        {t.scene.whole}
      </button>
      <button type="button" className="pill-btn" title={t.scene.labelsTitle} onClick={onCycleLabelMode}>
        {labelText}
      </button>
      <button type="button" className="icon-btn" title={t.scene.zoomIn} aria-label={t.scene.zoomIn} onClick={onZoomIn}>
        <PlusIcon width="15" height="15" />
      </button>
      <button type="button" className="icon-btn" title={t.scene.zoomOut} aria-label={t.scene.zoomOut} onClick={onZoomOut}>
        <MinusIcon width="15" height="15" />
      </button>
    </div>
  );
});
