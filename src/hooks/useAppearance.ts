import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadAppearanceSettings,
  loadBackgroundImage,
  removeBackgroundImage,
  sampleImageAccents,
  saveAppearanceSettings,
  saveBackgroundImage,
  type AppearanceSettings,
} from '../services/appearance';
import {
  getAppearancePreset,
  getAppearancePresetDataUrl,
  isAppearancePresetId,
} from '../services/appearanceThemes';

export function useAppearance(defaultAccent: string, defaultAccentAlt: string, defaultBackground: string) {
  const [settings, setSettings] = useState(loadAppearanceSettings);
  const [customPhoto, setCustomPhoto] = useState<HTMLImageElement | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null);
  const [photoVersion, setPhotoVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      saveAppearanceSettings(settings);
      setError(null);
    } catch {
      setError('Appearance preferences could not be saved in this browser.');
    }

    const root = document.documentElement;
    const preset = isAppearancePresetId(settings.themeId) ? getAppearancePreset(settings.themeId) : null;
    const primary = settings.preserveDefaultAccents
      ? defaultAccent
      : preset?.accentPrimary ?? settings.accentPrimary ?? defaultAccent;
    const secondary = settings.preserveDefaultAccents
      ? defaultAccentAlt
      : preset?.accentSecondary ?? settings.accentSecondary ?? defaultAccentAlt;
    root.dataset.appearanceTheme = settings.themeId === 'warm-light' ? 'warm-light' : 'dark';
    root.style.setProperty('--accent', primary);
    root.style.setProperty('--accent-alt', secondary);
    root.style.setProperty('--accent-primary', primary);
    root.style.setProperty('--accent-secondary', secondary);
    root.style.setProperty('--bg-deep', settings.themeId === 'warm-light' ? '#f1eee5' : defaultBackground);
  }, [settings, defaultAccent, defaultAccentAlt, defaultBackground]);

  useEffect(() => {
    let active = true;
    void loadBackgroundImage().then((blob) => {
      if (!active) return;
      if (!blob) {
        setCustomPhoto(null);
        return;
      }
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      const image = new Image();
      image.onload = () => {
        if (active) setCustomPhoto(image);
        URL.revokeObjectURL(url);
      };
      image.onerror = () => {
        if (active) setError('Saved background image could not be decoded.');
        URL.revokeObjectURL(url);
      };
      image.src = url;
    }).catch(() => {
      if (active) setError('Saved background image could not be loaded.');
    });

    return () => {
      active = false;
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    };
  }, [photoVersion]);

  useEffect(() => {
    let active = true;
    if (settings.themeId === 'default') {
      setBackgroundImage(null);
      return () => {
        active = false;
      };
    }
    if (settings.themeId === 'custom') {
      setBackgroundImage(customPhoto);
      return () => {
        active = false;
      };
    }

    const image = new Image();
    image.onload = () => {
      if (active) setBackgroundImage(image);
    };
    image.onerror = () => {
      if (active) setError('Selected theme background could not be decoded.');
    };
    image.src = getAppearancePresetDataUrl(settings.themeId);
    return () => {
      active = false;
    };
  }, [settings.themeId, customPhoto]);

  const updateSettings = useCallback((patch: Partial<AppearanceSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const selectPhoto = useCallback(async (file: File) => {
    setError(null);
    const accents = await sampleImageAccents(file);
    await saveBackgroundImage(file);
    updateSettings({
      themeId: 'custom',
      dim: 55,
      accentPrimary: accents[0],
      accentSecondary: accents[1],
    });
    setPhotoVersion((version) => version + 1);
  }, [updateSettings]);

  const selectPreset = useCallback((themeId: AppearanceSettings['themeId']) => {
    if (themeId === 'custom') {
      if (!customPhoto) return;
      updateSettings({ themeId: 'custom', dim: 55 });
      return;
    }
    if (isAppearancePresetId(themeId)) {
      const preset = getAppearancePreset(themeId);
      updateSettings({
        themeId,
        dim: preset.dim,
        blur: 0,
        photoPositionX: 50,
        photoPositionY: 50,
        accentPrimary: preset.accentPrimary,
        accentSecondary: preset.accentSecondary,
      });
      return;
    }
    updateSettings({
      themeId: 'default',
      dim: 55,
      blur: 0,
      photoPositionX: 50,
      photoPositionY: 50,
      accentPrimary: null,
      accentSecondary: null,
    });
  }, [customPhoto, updateSettings]);

  const reset = useCallback(async () => {
    await removeBackgroundImage();
    setCustomPhoto(null);
    setBackgroundImage(null);
    updateSettings({
      themeId: 'default',
      dim: 55,
      blur: 0,
      preserveDefaultAccents: true,
      accentPrimary: null,
      accentSecondary: null,
      photoPositionX: 50,
      photoPositionY: 50,
    });
    setPhotoVersion((version) => version + 1);
  }, [updateSettings]);

  return {
    settings,
    photo: backgroundImage,
    hasCustomPhoto: customPhoto !== null,
    lightTheme: settings.themeId === 'warm-light',
    error,
    updateSettings,
    selectPhoto,
    selectPreset,
    reset,
  };
}
