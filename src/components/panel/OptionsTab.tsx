import { memo, useState, type ChangeEvent } from 'react';
import { TEST_ADD_MINUTES } from '../../config/constants';
import { DownloadIcon, UploadIcon } from '../../config/icons';
import type { Translations } from '../../i18n/translations';
import type { Branch, Language, SoundscapeId } from '../../types/domain';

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
  onLoadDemo: () => void;
  onClearTree: () => void;
  onTestAddMinutes: (branchId: string, minutes: number, label: string) => void;
  onTestDormancy: (branchId: string) => void;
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
  onLoadDemo,
  onClearTree,
  onTestAddMinutes,
  onTestDormancy,
}: OptionsTabProps) {
  const [testModeOpen, setTestModeOpen] = useState(false);
  const [testBranchId, setTestBranchId] = useState<string>('');
  const targetId =
    testBranchId && branches.some((b) => b.id === testBranchId) ? testBranchId : branches[0]?.id ?? '';

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportJson(file);
    e.target.value = '';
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
