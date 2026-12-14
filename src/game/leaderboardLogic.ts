import { LeaderboardEntry, PendingLeaderboardRecord } from './types';

export function shouldReplaceBestRecord(existingBestPct: number | null | undefined, candidatePct: number): boolean {
  if (!Number.isFinite(candidatePct) || candidatePct <= 0 || candidatePct > 100) return false;
  if (existingBestPct === null || existingBestPct === undefined || !Number.isFinite(existingBestPct)) {
    return true;
  }
  return candidatePct > existingBestPct;
}

export function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.bestLandPct !== a.bestLandPct) {
      return b.bestLandPct - a.bestLandPct;
    }
    if (a.achievedAtMs !== b.achievedAtMs) {
      return a.achievedAtMs - b.achievedAtMs;
    }
    return a.uid.localeCompare(b.uid);
  });
}

export function formatLandPctTwoDecimals(pct: number): string {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  return `${clamped.toFixed(2)}%`;
}

export function sanitizeDisplayName(rawName: string | null | undefined, rawEmail?: string | null): string {
  let base = (rawName ?? '').trim();
  if (!base && rawEmail) {
    const at = rawEmail.indexOf('@');
    base = (at > 0 ? rawEmail.slice(0, at) : rawEmail).trim();
  }
  // Never expose an email address in public leaderboard display names
  if (base.includes('@')) {
    const at = base.indexOf('@');
    base = base.slice(0, at).trim();
  }
  const cleaned = base.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) return 'Commander';
  return cleaned.slice(0, 40);
}

export function mergePendingRecord(
  current: PendingLeaderboardRecord | null,
  candidate: PendingLeaderboardRecord
): PendingLeaderboardRecord | null {
  if (!Number.isFinite(candidate.bestLandPct) || candidate.bestLandPct <= 0 || candidate.bestLandPct > 100) {
    return current;
  }
  if (!current || candidate.bestLandPct > current.bestLandPct) {
    return {
      bestLandPct: candidate.bestLandPct,
      startingNationName: candidate.startingNationName.slice(0, 64),
      startingNationCode: candidate.startingNationCode.toUpperCase().slice(0, 4),
      capturedAtMs: candidate.capturedAtMs,
    };
  }
  return current;
}
