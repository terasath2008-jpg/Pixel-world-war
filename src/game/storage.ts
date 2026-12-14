import { PersonalRecords } from './types';

const RECORDS_KEY = 'pixel_world_war_records_v1';
const MUTE_KEY = 'pixel_world_war_muted_v1';

export const DEFAULT_RECORDS: PersonalRecords = {
  bestConquests: 0,
  bestLandPct: 0,
  gamesPlayed: 0,
  victories: 0,
};

export function loadRecords(): PersonalRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<PersonalRecords>;
    return {
      bestConquests: Math.max(0, Number(parsed.bestConquests) || 0),
      bestLandPct: Math.max(0, Math.min(100, Number(parsed.bestLandPct) || 0)),
      gamesPlayed: Math.max(0, Number(parsed.gamesPlayed) || 0),
      victories: Math.max(0, Number(parsed.victories) || 0),
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveRecords(records: PersonalRecords): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function serializeRecords(records: PersonalRecords): string {
  return JSON.stringify(records);
}

export function parseAndRestoreRecords(raw: string): PersonalRecords | null {
  try {
    const parsed = JSON.parse(raw.trim()) as Partial<PersonalRecords>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    if (typeof parsed.bestConquests !== 'number' && typeof parsed.bestLandPct !== 'number') {
      return null;
    }
    const restored: PersonalRecords = {
      bestConquests: Math.max(0, Math.floor(Number(parsed.bestConquests) || 0)),
      bestLandPct: Math.max(0, Math.min(100, Number(parsed.bestLandPct) || 0)),
      gamesPlayed: Math.max(0, Math.floor(Number(parsed.gamesPlayed) || 0)),
      victories: Math.max(0, Math.floor(Number(parsed.victories) || 0)),
    };
    saveRecords(restored);
    return restored;
  } catch {
    return null;
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore
  }
}
