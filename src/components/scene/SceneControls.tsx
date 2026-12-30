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
  cleanTree: boolean;
  onToggleCleanTree: () => void;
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
  cleanTree,
  onToggleCleanTree,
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
      <div className="scene-control-group" aria-label={t.scene.detailLevel}>
        {presets.map(([level, label]) => (
          <button
            key={level}
            type="button"
            className={`pill-btn ${zoomLevel === level ? 'active' : ''}`}
            onClick={() => onSetZoom(level)}
            title={t.scene.detailLevel}
          >
            {label}
          </button>
        ))}
        <button type="button" className="pill-btn" title={t.scene.labelsTitle} onClick={onCycleLabelMode}>
          {labelText}
        </button>
      </div>
      <div className="scene-control-group scene-zoom-group" aria-label={t.scene.zoomLabel}>
        <button type="button" className="icon-btn" title={t.scene.zoomOut} aria-label={t.scene.zoomOut} onClick={onZoomOut}>
          <MinusIcon width="15" height="15" />
        </button>
        <button type="button" className="zoom-readout" title={t.scene.wholeTitle} onClick={onResetView}>100%</button>
        <button type="button" className="icon-btn" title={t.scene.zoomIn} aria-label={t.scene.zoomIn} onClick={onZoomIn}>
          <PlusIcon width="15" height="15" />
        </button>
        <button type="button" className="pill-btn" title={t.scene.wholeTitle} onClick={onResetView}>{t.scene.center}</button>
      </div>
      <button
        type="button"
        className={`pill-btn clean-tree-btn ${cleanTree ? 'active' : ''}`}
        title={`${t.scene.cleanTree} (F)`}
        aria-pressed={cleanTree}
        onClick={onToggleCleanTree}
      >
        {cleanTree ? t.scene.showPanels : t.scene.cleanTree}
      </button>
    </div>
  );
});
