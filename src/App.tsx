import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnnouncementsOverlay } from './components/AnnouncementsOverlay';
import { GameModals } from './components/GameModals';
import { InfoPanel } from './components/InfoPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { TopRightControls } from './components/TopRightControls';
import { TouchControls } from './components/TouchControls';
import { computeProductionPerSec, GameEngine } from './game/engine';
import { auth, signInWithGoogle, signOutAccount } from './game/firebase';
import { shouldReplaceBestRecord } from './game/leaderboardLogic';
import {
  loadPendingLeaderboardRecord,
  queuePendingLeaderboardRecord,
  savePendingLeaderboardRecord,
  submitBestRecord,
  type SyncStatus,
} from './game/leaderboardService';
import { RetroAudio } from './game/sound';
import { CameraState, WorldRenderer } from './game/renderer';
import {
  DEFAULT_RECORDS,
  loadMuted,
  loadRecords,
  parseAndRestoreRecords,
  saveMuted,
  saveRecords,
} from './game/storage';
import {
  HudSnapshot,
  InputMode,
  PendingLeaderboardRecord,
  SendPercentage,
} from './game/types';
import { MAP_H, MAP_W } from './game/worldMap';

function buildSnapshot(
  engine: GameEngine,
  inputMode: InputMode,
  muted: boolean
): HudSnapshot {
  const player = engine.playerNationId !== null ? engine.nations[engine.playerNationId] : null;
  const selected = engine.selectedNationId !== null ? engine.nations[engine.selectedNationId] : null;
  const survivingNations = engine.nations.reduce((acc, n) => acc + (n.alive ? 1 : 0), 0);
  const survivingAllies = engine.getSurvivingAlliesCount();

  const isPlaying = engine.phase === 'playing';
  const selectedEnemy =
    selected !== null &&
    selected.alive &&
    selected.id !== engine.playerNationId &&
    !selected.alliedWithPlayer;

  return {
    phase: engine.phase,
    demoMode: engine.demoMode,
    muted,
    inputMode,
    sendPct: engine.sendPct,
    selectedNationId: engine.selectedNationId,
    playerNationId: engine.playerNationId,
    playerName: player ? player.name : '',
    playerTroops: player ? player.troops : 0,
    playerProdPerSec: player ? computeProductionPerSec(player.tileCount) : 0,
    playerLandPct:
      player && engine.totalLandTiles > 0
        ? (player.tileCount / engine.totalLandTiles) * 100
        : 0,
    runBestLandPct: engine.runBestLandPct,
    runStartingNationName: engine.runStartingNationName,
    runStartingNationCode: engine.runStartingNationCode,
    playerConquests: engine.playerConquests,
    conquestStreak: engine.conquestStreak,
    survivingNations,
    survivingAllies,
    helpCooldownRemaining: Math.max(0, engine.helpCooldownUntil - engine.simTime),
    selectedName: selected ? selected.name : '',
    selectedTroops: selected ? selected.troops : 0,
    selectedTiles: selected ? selected.tileCount : 0,
    selectedIsPlayer: selected !== null && selected.id === engine.playerNationId,
    selectedIsAlly: selected !== null && selected.alliedWithPlayer,
    selectedAlive: selected !== null && selected.alive,
    selectedAllyCooldown:
      selected !== null ? Math.max(0, selected.allyCooldownUntil - engine.simTime) : 0,
    canAttack: Boolean(isPlaying && selectedEnemy && player && player.troops >= 2),
    canAlly: Boolean(isPlaying && selectedEnemy),
    canHelp: Boolean(isPlaying && selectedEnemy && survivingAllies > 0),
    records: { ...engine.records },
    gameOverResult: engine.gameOverResult ? { ...engine.gameOverResult } : null,
    announcements: engine.announcements.map((a) => ({ ...a })),
  };
}

function clampCamera(cam: CameraState, viewW: number, viewH: number): void {
  const fitZoom = Math.min(viewW / MAP_W, viewH / MAP_H);
  cam.minZoom = Math.max(1.8, fitZoom * 0.92);
  cam.maxZoom = Math.max(cam.minZoom * 7, 28);
  cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom));

  const halfVisW = viewW / (2 * cam.zoom);
  const halfVisH = viewH / (2 * cam.zoom);

  if (halfVisW * 2 >= MAP_W) {
    cam.x = MAP_W * 0.5;
  } else {
    cam.x = Math.max(halfVisW * 0.65, Math.min(MAP_W - halfVisW * 0.65, cam.x));
  }

  if (halfVisH * 2 >= MAP_H) {
    cam.y = MAP_H * 0.5;
  } else {
    cam.y = Math.max(halfVisH * 0.65, Math.min(MAP_H - halfVisH * 0.65, cam.y));
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<RetroAudio | null>(null);
  const rendererRef = useRef<WorldRenderer | null>(null);

  if (!engineRef.current) {
    const eng = new GameEngine();
    eng.records = loadRecords();
    engineRef.current = eng;
  }
  if (!audioRef.current) {
    const audio = new RetroAudio();
    audio.setMuted(loadMuted());
    audioRef.current = audio;
  }
  if (!rendererRef.current) {
    rendererRef.current = new WorldRenderer();
  }

  const initialInputMode: InputMode =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768)
      ? 'touch'
      : 'desktop';

  const inputModeRef = useRef<InputMode>(initialInputMode);
  const mutedRef = useRef<boolean>(loadMuted());
  const camRef = useRef<CameraState>({
    x: MAP_W * 0.5,
    y: MAP_H * 0.5,
    zoom: 4,
    minZoom: 2,
    maxZoom: 28,
  });
  const camTargetRef = useRef<{ x: number; y: number; zoom: number } | null>(null);
  const viewSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const keysHeldRef = useRef<Set<string>>(new Set());

  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildSnapshot(engineRef.current!, inputModeRef.current, mutedRef.current)
  );

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<PendingLeaderboardRecord | null>(() =>
    loadPendingLeaderboardRecord()
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');

  const authUserRef = useRef<User | null>(null);
  const leaderboardOpenRef = useRef(false);
  const syncInFlightRef = useRef(false);
  const lastAttemptAtRef = useRef(0);
  const knownCloudBestRef = useRef<number | null>(null);
  const lastQueuedRunBestRef = useRef(0);

  const flushPendingRecord = useCallback(async () => {
    const user = authUserRef.current;
    const pending = loadPendingLeaderboardRecord();
    setPendingRecord(pending);
    if (!user || !pending || syncInFlightRef.current) return;

    if (
      knownCloudBestRef.current !== null &&
      !shouldReplaceBestRecord(knownCloudBestRef.current, pending.bestLandPct)
    ) {
      savePendingLeaderboardRecord(null);
      setPendingRecord(null);
      setSyncStatus('synced');
      return;
    }

    syncInFlightRef.current = true;
    lastAttemptAtRef.current = Date.now();
    setSyncStatus('saving');
    try {
      const res = await submitBestRecord(user, pending);
      if (res.cloudBestPct > 0) {
        knownCloudBestRef.current = res.cloudBestPct;
      }
      const latestPending = loadPendingLeaderboardRecord();
      if (!latestPending || latestPending.bestLandPct <= pending.bestLandPct) {
        savePendingLeaderboardRecord(null);
        setPendingRecord(null);
      } else {
        setPendingRecord(latestPending);
      }
      setSyncStatus('synced');
    } catch {
      // Keep record pending and retry in background without interrupting gameplay
      setPendingRecord(loadPendingLeaderboardRecord());
      setSyncStatus('pending');
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const captureAndSyncRunBest = useCallback(
    (eng: GameEngine, forceFlush = false) => {
      if (eng.phase === 'selection' || eng.demoMode) {
        lastQueuedRunBestRef.current = 0;
        return;
      }
      if (!eng.runStartingNationName || eng.runBestLandPct <= 0) return;

      if (eng.runBestLandPct < lastQueuedRunBestRef.current) {
        lastQueuedRunBestRef.current = 0;
      }

      if (eng.runBestLandPct > lastQueuedRunBestRef.current) {
        if (
          knownCloudBestRef.current === null ||
          eng.runBestLandPct > knownCloudBestRef.current
        ) {
          const merged = queuePendingLeaderboardRecord({
            bestLandPct: eng.runBestLandPct,
            startingNationName: eng.runStartingNationName,
            startingNationCode: eng.runStartingNationCode,
            capturedAtMs: Date.now(),
          });
          setPendingRecord(merged);
        }
        lastQueuedRunBestRef.current = eng.runBestLandPct;
      }

      if (
        authUserRef.current &&
        loadPendingLeaderboardRecord() &&
        (forceFlush || Date.now() - lastAttemptAtRef.current >= 3000)
      ) {
        void flushPendingRecord();
      }
    },
    [flushPendingRecord]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      authUserRef.current = user;
      setAuthUser(user);
      setAuthReady(true);
      knownCloudBestRef.current = null;
      if (user) {
        void flushPendingRecord();
      }
    });
    return unsubscribe;
  }, [flushPendingRecord]);

  useEffect(() => {
    const onOnline = () => {
      if (authUserRef.current && loadPendingLeaderboardRecord()) {
        void flushPendingRecord();
      }
    };
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => {
      if (authUserRef.current && loadPendingLeaderboardRecord()) {
        void flushPendingRecord();
      }
    }, 10000);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    };
  }, [flushPendingRecord]);

  const syncHudNow = useCallback(() => {
    const eng = engineRef.current!;
    document.body.dataset.state = eng.phase;
    saveRecords(eng.records);
    setHud(buildSnapshot(eng, inputModeRef.current, mutedRef.current));
  }, []);

  const centerOnWorld = useCallback(() => {
    const { w, h } = viewSizeRef.current;
    const fit = Math.min(w / MAP_W, h / MAP_H) * 0.96;
    camTargetRef.current = {
      x: MAP_W * 0.5,
      y: MAP_H * 0.5,
      zoom: Math.max(2, fit),
    };
  }, []);

  const centerOnNation = useCallback((nationId: number) => {
    const eng = engineRef.current!;
    const n = eng.nations[nationId];
    if (!n) return;
    const { w, h } = viewSizeRef.current;
    const baseFit = Math.min(w / MAP_W, h / MAP_H);
    const spanW = Math.max(8, n.maxX - n.minX + 1);
    const spanH = Math.max(8, n.maxY - n.minY + 1);
    const fitNation = Math.min((w * 0.42) / spanW, (h * 0.42) / spanH);
    const desiredZoom = Math.max(baseFit * 1.45, Math.min(baseFit * 3.4, fitNation));
    camTargetRef.current = {
      x: n.centerX,
      y: n.centerY,
      zoom: desiredZoom,
    };
  }, []);

  const handleSpawn = useCallback(() => {
    const eng = engineRef.current!;
    audioRef.current?.unlock();
    if (eng.spawnAsSelected(false) && eng.playerNationId !== null) {
      centerOnNation(eng.playerNationId);
      syncHudNow();
    }
  }, [centerOnNation, syncHudNow]);

  const handlePrimaryAction = useCallback(() => {
    const eng = engineRef.current!;
    audioRef.current?.unlock();
    if (eng.demoMode) {
      eng.exitDemoAndReset();
      centerOnWorld();
      syncHudNow();
      return;
    }
    if (eng.phase === 'selection') {
      handleSpawn();
    } else if (eng.phase === 'playing') {
      eng.playerAttackSelected();
      syncHudNow();
    }
  }, [centerOnWorld, handleSpawn, syncHudNow]);

  const handleCycleSendPct = useCallback(() => {
    audioRef.current?.unlock();
    engineRef.current!.cycleSendPercentage();
    syncHudNow();
  }, [syncHudNow]);

  const handleAlly = useCallback(() => {
    const eng = engineRef.current!;
    audioRef.current?.unlock();
    if (eng.demoMode) {
      eng.exitDemoAndReset();
      centerOnWorld();
      syncHudNow();
      return;
    }
    eng.requestAllianceWithSelected();
    syncHudNow();
  }, [centerOnWorld, syncHudNow]);

  const handleHelp = useCallback(() => {
    const eng = engineRef.current!;
    audioRef.current?.unlock();
    if (eng.demoMode) {
      eng.exitDemoAndReset();
      centerOnWorld();
      syncHudNow();
      return;
    }
    eng.callAlliedHelpOnSelected();
    syncHudNow();
  }, [centerOnWorld, syncHudNow]);

  const handleToggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    saveMuted(next);
    audioRef.current?.setMuted(next);
    if (!next) audioRef.current?.unlock();
    syncHudNow();
  }, [syncHudNow]);

  const handleTogglePause = useCallback(() => {
    const eng = engineRef.current!;
    if (eng.phase === 'playing' || eng.phase === 'selection') {
      eng.phase = 'paused';
    } else if (eng.phase === 'paused') {
      eng.phase = eng.playerNationId !== null ? 'playing' : 'selection';
    }
    syncHudNow();
  }, [syncHudNow]);

  const handleToggleDemo = useCallback(() => {
    const eng = engineRef.current!;
    audioRef.current?.unlock();
    if (eng.demoMode) {
      eng.exitDemoAndReset();
      centerOnWorld();
    } else {
      eng.startDemoMode();
      if (eng.playerNationId !== null) {
        centerOnNation(eng.playerNationId);
      }
    }
    syncHudNow();
  }, [centerOnNation, centerOnWorld, syncHudNow]);

  const handleRestartToSelection = useCallback(() => {
    const eng = engineRef.current!;
    eng.demoMode = false;
    eng.resetWorld();
    centerOnWorld();
    syncHudNow();
  }, [centerOnWorld, syncHudNow]);

  const handleRestoreRecords = useCallback(
    (raw: string): boolean => {
      const restored = parseAndRestoreRecords(raw);
      if (!restored) return false;
      engineRef.current!.records = restored;
      syncHudNow();
      return true;
    },
    [syncHudNow]
  );

  const handleResetRecords = useCallback(() => {
    const eng = engineRef.current!;
    eng.records = { ...DEFAULT_RECORDS };
    saveRecords(eng.records);
    syncHudNow();
  }, [syncHudNow]);

  const handleOpenLeaderboard = useCallback(() => {
    const eng = engineRef.current!;
    captureAndSyncRunBest(eng, true);
    leaderboardOpenRef.current = true;
    setLeaderboardOpen(true);
  }, [captureAndSyncRunBest]);

  const handleCloseLeaderboard = useCallback(() => {
    leaderboardOpenRef.current = false;
    setLeaderboardOpen(false);
  }, []);

  const handleSignIn = useCallback(async () => {
    const user = await signInWithGoogle();
    authUserRef.current = user;
    setAuthUser(user);
    knownCloudBestRef.current = null;
    await flushPendingRecord();
  }, [flushPendingRecord]);

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    authUserRef.current = null;
    setAuthUser(null);
    knownCloudBestRef.current = null;
  }, []);

  // Main mount: canvas resize, ?autostart=1, animation loop, keyboard & pointer handlers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const eng = engineRef.current!;
    const audio = audioRef.current!;
    const renderer = rendererRef.current!;

    const updateCanvasSize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const prevW = viewSizeRef.current.w;
      viewSizeRef.current = { w, h };
      if ((prevW === 0 || (eng.phase === 'selection' && eng.selectedNationId === null)) && w > 0) {
        const fit = Math.min(w / MAP_W, h / MAP_H) * 0.96;
        camRef.current.zoom = Math.max(2, fit);
        camRef.current.x = MAP_W * 0.5;
        camRef.current.y = MAP_H * 0.5;
      }
      clampCamera(camRef.current, w, h);
      renderer.render(ctx, w, h, eng, camRef.current, performance.now() / 1000);
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', updateCanvasSize);

    // Support ?autostart=1 for automated testing / quick launch
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && eng.phase === 'selection') {
      const starter = eng.nations.find((n) => n.code === 'BR') ?? eng.nations[0];
      eng.selectNation(starter.id);
      eng.spawnAsSelected(false);
      centerOnNation(starter.id);
      if (camTargetRef.current) {
        camRef.current.x = camTargetRef.current.x;
        camRef.current.y = camTargetRef.current.y;
        camRef.current.zoom = camTargetRef.current.zoom;
        camTargetRef.current = null;
      }
      syncHudNow();
    } else {
      document.body.dataset.state = eng.phase;
    }

    // Pointer / touch tracking on canvas
    const activePointers = new Map<number, { x: number; y: number }>();
    let dragStartPos: { x: number; y: number } | null = null;
    let isDragging = false;
    let lastPinchDist = 0;
    let lastTapTime = 0;
    let lastTapNationId: number | null = null;

    const screenToGrid = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const { w, h } = viewSizeRef.current;
      const cam = camRef.current;
      const gx = Math.floor((sx - w * 0.5) / cam.zoom + cam.x);
      const gy = Math.floor((sy - h * 0.5) / cam.zoom + cam.y);
      return { gx, gy, sx, sy };
    };

    const zoomAtScreenPoint = (factor: number, sx: number, sy: number) => {
      const { w, h } = viewSizeRef.current;
      const cam = camRef.current;
      camTargetRef.current = null;
      const worldXBefore = (sx - w * 0.5) / cam.zoom + cam.x;
      const worldYBefore = (sy - h * 0.5) / cam.zoom + cam.y;
      cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom * factor));
      cam.x = worldXBefore - (sx - w * 0.5) / cam.zoom;
      cam.y = worldYBefore - (sy - h * 0.5) / cam.zoom;
      clampCamera(cam, w, h);
    };

    const onPointerDown = (e: PointerEvent) => {
      audio.unlock();
      const nextMode: InputMode = e.pointerType === 'touch' ? 'touch' : 'desktop';
      if (inputModeRef.current !== nextMode) {
        inputModeRef.current = nextMode;
        syncHudNow();
      }

      if (eng.demoMode) {
        eng.exitDemoAndReset();
        centerOnWorld();
        syncHudNow();
        return;
      }

      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointerId is not capturable (e.g. synthetic events)
      }
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        dragStartPos = { x: e.clientX, y: e.clientY };
        isDragging = false;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        isDragging = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && activePointers.size === 0 && inputModeRef.current !== 'desktop') {
        inputModeRef.current = 'desktop';
        syncHudNow();
      }
      if (!activePointers.has(e.pointerId)) return;

      const prev = activePointers.get(e.pointerId)!;
      const curr = { x: e.clientX, y: e.clientY };
      activePointers.set(e.pointerId, curr);

      const cam = camRef.current;
      const { w, h } = viewSizeRef.current;

      if (activePointers.size === 1) {
        if (dragStartPos && Math.hypot(curr.x - dragStartPos.x, curr.y - dragStartPos.y) > 7) {
          isDragging = true;
        }
        if (isDragging) {
          camTargetRef.current = null;
          cam.x -= (curr.x - prev.x) / cam.zoom;
          cam.y -= (curr.y - prev.y) / cam.zoom;
          clampCamera(cam, w, h);
        }
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 5 && dist > 5) {
          const rect = canvas.getBoundingClientRect();
          const midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
          const midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
          zoomAtScreenPoint(dist / lastPinchDist, midX, midY);
        }
        lastPinchDist = dist;
      }
    };

    const onPointerUpOrCancel = (e: PointerEvent) => {
      const wasDragging = isDragging;
      const hadOne = activePointers.size === 1;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        dragStartPos = null;
        isDragging = false;
        lastPinchDist = 0;
      }

      if (!wasDragging && hadOne && (eng.phase === 'selection' || eng.phase === 'playing')) {
        const { gx, gy } = screenToGrid(e.clientX, e.clientY);
        const nationId = eng.getNationAtGrid(gx, gy);
        const now = performance.now();

        if (nationId !== null) {
          if (
            eng.phase === 'selection' &&
            lastTapNationId === nationId &&
            now - lastTapTime < 420
          ) {
            eng.selectNation(nationId);
            if (eng.spawnAsSelected(false) && eng.playerNationId !== null) {
              centerOnNation(eng.playerNationId);
            }
          } else {
            eng.selectNation(nationId);
          }
          lastTapNationId = nationId;
          lastTapTime = now;
        } else {
          eng.selectNation(null);
          lastTapNationId = null;
        }
        syncHudNow();
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (inputModeRef.current !== 'desktop') {
        inputModeRef.current = 'desktop';
        syncHudNow();
      }
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      zoomAtScreenPoint(factor, sx, sy);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (leaderboardOpenRef.current) {
        if (e.key === 'Escape' && !e.repeat) {
          e.preventDefault();
          handleCloseLeaderboard();
        }
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      audio.unlock();

      if (inputModeRef.current !== 'desktop') {
        inputModeRef.current = 'desktop';
        syncHudNow();
      }

      const key = e.key;
      const lower = key.toLowerCase();

      if (eng.demoMode && !['m', 'p', 'escape'].includes(lower)) {
        eng.exitDemoAndReset();
        centerOnWorld();
        syncHudNow();
        return;
      }

      keysHeldRef.current.add(lower);

      if (key === ' ' || key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) handlePrimaryAction();
        return;
      }
      if (lower === 'q' && !e.repeat) {
        handleAlly();
        return;
      }
      if (lower === 'r' && !e.repeat) {
        handleHelp();
        return;
      }
      if (lower === 'e' && !e.repeat) {
        handleCycleSendPct();
        return;
      }
      if (lower === 'm' && !e.repeat) {
        handleToggleMute();
        return;
      }
      if ((lower === 'p' || key === 'Escape') && !e.repeat) {
        handleTogglePause();
        return;
      }
      if (key === '1' || key === '2' || key === '3' || key === '4') {
        const map: Record<string, SendPercentage> = {
          '1': 0.25,
          '2': 0.5,
          '3': 0.75,
          '4': 1,
        };
        eng.setSendPercentage(map[key]);
        syncHudNow();
        return;
      }
      if (key === '+' || key === '=') {
        const { w, h } = viewSizeRef.current;
        zoomAtScreenPoint(1.2, w * 0.5, h * 0.5);
        return;
      }
      if (key === '-' || key === '_') {
        const { w, h } = viewSizeRef.current;
        zoomAtScreenPoint(1 / 1.2, w * 0.5, h * 0.5);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key.toLowerCase());
    };

    const clearHeldInputs = () => {
      keysHeldRef.current.clear();
      activePointers.clear();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUpOrCancel);
    window.addEventListener('pointercancel', onPointerUpOrCancel);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeldInputs);
    document.addEventListener('visibilitychange', clearHeldInputs);

    // 60fps simulation & render loop
    let rafId = 0;
    let prevTime = performance.now();
    let hudTimer = 0;
    let lastPhase = eng.phase;
    let lastRecordsChecksum = `${eng.records.bestConquests}:${eng.records.bestLandPct}:${eng.records.victories}`;

    const tick = (now: number) => {
      const rawDt = Math.max(0, (now - prevTime) / 1000);
      prevTime = now;
      const dt = Math.min(rawDt, 0.05);

      // Smooth keyboard pan
      const held = keysHeldRef.current;
      const panSpeed = 140 / camRef.current.zoom;
      let moveX = 0;
      let moveY = 0;
      if (held.has('w') || held.has('arrowup')) moveY -= 1;
      if (held.has('s') || held.has('arrowdown')) moveY += 1;
      if (held.has('a') || held.has('arrowleft')) moveX -= 1;
      if (held.has('d') || held.has('arrowright')) moveX += 1;
      if (moveX !== 0 || moveY !== 0) {
        camTargetRef.current = null;
        camRef.current.x += moveX * panSpeed * dt;
        camRef.current.y += moveY * panSpeed * dt;
        clampCamera(camRef.current, viewSizeRef.current.w, viewSizeRef.current.h);
      }

      // Smooth camera centering animation on spawn / reset
      if (camTargetRef.current) {
        const t = camTargetRef.current;
        const alpha = Math.min(1, dt * 7);
        camRef.current.x += (t.x - camRef.current.x) * alpha;
        camRef.current.y += (t.y - camRef.current.y) * alpha;
        camRef.current.zoom += (t.zoom - camRef.current.zoom) * alpha;
        clampCamera(camRef.current, viewSizeRef.current.w, viewSizeRef.current.h);
        if (
          Math.abs(t.x - camRef.current.x) < 0.08 &&
          Math.abs(t.y - camRef.current.y) < 0.08 &&
          Math.abs(t.zoom - camRef.current.zoom) < 0.05
        ) {
          camTargetRef.current = null;
        }
      }

      if (!leaderboardOpenRef.current) {
        eng.step(dt);
        audio.playEvents(eng.consumeSounds());

        renderer.render(
          ctx,
          viewSizeRef.current.w,
          viewSizeRef.current.h,
          eng,
          camRef.current,
          now / 1000
        );
      }

      // Sync HUD periodically during live play or immediately on phase/record transitions
      hudTimer += dt;
      const recSum = `${eng.records.bestConquests}:${eng.records.bestLandPct}:${eng.records.victories}`;
      const needsPeriodic = eng.phase === 'playing' || eng.phase === 'gameover' || eng.announcements.length > 0;
      const phaseChanged = eng.phase !== lastPhase;
      if (phaseChanged || recSum !== lastRecordsChecksum || (needsPeriodic && hudTimer >= 0.15)) {
        lastPhase = eng.phase;
        lastRecordsChecksum = recSum;
        hudTimer = 0;
        captureAndSyncRunBest(eng, phaseChanged);
        syncHudNow();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', updateCanvasSize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUpOrCancel);
      window.removeEventListener('pointercancel', onPointerUpOrCancel);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeldInputs);
      document.removeEventListener('visibilitychange', clearHeldInputs);
    };
  }, [
    captureAndSyncRunBest,
    centerOnNation,
    centerOnWorld,
    handleAlly,
    handleCloseLeaderboard,
    handleCycleSendPct,
    handleHelp,
    handlePrimaryAction,
    handleToggleMute,
    handleTogglePause,
    syncHudNow,
  ]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#081b33]">
      {/* Isolated full-viewport game canvas */}
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="world-canvas"
          className="block w-full h-full cursor-crosshair"
        />
      </div>

      {/* Perimeter HUD overlay wrapper (pointer-events: none) */}
      <div className="pointer-events-none fixed inset-0 z-10 flex items-start justify-between p-2.5 sm:p-3 safe-top safe-left safe-right">
        <InfoPanel hud={hud} onSpawn={handleSpawn} />
        <TopRightControls
          hud={hud}
          hasPendingSync={Boolean(pendingRecord)}
          onOpenLeaderboard={handleOpenLeaderboard}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onToggleDemo={handleToggleDemo}
        />
      </div>

      <AnnouncementsOverlay announcements={hud.announcements} />

      <TouchControls
        hud={hud}
        onCycleSendPct={handleCycleSendPct}
        onPrimaryAction={handlePrimaryAction}
        onAlly={handleAlly}
        onHelp={handleHelp}
      />

      <GameModals
        hud={hud}
        onResume={handleTogglePause}
        onRestartToSelection={handleRestartToSelection}
        onStartDemo={() => {
          engineRef.current!.startDemoMode();
          if (engineRef.current!.playerNationId !== null) {
            centerOnNation(engineRef.current!.playerNationId);
          }
          syncHudNow();
        }}
        onRestoreRecords={handleRestoreRecords}
        onResetRecords={handleResetRecords}
      />

      <LeaderboardModal
        open={leaderboardOpen}
        user={authUser}
        authReady={authReady}
        pendingRecord={pendingRecord}
        syncStatus={syncStatus}
        onClose={handleCloseLeaderboard}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onRetrySync={flushPendingRecord}
      />
    </main>
  );
}
