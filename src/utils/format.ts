import type { Language } from '../types/domain';

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function isSameLocalDay(iso: string, ref: Date = new Date()): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousLocalDateKey(date: Date = new Date()): string {
  const previous = new Date(date);
  previous.setDate(previous.getDate() - 1);
  return getLocalDateKey(previous);
}

export function formatExperience(experience: number): string {
  const rounded = Math.round(Math.max(0, Number.isFinite(experience) ? experience : 0) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

export function formatDurationSparks(minutes: number, sparksWord = 'Iskier'): string {
  const m = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  const dur = h > 0 ? `${h}h ${r}m` : `${r} min`;
  return `${dur} · ${m} ${sparksWord}`;
}

export function formatShort(minutes: number): string {
  const m = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h > 0 && r > 0) return `${h}h ${r}m`;
  if (h > 0) return `${h}h`;
  return `${r}m`;
}

export function formatClock(totalSeconds: number): string {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatLocaleDate(iso: string, lang: 'pl' | 'en' = 'pl'): string {
  return new Date(iso).toLocaleDateString(lang === 'en' ? 'en-US' : 'pl-PL');
}

export function getDaysInactive(iso?: string): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

const PLAYER_RANKS: Record<Language, readonly string[]> = {
  pl: [
    'Zwykłe drzewko',
    'Dąb Dodony',
    'Drzewo Bodhi',
    'Jabłoń Hesperyd',
    'Drzewo Życia',
    'Kalpawryksza',
    'Święty jesion',
    'Irminsul',
    'Drzewo Kosmiczne',
    'Yggdrasil · Drzewo Świata',
  ],
  en: [
    'Common Sapling',
    'Oak of Dodona',
    'Bodhi Tree',
    'Apple Tree of the Hesperides',
    'Tree of Life',
    'Kalpavriksha',
    'Sacred Ash',
    'Irminsul',
    'Cosmic Tree',
    'Yggdrasil · World Tree',
  ],
};

export const EXPERIENCE_PER_STUDY_HOUR = 10;

const PLAYER_RANK_THRESHOLDS = [0, 25, 60, 110, 180, 280, 410, 570, 770, 1000] as const;

export function getPlayerLevel(experiencePoints: number): number {
  for (let index = PLAYER_RANK_THRESHOLDS.length - 1; index >= 0; index -= 1) {
    if (experiencePoints >= PLAYER_RANK_THRESHOLDS[index]) return index + 1;
  }
  return 1;
}

export function getPlayerRankThreshold(rankIndex: number): number {
  return PLAYER_RANK_THRESHOLDS[Math.max(0, Math.min(rankIndex, PLAYER_RANK_THRESHOLDS.length - 1))];
}

export function getPlayerRank(experiencePoints: number, language: Language): string {
  const level = getPlayerLevel(experiencePoints);
  return PLAYER_RANKS[language][Math.min(level - 1, PLAYER_RANKS[language].length - 1)];
}

export function getPlayerRanks(language: Language): readonly string[] {
  return PLAYER_RANKS[language];
}
