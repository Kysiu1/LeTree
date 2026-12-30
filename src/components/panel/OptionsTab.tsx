import { memo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { TEST_ADD_MINUTES } from '../../config/constants';
import { DownloadIcon, UploadIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Language, SoundscapeId } from '../../types/domain';
import type { AppearanceSettings } from '../../services/appearance';
import { APPEARANCE_PRESETS, getAppearancePresetDataUrl } from '../../services/appearanceThemes';

interface OptionsTabProps {
  t: Translations;
  language: Language;
  soundEnabled: boolean;
  activeSoundscapeId: SoundscapeId;
  sumSubBranches: boolean;
  branches: readonly Branch[];
  onSetLanguage: (lang: Language) => void;
  onSetSoundEnabled: (enabled: boolean) => void;
  onSetSoundscape: (id: SoundscapeId) => void;
  onSetSumSubBranches: (value: boolean) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportTreePng: () => void;
  onLoadDemo: () => void;
  onClearTree: () => void;
  onTestAddMinutes: (branchId: string, minutes: number, label: string) => void;
  onTestDormancy: (branchId: string) => void;
  appearance: AppearanceSettings;
  backgroundImage: HTMLImageElement | null;
  hasCustomPhoto: boolean;
  appearanceError: string | null;
  onUpdateAppearance: (patch: Partial<AppearanceSettings>) => void;
  onSelectBackground: (file: File) => Promise<void>;
  onSelectPreset: (themeId: AppearanceSettings['themeId']) => void;
  onResetAppearance: () => Promise<void>;
}

export const OptionsTab = memo(function OptionsTab({
  t,
  language,
  soundEnabled,
  activeSoundscapeId,
  sumSubBranches,
  branches,
  onSetLanguage,
  onSetSoundEnabled,
  onSetSoundscape,
  onSetSumSubBranches,
  onExportJson,
  onImportJson,
  onExportTreePng,
  onLoadDemo,
  onClearTree,
  onTestAddMinutes,
  onTestDormancy,
  appearance,
  backgroundImage,
  hasCustomPhoto,
  appearanceError,
  onUpdateAppearance,
  onSelectBackground,
  onSelectPreset,
  onResetAppearance,
}: OptionsTabProps) {
  const [testModeOpen, setTestModeOpen] = useState(false);
  const [testBranchId, setTestBranchId] = useState<string>('');
  const [draggingPhoto, setDraggingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const targetId =
    testBranchId && branches.some((b) => b.id === testBranchId) ? testBranchId : branches[0]?.id ?? '';

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportJson(file);
    e.target.value = '';
  };

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    setPhotoError(null);
    try {
      await onSelectBackground(file);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : t.options.photoError);
    }
  };

  const handlePhotoDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDraggingPhoto(false);
    void handlePhoto(event.dataTransfer.files[0]);
  };

  return (
    <>
      <div className="card">
        <div className="section-title">{t.options.languageTitle}</div>
        <div className="field-label">{t.options.languageLabel}</div>
        <div className="sub-tabs">
          <button
            type="button"
            className={`sub-tab ${language === 'pl' ? 'active' : ''}`}
            onClick={() => onSetLanguage('pl')}
          >
            Polski
          </button>
          <button
            type="button"
            className={`sub-tab ${language === 'en' ? 'active' : ''}`}
            onClick={() => onSetLanguage('en')}
          >
            English
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-title">{t.options.audioTitle}</div>
        <label className="row" style={{ marginBottom: '8px', fontSize: '13px', cursor: 'pointer' }}>
          <span>{t.options.soundToggle}</span>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => onSetSoundEnabled(e.target.checked)}
          />
        </label>
        <select
          className="select"
          style={{ marginBottom: '10px' }}
          value={activeSoundscapeId}
          onChange={(e) => onSetSoundscape(e.target.value as SoundscapeId)}
        >
          <option value="sound_cosmic">{t.soundscapes.sound_cosmic}</option>
          <option value="sound_drops">{t.soundscapes.sound_drops}</option>
          <option value="sound_resonance">{t.soundscapes.sound_resonance}</option>
        </select>
        <label className="row" style={{ fontSize: '13px', cursor: 'pointer' }}>
          <span>{t.options.sumSubs}</span>
          <input
            type="checkbox"
            checked={sumSubBranches}
            onChange={(e) => onSetSumSubBranches(e.target.checked)}
          />
        </label>
      </div>

      <div className="card appearance-card">
        <div className="section-title">{t.options.appearanceTitle}</div>
        <div className="theme-preset-grid">
          {APPEARANCE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`theme-preset ${appearance.themeId === preset.id ? 'active' : ''}`}
              aria-pressed={appearance.themeId === preset.id}
              onClick={() => onSelectPreset(preset.id)}
            >
              <span
                className="theme-preset-preview"
                style={{ backgroundImage: `url("${getAppearancePresetDataUrl(preset.id)}")` }}
              />
              <span>{t.options.themePresets[preset.id]}</span>
            </button>
          ))}
        </div>
        {hasCustomPhoto && appearance.themeId !== 'custom' && (
          <button type="button" className="btn-secondary use-custom-photo" onClick={() => onSelectPreset('custom')}>
            {t.options.useCustomPhoto}
          </button>
        )}
        <div
          className={`photo-dropzone ${draggingPhoto ? 'dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDraggingPhoto(true);
          }}
          onDragLeave={() => setDraggingPhoto(false)}
          onDrop={handlePhotoDrop}
        >
          {backgroundImage && appearance.themeId === 'custom' ? (
            <img className="photo-preview" src={backgroundImage.src} alt={t.options.photoPreview} />
          ) : (
            <div className="photo-empty">{t.options.photoDropHint}</div>
          )}
          <button type="button" className="btn-secondary" onClick={() => photoInputRef.current?.click()}>
            {t.options.photoChoose}
          </button>
          <input
            ref={photoInputRef}
            className="hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              void handlePhoto(event.currentTarget.files?.[0]);
              event.currentTarget.value = '';
            }}
          />
        </div>
        {(photoError || appearanceError) && (
          <div className="appearance-error" role="alert">{photoError ?? appearanceError}</div>
        )}
        {appearance.themeId !== 'default' && (
          <>
            <label className="appearance-range">
              <span>{t.options.photoDim} <strong>{appearance.dim}%</strong></span>
              <input
                type="range"
                min="0"
                max="80"
                value={appearance.dim}
                onChange={(event) => onUpdateAppearance({ dim: Number(event.target.value) })}
              />
            </label>
            <label className="appearance-range">
              <span>{t.options.photoBlur} <strong>{appearance.blur}px</strong></span>
              <input
                type="range"
                min="0"
                max="12"
                value={appearance.blur}
                onChange={(event) => onUpdateAppearance({ blur: Number(event.target.value) })}
              />
            </label>
            {appearance.themeId === 'custom' && (
              <>
                <label className="appearance-range">
                  <span>{t.options.photoHorizontal} <strong>{appearance.photoPositionX}%</strong></span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={appearance.photoPositionX}
                    onChange={(event) => onUpdateAppearance({ photoPositionX: Number(event.target.value) })}
                  />
                </label>
                <label className="appearance-range">
                  <span>{t.options.photoVertical} <strong>{appearance.photoPositionY}%</strong></span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={appearance.photoPositionY}
                    onChange={(event) => onUpdateAppearance({ photoPositionY: Number(event.target.value) })}
                  />
                </label>
              </>
            )}
          </>
        )}
        <label className="row appearance-check">
          <span>{t.options.preserveAccents}</span>
          <input
            type="checkbox"
            checked={appearance.preserveDefaultAccents}
            onChange={(event) => onUpdateAppearance({ preserveDefaultAccents: event.target.checked })}
          />
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setPhotoError(null);
            void onResetAppearance().catch((error: unknown) => {
              setPhotoError(error instanceof Error ? error.message : t.options.photoError);
            });
          }}
        >
          {t.options.resetAppearance}
        </button>
      </div>

      <div className="card">
        <div className="section-title">{t.options.backupTitle}</div>
        <div className="grid-2">
          <button type="button" className="btn-secondary" onClick={onExportJson}>
            <DownloadIcon /> {t.options.exportBtn}
          </button>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            <UploadIcon /> {t.options.importBtn}
            <input type="file" accept=".json" className="hidden" onChange={handleFileChange} />
          </label>
        </div>
        <button type="button" className="btn-secondary" style={{ width: '100%', marginTop: '8px' }} onClick={onExportTreePng}>
          <DownloadIcon /> {t.options.exportTreePng}
        </button>
        <div className="grid-2" style={{ marginTop: '8px' }}>
          <button type="button" className="btn-secondary" onClick={onLoadDemo}>
            {t.options.demoBtn}
          </button>
          <button type="button" className="btn-danger" onClick={onClearTree}>
            {t.options.clearBtn}
          </button>
        </div>
      </div>

      <div className="card">
        <button
          type="button"
          className="row"
          style={{ width: '100%', color: 'var(--gold)', fontWeight: 700, fontSize: '12.5px' }}
          onClick={() => setTestModeOpen((v) => !v)}
        >
          <span>{t.options.testMode}</span>
          <span>{testModeOpen ? '−' : '+'}</span>
        </button>

        {testModeOpen && branches.length > 0 && (
          <div className="stack-md" style={{ marginTop: '10px' }}>
            <select
              className="select"
              value={targetId}
              onChange={(e) => setTestBranchId(e.target.value)}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
            <div className="flex-wrap">
              {TEST_ADD_MINUTES.map(([minutes, label]) => (
                <button
                  key={minutes}
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 9px', fontSize: '11.5px' }}
                  onClick={() => onTestAddMinutes(targetId, minutes, label)}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                className="btn-danger"
                style={{ padding: '6px 9px', fontSize: '11.5px' }}
                onClick={() => onTestDormancy(targetId)}
              >
                {t.options.testDorm}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
});
