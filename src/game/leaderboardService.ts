import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  mergePendingRecord,
  sanitizeDisplayName,
  shouldReplaceBestRecord,
  sortLeaderboardEntries,
} from './leaderboardLogic';
import type { LeaderboardEntry, PendingLeaderboardRecord } from './types';

const COLLECTION_PATH = 'leaderboard';
const PENDING_RECORD_KEY = 'pixel_world_war_pending_lb_v1';
export const LEADERBOARD_PAGE_SIZE = 20;

export type SyncStatus = 'idle' | 'saving' | 'pending' | 'synced' | 'error';

export interface LeaderboardPageResult {
  entries: LeaderboardEntry[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  startRank: number;
}

export interface MyRankResult {
  entry: LeaderboardEntry | null;
  rank: number | null;
  higherCount: number;
}

export function loadPendingLeaderboardRecord(): PendingLeaderboardRecord | null {
  try {
    const raw = localStorage.getItem(PENDING_RECORD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingLeaderboardRecord>;
    if (
      typeof parsed.bestLandPct !== 'number' ||
      !Number.isFinite(parsed.bestLandPct) ||
      parsed.bestLandPct <= 0 ||
      parsed.bestLandPct > 100 ||
      typeof parsed.startingNationName !== 'string' ||
      !parsed.startingNationName
    ) {
      return null;
    }
    return {
      bestLandPct: parsed.bestLandPct,
      startingNationName: parsed.startingNationName.slice(0, 64),
      startingNationCode: String(parsed.startingNationCode || 'XX')
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 4) || 'XX',
      capturedAtMs: Number(parsed.capturedAtMs) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function savePendingLeaderboardRecord(record: PendingLeaderboardRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(PENDING_RECORD_KEY);
    } else {
      localStorage.setItem(PENDING_RECORD_KEY, JSON.stringify(record));
    }
  } catch {
    // Ignore storage errors
  }
}

export function queuePendingLeaderboardRecord(
  candidate: PendingLeaderboardRecord
): PendingLeaderboardRecord | null {
  const existing = loadPendingLeaderboardRecord();
  const merged = mergePendingRecord(existing, candidate);
  if (merged && (!existing || merged.bestLandPct > existing.bestLandPct)) {
    savePendingLeaderboardRecord(merged);
  }
  return merged;
}

function docToLeaderboardEntry(snap: QueryDocumentSnapshot<DocumentData>): LeaderboardEntry | null {
  const data = snap.data();
  const bestLandPct = Number(data.bestLandPct);
  if (!Number.isFinite(bestLandPct) || bestLandPct <= 0 || bestLandPct > 100) {
    return null;
  }
  const ts = data.achievedAt instanceof Timestamp ? data.achievedAt.toMillis() : Number(data.achievedAt) || 0;
  return {
    uid: String(data.uid || snap.id),
    displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : 'Commander'),
    bestLandPct,
    startingNationName: String(data.startingNationName || 'Unknown').slice(0, 64),
    startingNationCode: String(data.startingNationCode || 'XX').toUpperCase().slice(0, 4),
    achievedAtMs: ts,
  };
}

function isMissingIndexError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const code = (err as { code?: string } | null)?.code;
  return code === 'failed-precondition' || msg.includes('requires an index');
}

function assertOnline(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Client is offline');
  }
}

async function withNetworkTimeout<T>(promise: Promise<T>, timeoutMs = 9000): Promise<T> {
  assertOnline();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Network request timed out'));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function fetchLeaderboardPage(
  pageSize = LEADERBOARD_PAGE_SIZE,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null,
  startRank = 1
): Promise<LeaderboardPageResult> {
  const colRef = collection(db, COLLECTION_PATH);
  const runQuery = async (withTieOrder: boolean) => {
    const constraints = [
      where('bestLandPct', '>', 0),
      where('bestLandPct', '<=', 100),
      orderBy('bestLandPct', 'desc'),
      ...(withTieOrder ? [orderBy('achievedAt', 'asc')] : []),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(pageSize + 1),
    ];
    return withNetworkTimeout(getDocsFromServer(query(colRef, ...constraints)));
  };

  let snap;
  try {
    try {
      snap = await runQuery(true);
    } catch (err) {
      if (isMissingIndexError(err)) {
        snap = await runQuery(false);
      } else {
        throw err;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }

  const docs = snap.docs;
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  const rawEntries = pageDocs
    .map(docToLeaderboardEntry)
    .filter((entry): entry is LeaderboardEntry => entry !== null);

  return {
    entries: sortLeaderboardEntries(rawEntries),
    nextCursor: hasMore ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
    startRank,
  };
}

export async function fetchMyEntry(uid: string): Promise<LeaderboardEntry | null> {
  const path = `${COLLECTION_PATH}/${uid}`;
  let snap;
  try {
    snap = await withNetworkTimeout(getDocFromServer(doc(db, COLLECTION_PATH, uid)));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
  if (!snap.exists()) return null;
  const data = snap.data();
  const bestLandPct = Number(data.bestLandPct);
  if (!Number.isFinite(bestLandPct) || bestLandPct <= 0 || bestLandPct > 100) {
    return null;
  }
  const ts = data.achievedAt instanceof Timestamp ? data.achievedAt.toMillis() : Number(data.achievedAt) || 0;
  return {
    uid: String(data.uid || snap.id),
    displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : 'Commander'),
    bestLandPct,
    startingNationName: String(data.startingNationName || 'Unknown').slice(0, 64),
    startingNationCode: String(data.startingNationCode || 'XX').toUpperCase().slice(0, 4),
    achievedAtMs: ts,
  };
}

export async function fetchMyRankAndEntry(uid: string): Promise<MyRankResult> {
  const entry = await fetchMyEntry(uid);
  if (!entry) {
    return { entry: null, rank: null, higherCount: 0 };
  }

  const colRef = collection(db, COLLECTION_PATH);
  let higherCount = 0;
  let earlierTieCount = 0;

  if (entry.bestLandPct < 100) {
    try {
      const higherSnap = await withNetworkTimeout(
        getCountFromServer(
          query(
            colRef,
            where('bestLandPct', '>', entry.bestLandPct),
            where('bestLandPct', '<=', 100)
          )
        )
      );
      higherCount = higherSnap.data().count;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
    }
  }

  try {
    const tiesSnap = await withNetworkTimeout(
      getDocsFromServer(
        query(colRef, where('bestLandPct', '==', entry.bestLandPct), limit(100))
      )
    );
    for (const d of tiesSnap.docs) {
      if (d.id === uid) continue;
      const parsed = docToLeaderboardEntry(d);
      if (parsed && parsed.achievedAtMs > 0 && entry.achievedAtMs > 0 && parsed.achievedAtMs < entry.achievedAtMs) {
        earlierTieCount++;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }

  return {
    entry,
    rank: higherCount + earlierTieCount + 1,
    higherCount,
  };
}

export async function fetchLeaderboardSliceFromScore(
  maxScorePct: number,
  pageSize = LEADERBOARD_PAGE_SIZE,
  startRank = 1
): Promise<LeaderboardPageResult> {
  const colRef = collection(db, COLLECTION_PATH);
  const runQuery = async (withTieOrder: boolean) =>
    withNetworkTimeout(
      getDocsFromServer(
        query(
          colRef,
          where('bestLandPct', '>', 0),
          where('bestLandPct', '<=', maxScorePct),
          orderBy('bestLandPct', 'desc'),
          ...(withTieOrder ? [orderBy('achievedAt', 'asc')] : []),
          limit(pageSize + 1)
        )
      )
    );

  let snap;
  try {
    try {
      snap = await runQuery(true);
    } catch (err) {
      if (isMissingIndexError(err)) {
        snap = await runQuery(false);
      } else {
        throw err;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }

  const docs = snap.docs;
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  const rawEntries = pageDocs
    .map(docToLeaderboardEntry)
    .filter((entry): entry is LeaderboardEntry => entry !== null);

  return {
    entries: sortLeaderboardEntries(rawEntries),
    nextCursor: hasMore ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
    startRank,
  };
}

export async function submitBestRecord(
  user: User,
  candidate: PendingLeaderboardRecord
): Promise<{
  outcome: 'created' | 'updated' | 'kept_existing' | 'invalid';
  cloudBestPct: number;
}> {
  if (
    !Number.isFinite(candidate.bestLandPct) ||
    candidate.bestLandPct <= 0 ||
    candidate.bestLandPct > 100
  ) {
    return { outcome: 'invalid', cloudBestPct: 0 };
  }

  const path = `${COLLECTION_PATH}/${user.uid}`;
  const docRef = doc(db, COLLECTION_PATH, user.uid);
  const existing = await fetchMyEntry(user.uid);

  if (existing && !shouldReplaceBestRecord(existing.bestLandPct, candidate.bestLandPct)) {
    return { outcome: 'kept_existing', cloudBestPct: existing.bestLandPct };
  }

  const displayName = sanitizeDisplayName(user.displayName, user.email);
  const startingNationName = candidate.startingNationName.trim().slice(0, 64) || 'Unknown';
  const startingNationCode =
    candidate.startingNationCode
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'XX';

  if (!existing) {
    try {
      await setDoc(docRef, {
        uid: user.uid,
        displayName,
        bestLandPct: candidate.bestLandPct,
        startingNationName,
        startingNationCode,
        achievedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { outcome: 'created', cloudBestPct: candidate.bestLandPct };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  try {
    await updateDoc(docRef, {
      displayName,
      bestLandPct: candidate.bestLandPct,
      startingNationName,
      startingNationCode,
      achievedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { outcome: 'updated', cloudBestPct: candidate.bestLandPct };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
