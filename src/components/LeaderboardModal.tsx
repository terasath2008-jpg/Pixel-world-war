import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Crosshair,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { formatLandPctTwoDecimals, sanitizeDisplayName } from '../game/leaderboardLogic';
import {
  fetchLeaderboardPage,
  fetchLeaderboardSliceFromScore,
  fetchMyRankAndEntry,
  LEADERBOARD_PAGE_SIZE,
  type SyncStatus,
} from '../game/leaderboardService';
import type { LeaderboardEntry, PendingLeaderboardRecord } from '../game/types';

interface LeaderboardModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  pendingRecord: PendingLeaderboardRecord | null;
  syncStatus: SyncStatus;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRetrySync: () => Promise<void>;
}

type LoadState = 'loading' | 'ready' | 'error';

export function LeaderboardModal({
  open,
  user,
  authReady,
  pendingRecord,
  syncStatus,
  onClose,
  onSignIn,
  onSignOut,
  onRetrySync,
}: LeaderboardModalProps) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [rankOffset, setRankOffset] = useState<number>(1);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [myRank, setMyRank] = useState<number | null>(null);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [findingMyRank, setFindingMyRank] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [pulseMyRow, setPulseMyRow] = useState(false);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const myRowRef = useRef<HTMLDivElement | null>(null);

  const loadTopPage = useCallback(async () => {
    setLoadState('loading');
    setStatusBanner(null);
    try {
      const page = await fetchLeaderboardPage(LEADERBOARD_PAGE_SIZE, null, 1);
      setEntries(page.entries);
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
      setRankOffset(1);
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, []);

  const refreshMyRankSummary = useCallback(async (uid: string) => {
    try {
      const res = await fetchMyRankAndEntry(uid);
      setMyEntry(res.entry);
      setMyRank(res.rank);
      return res;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadTopPage();
    if (user) {
      void refreshMyRankSummary(user.uid);
    } else {
      setMyEntry(null);
      setMyRank(null);
    }
  }, [open, user, loadTopPage, refreshMyRankSummary]);

  const scrollToMyRow = useCallback(() => {
    requestAnimationFrame(() => {
      if (myRowRef.current) {
        myRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setPulseMyRow(true);
        setTimeout(() => setPulseMyRow(false), 1600);
      }
    });
  }, []);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || !cursor) return;
    setLoadingMore(true);
    try {
      const page = await fetchLeaderboardPage(
        LEADERBOARD_PAGE_SIZE,
        cursor,
        rankOffset + entries.length
      );
      setEntries((prev) => {
        const seen = new Set(prev.map((e) => e.uid));
        const next = [...prev];
        for (const item of page.entries) {
          if (!seen.has(item.uid)) next.push(item);
        }
        return next;
      });
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch {
      setStatusBanner('Connection error loading more rankings. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleMyRank = async () => {
    if (!user) {
      setStatusBanner('Sign in with Google to save your record and jump to your rank.');
      return;
    }
    setFindingMyRank(true);
    setStatusBanner(null);
    try {
      if (pendingRecord) {
        await onRetrySync();
      }
      const res = await refreshMyRankSummary(user.uid);
      if (!res || !res.entry || res.rank === null) {
        setStatusBanner('No saved global record yet. Capture territory in a match to rank!');
        return;
      }

      const targetRank = res.rank;
      const alreadyLoaded = entries.some((e) => e.uid === user.uid);
      if (alreadyLoaded) {
        scrollToMyRow();
        return;
      }

      if (targetRank <= 160) {
        // Load pages sequentially from the current cursor (or top if starting from an offset)
        let accumulated = rankOffset === 1 ? [...entries] : [];
        let nextCur = rankOffset === 1 ? cursor : null;
        let more = rankOffset === 1 ? hasMore : true;

        if (rankOffset !== 1) {
          const first = await fetchLeaderboardPage(LEADERBOARD_PAGE_SIZE, null, 1);
          accumulated = first.entries;
          nextCur = first.nextCursor;
          more = first.hasMore;
        }

        while (!accumulated.some((e) => e.uid === user.uid) && more && accumulated.length < 180) {
          const nextPage = await fetchLeaderboardPage(
            LEADERBOARD_PAGE_SIZE,
            nextCur,
            accumulated.length + 1
          );
          const seen = new Set(accumulated.map((e) => e.uid));
          for (const item of nextPage.entries) {
            if (!seen.has(item.uid)) accumulated.push(item);
          }
          nextCur = nextPage.nextCursor;
          more = nextPage.hasMore;
        }

        setEntries(accumulated);
        setCursor(nextCur);
        setHasMore(more);
        setRankOffset(1);
        setLoadState('ready');
        scrollToMyRow();
        return;
      }

      // Far down the global list: jump directly to slice around player's score
      const slice = await fetchLeaderboardSliceFromScore(
        res.entry.bestLandPct,
        LEADERBOARD_PAGE_SIZE,
        res.higherCount + 1
      );
      setEntries(slice.entries);
      setCursor(slice.nextCursor);
      setHasMore(slice.hasMore);
      setRankOffset(res.higherCount + 1);
      setLoadState('ready');
      scrollToMyRow();
    } catch {
      setStatusBanner('Could not locate your rank right now. Check connection and retry.');
    } finally {
      setFindingMyRank(false);
    }
  };

  const handleSignInClick = async () => {
    setSigningIn(true);
    setStatusBanner(null);
    try {
      await onSignIn();
    } catch {
      setStatusBanner('Sign-in was cancelled or blocked. Try again to publish your score.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!open) return null;

  const publicName = user ? sanitizeDisplayName(user.displayName, user.email) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global All-Time Leaderboard"
      data-testid="leaderboard-modal"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-2.5 py-3 sm:px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pixel-panel w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-5 border-b-2 border-slate-700 bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-extrabold text-amber-300 pixel-outline leading-tight truncate">
                GLOBAL LEADERBOARD
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                All-Time Best World Land %
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Leaderboard"
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-100 px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        {/* Player Identity + Pending Sync Strip */}
        <div className="px-3.5 py-2 sm:px-5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          {!authReady ? (
            <span className="text-slate-400">Checking account...</span>
          ) : user ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-slate-400">Commander:</span>
              <span className="font-extrabold text-amber-300 truncate max-w-[160px] sm:max-w-[240px]">
                {publicName}
              </span>
              {myRank !== null && myEntry && (
                <span className="bg-amber-400/15 border border-amber-400/50 text-amber-200 px-1.5 py-0.5 text-[11px] font-bold tabular-nums">
                  #{myRank} · {formatLandPctTwoDecimals(myEntry.bestLandPct)}
                </span>
              )}
            </div>
          ) : (
            <div className="text-slate-300 text-[11px] sm:text-xs">
              Sign in with Google to save your all-time record globally.
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {user ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 text-[11px] font-bold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleSignInClick()}
                className="pixel-btn bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1 text-xs font-extrabold flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{signingIn ? 'Signing In...' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Pending Record Alert (if waiting to sync or retry) */}
        {pendingRecord && (
          <div className="px-3.5 py-2 sm:px-5 bg-amber-500/10 border-b border-amber-400/40 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs shrink-0">
            <div className="text-amber-200 font-bold">
              {user
                ? syncStatus === 'saving'
                  ? `Saving ${formatLandPctTwoDecimals(pendingRecord.bestLandPct)} (${pendingRecord.startingNationName})...`
                  : `Pending save: ${formatLandPctTwoDecimals(pendingRecord.bestLandPct)} (${pendingRecord.startingNationName}) — will retry automatically`
                : `Unsaved peak: ${formatLandPctTwoDecimals(pendingRecord.bestLandPct)} (${pendingRecord.startingNationName}) — Sign in to save`}
            </div>
            {user && (
              <button
                type="button"
                disabled={syncStatus === 'saving'}
                onClick={() => void onRetrySync().then(() => refreshMyRankSummary(user.uid))}
                className="pixel-btn bg-amber-400 hover:bg-amber-300 text-slate-950 px-2 py-0.5 text-[11px] font-extrabold"
              >
                Retry Save
              </button>
            )}
          </div>
        )}

        {/* Toolbar */}
        <div className="px-3.5 py-2 sm:px-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/40 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={findingMyRank || loadState === 'loading'}
              onClick={() => void handleMyRank()}
              className="pixel-btn bg-sky-500 hover:bg-sky-400 text-slate-950 px-2.5 py-1 text-xs font-extrabold flex items-center gap-1.5"
            >
              {findingMyRank ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>My Rank</span>
            </button>

            {rankOffset > 1 && (
              <button
                type="button"
                onClick={() => void loadTopPage()}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 text-xs font-bold"
              >
                Back to Top
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={loadState === 'loading'}
            onClick={() => {
              void loadTopPage();
              if (user) void refreshMyRankSummary(user.uid);
            }}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 text-xs font-bold flex items-center gap-1"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadState === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>

        {statusBanner && (
          <div className="px-3.5 py-1.5 sm:px-5 bg-slate-900 border-b border-slate-700 text-xs font-bold text-amber-300 shrink-0">
            {statusBanner}
          </div>
        )}

        {/* Table Header */}
        <div className="grid grid-cols-[52px_1fr_92px] sm:grid-cols-[64px_1fr_170px_104px] gap-2 px-3.5 py-2 sm:px-5 bg-slate-900/90 border-b border-slate-700 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0">
          <div>Rank</div>
          <div>Player</div>
          <div className="hidden sm:block">Starting Nation</div>
          <div className="text-right">Best Land</div>
        </div>

        {/* Scrollable Body */}
        <div
          ref={listContainerRef}
          className="flex-1 min-h-[220px] overflow-y-auto touch-pan-y divide-y divide-slate-800/80"
        >
          {loadState === 'loading' && (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-2.5">
              <Loader2 className="w-7 h-7 text-amber-300 animate-spin" aria-hidden="true" />
              <div className="text-sm font-bold text-slate-200">Loading global rankings...</div>
            </div>
          )}

          {loadState === 'error' && (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-3">
              <AlertTriangle className="w-8 h-8 text-red-400" aria-hidden="true" />
              <div>
                <div className="text-sm font-extrabold text-red-300 mb-1">
                  Connection Problem
                </div>
                <p className="text-xs text-slate-300 max-w-sm">
                  Unable to load the global leaderboard right now. Check your connection and try again.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadTopPage()}
                className="pixel-btn bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {loadState === 'ready' && entries.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-3">
              <Trophy className="w-8 h-8 text-amber-300/70" aria-hidden="true" />
              <div>
                <div className="text-sm font-extrabold text-amber-200 mb-1">
                  No Global Records Yet
                </div>
                <p className="text-xs text-slate-400 max-w-sm">
                  Pick a nation, capture territory, and sign in to claim #1 on the world leaderboard!
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadTopPage()}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 text-xs font-bold"
              >
                Check Again
              </button>
            </div>
          )}

          {loadState === 'ready' &&
            entries.map((entry, idx) => {
              const rank = rankOffset + idx;
              const isMe = Boolean(user && entry.uid === user.uid);
              const rankColor =
                rank === 1
                  ? 'text-yellow-300'
                  : rank === 2
                    ? 'text-slate-200'
                    : rank === 3
                      ? 'text-amber-500'
                      : 'text-slate-400';

              return (
                <div
                  key={entry.uid}
                  ref={isMe ? myRowRef : undefined}
                  data-my-rank={isMe ? 'true' : undefined}
                  className={`grid grid-cols-[52px_1fr_92px] sm:grid-cols-[64px_1fr_170px_104px] items-center gap-2 px-3.5 py-2.5 sm:px-5 text-xs transition-colors ${
                    isMe
                      ? `bg-amber-400/15 border-l-4 border-amber-300 ${
                          pulseMyRow ? 'ring-2 ring-inset ring-amber-300' : ''
                        }`
                      : 'hover:bg-slate-900/60'
                  }`}
                >
                  <div className={`font-extrabold tabular-nums text-xs sm:text-sm ${rankColor}`}>
                    #{rank}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-extrabold truncate ${
                          isMe ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        {entry.displayName}
                      </span>
                      {isMe && (
                        <span className="bg-amber-300 text-slate-950 text-[10px] font-extrabold px-1 py-0.2 shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="sm:hidden text-[10px] text-slate-400 truncate mt-0.5">
                      {entry.startingNationName} ({entry.startingNationCode})
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-1.5 min-w-0 text-slate-200">
                    <span className="bg-slate-800 border border-slate-600 text-[10px] font-extrabold text-sky-300 px-1 py-0.5 shrink-0">
                      {entry.startingNationCode}
                    </span>
                    <span className="truncate font-semibold">{entry.startingNationName}</span>
                  </div>

                  <div className="text-right font-extrabold tabular-nums text-xs sm:text-sm text-amber-300">
                    {formatLandPctTwoDecimals(entry.bestLandPct)}
                  </div>
                </div>
              );
            })}

          {loadState === 'ready' && hasMore && (
            <div className="p-3 flex justify-center bg-slate-900/40">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 text-amber-200 px-4 py-1.5 text-xs font-extrabold"
              >
                {loadingMore ? 'Loading more...' : 'Load More Rankings'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
