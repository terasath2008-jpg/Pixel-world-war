import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatLandPctTwoDecimals,
  mergePendingRecord,
  sanitizeDisplayName,
  shouldReplaceBestRecord,
  sortLeaderboardEntries,
} from './leaderboardLogic';
import type { LeaderboardEntry } from './types';

test('shouldReplaceBestRecord enforces strictly greater score replacement', () => {
  assert.equal(shouldReplaceBestRecord(null, 5.125), true);
  assert.equal(shouldReplaceBestRecord(undefined, 0.01), true);
  assert.equal(shouldReplaceBestRecord(5.125, 5.125), false);
  assert.equal(shouldReplaceBestRecord(5.125, 5.1249999), false);
  assert.equal(shouldReplaceBestRecord(5.125, 5.1250001), true);
  assert.equal(shouldReplaceBestRecord(5.125, 0), false);
  assert.equal(shouldReplaceBestRecord(5.125, -1), false);
  assert.equal(shouldReplaceBestRecord(5.125, 100.01), false);
  assert.equal(shouldReplaceBestRecord(99.9, 100), true);
});

test('sortLeaderboardEntries ranks by full precision descending and earlier timestamp on ties', () => {
  const entries: LeaderboardEntry[] = [
    {
      uid: 'u3',
      displayName: 'LaterTie',
      bestLandPct: 12.341,
      startingNationName: 'France',
      startingNationCode: 'FR',
      achievedAtMs: 2000,
    },
    {
      uid: 'u1',
      displayName: 'EarlierTie',
      bestLandPct: 12.341,
      startingNationName: 'Brazil',
      startingNationCode: 'BR',
      achievedAtMs: 1000,
    },
    {
      uid: 'u2',
      displayName: 'SlightlyHigherFullPrecision',
      bestLandPct: 12.344,
      startingNationName: 'Japan',
      startingNationCode: 'JP',
      achievedAtMs: 5000,
    },
  ];

  const sorted = sortLeaderboardEntries(entries);
  assert.deepEqual(
    sorted.map((e) => e.uid),
    ['u2', 'u1', 'u3']
  );
  // Both u2 and u1 format to 12.34% visually while full precision determines rank order
  assert.equal(formatLandPctTwoDecimals(sorted[0].bestLandPct), '12.34%');
  assert.equal(formatLandPctTwoDecimals(sorted[1].bestLandPct), '12.34%');
});

test('sanitizeDisplayName strips private emails and normalizes fallback names', () => {
  assert.equal(sanitizeDisplayName('  Alex   Commander ', 'alex@example.com'), 'Alex   Commander');
  assert.equal(sanitizeDisplayName('alex@example.com', 'alex@example.com'), 'alex');
  assert.equal(sanitizeDisplayName('', 'player123@gmail.com'), 'player123');
  assert.equal(sanitizeDisplayName('', ''), 'Commander');
  assert.equal(sanitizeDisplayName('A'.repeat(60)).length, 40);
});

test('mergePendingRecord preserves highest score and its starting country', () => {
  const first = mergePendingRecord(null, {
    bestLandPct: 10.5,
    startingNationName: 'Brazil',
    startingNationCode: 'BR',
    capturedAtMs: 1000,
  });
  assert.ok(first);
  assert.equal(first.bestLandPct, 10.5);
  assert.equal(first.startingNationName, 'Brazil');

  // Equal or lower score does NOT overwrite existing pending record or starting country
  const sameOrLower = mergePendingRecord(first, {
    bestLandPct: 10.5,
    startingNationName: 'France',
    startingNationCode: 'FR',
    capturedAtMs: 2000,
  });
  assert.equal(sameOrLower?.bestLandPct, 10.5);
  assert.equal(sameOrLower?.startingNationName, 'Brazil');

  // Strictly higher score replaces both score and starting country from that run
  const higher = mergePendingRecord(sameOrLower, {
    bestLandPct: 10.5001,
    startingNationName: 'Japan',
    startingNationCode: 'JP',
    capturedAtMs: 3000,
  });
  assert.equal(higher?.bestLandPct, 10.5001);
  assert.equal(higher?.startingNationName, 'Japan');
});
