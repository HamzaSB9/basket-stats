import { useSyncExternalStore } from 'react';
import type { Match, Settings } from './model';

/**
 * All data lives in localStorage on the phone. Every mutation is written
 * synchronously, so a tap is saved even if the app is closed right after.
 */
const KEY = 'basket-stats:v1';

export interface Data {
  version: 1;
  settings: Settings;
  matches: Match[];
}

const DEFAULT: Data = {
  version: 1,
  settings: { playerName: '', quarterLength: 10 },
  matches: [],
};

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT);
    const parsed = JSON.parse(raw) as Data;
    return { ...DEFAULT, ...parsed, settings: { ...DEFAULT.settings, ...parsed.settings } };
  } catch {
    return structuredClone(DEFAULT);
  }
}

let data: Data = load();
const listeners = new Set<() => void>();

function emit() {
  localStorage.setItem(KEY, JSON.stringify(data));
  listeners.forEach((l) => l());
}

export function useData(): Data {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => data,
  );
}

export function getData(): Data {
  return data;
}

export function updateSettings(patch: Partial<Settings>) {
  data = { ...data, settings: { ...data.settings, ...patch } };
  emit();
}

export function saveMatch(m: Match) {
  const exists = data.matches.some((x) => x.id === m.id);
  data = {
    ...data,
    matches: exists ? data.matches.map((x) => (x.id === m.id ? m : x)) : [...data.matches, m],
  };
  emit();
}

export function updateMatch(id: string, fn: (m: Match) => Match) {
  const m = data.matches.find((x) => x.id === id);
  if (m) saveMatch(fn(m));
}

export function deleteMatch(id: string) {
  data = { ...data, matches: data.matches.filter((x) => x.id !== id) };
  emit();
}

export function exportJson(): string {
  return JSON.stringify(data, null, 2);
}

export function importJson(text: string): number {
  const parsed = JSON.parse(text) as Data;
  if (!parsed || !Array.isArray(parsed.matches)) throw new Error('Fichier invalide');
  data = { ...DEFAULT, ...parsed, settings: { ...DEFAULT.settings, ...parsed.settings } };
  emit();
  return data.matches.length;
}

/** Asks the browser not to evict our storage (helps on iOS and Android). */
export function requestPersistence() {
  navigator.storage?.persist?.().catch(() => undefined);
}
