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

export function getPlayerLevel(totalMinutes: number): number {
  return Math.floor(Math.max(0, totalMinutes) / 300) + 1;
}
