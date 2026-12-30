import { isAppearancePresetId } from './appearanceThemes';

export type AppearanceThemeId = 'default' | 'custom' | import('./appearanceThemes').AppearancePresetId;

export interface AppearanceSettings {
  themeId: AppearanceThemeId;
  dim: number;
  blur: number;
  preserveDefaultAccents: boolean;
  accentPrimary: string | null;
  accentSecondary: string | null;
  photoPositionX: number;
  photoPositionY: number;
}

const SETTINGS_KEY = 'letree.appearance.v1';
const DATABASE_NAME = 'letree-appearance';
const STORE_NAME = 'images';
const BACKGROUND_KEY = 'custom-background';
const MAX_BACKGROUND_BYTES = 15 * 1024 * 1024;
const DEFAULT_SETTINGS: AppearanceSettings = {
  themeId: 'default',
  dim: 55,
  blur: 0,
  preserveDefaultAccents: false,
  accentPrimary: null,
  accentSecondary: null,
  photoPositionX: 50,
  photoPositionY: 50,
};

export function loadAppearanceSettings(): AppearanceSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const value = JSON.parse(raw) as Partial<AppearanceSettings>;
    const dim = Number(value.dim);
    const blur = Number(value.blur);
    return {
      dim: Number.isFinite(dim) ? Math.min(80, Math.max(0, dim)) : DEFAULT_SETTINGS.dim,
      blur: Number.isFinite(blur) ? Math.min(12, Math.max(0, blur)) : DEFAULT_SETTINGS.blur,
      themeId:
        value.themeId === 'default' || value.themeId === 'custom' || isAppearancePresetId(value.themeId)
          ? value.themeId
          : DEFAULT_SETTINGS.themeId,
      preserveDefaultAccents: Boolean(value.preserveDefaultAccents),
      accentPrimary: isHexColor(value.accentPrimary) ? value.accentPrimary : null,
      accentSecondary: isHexColor(value.accentSecondary) ? value.accentSecondary : null,
      photoPositionX: Number.isFinite(Number(value.photoPositionX))
        ? Math.min(100, Math.max(0, Number(value.photoPositionX)))
        : DEFAULT_SETTINGS.photoPositionX,
      photoPositionY: Number.isFinite(Number(value.photoPositionY))
        ? Math.min(100, Math.max(0, Number(value.photoPositionY)))
        : DEFAULT_SETTINGS.photoPositionY,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppearanceSettings(settings: AppearanceSettings): void {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is unavailable'));
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open appearance database'));
  });
}

function withImageStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then((database) => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const request = operation(transaction.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not update appearance image'));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error ?? new Error('Appearance image transaction failed'));
  }));
}

export async function saveBackgroundImage(file: File): Promise<void> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP image');
  }
  if (file.size === 0 || file.size > MAX_BACKGROUND_BYTES) {
    throw new Error('Image size must be under 15 MB');
  }
  await withImageStore('readwrite', (store) => store.put(file, BACKGROUND_KEY));
}

export function loadBackgroundImage(): Promise<Blob | undefined> {
  return withImageStore('readonly', (store) => store.get(BACKGROUND_KEY));
}

export function removeBackgroundImage(): Promise<void> {
  return withImageStore('readwrite', (store) => store.delete(BACKGROUND_KEY));
}

export async function sampleImageAccents(file: File): Promise<readonly [string, string]> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not decode selected image'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not sample image colors');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors: Array<{ hex: string; saturation: number; hue: number }> = [];
    for (let index = 0; index < pixels.length; index += 16) {
      const red = pixels[index] / 255;
      const green = pixels[index + 1] / 255;
      const blue = pixels[index + 2] / 255;
      const high = Math.max(red, green, blue);
      const low = Math.min(red, green, blue);
      const delta = high - low;
      if (high < 0.2 || high > 0.98 || delta < 0.12) continue;
      const saturation = high === 0 ? 0 : delta / high;
      const hue =
        high === red ? ((green - blue) / delta) % 6 :
          high === green ? (blue - red) / delta + 2 :
            (red - green) / delta + 4;
      const hex = `#${[pixels[index], pixels[index + 1], pixels[index + 2]]
        .map((channel) => Math.round(channel).toString(16).padStart(2, '0'))
        .join('')}`;
      colors.push({ hex, saturation, hue: (hue * 60 + 360) % 360 });
    }
    colors.sort((a, b) => b.saturation - a.saturation);
    const primary = colors[0]?.hex ?? '#38bdf8';
    const secondary = colors.find((color) => Math.abs(color.hue - (colors[0]?.hue ?? 0)) > 40)?.hex ?? '#f5b942';
    return [primary, secondary];
  } finally {
    URL.revokeObjectURL(url);
  }
}
