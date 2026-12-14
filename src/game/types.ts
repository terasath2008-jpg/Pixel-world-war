export type GamePhase = 'selection' | 'playing' | 'paused' | 'gameover';

export type SendPercentage = 0.25 | 0.5 | 0.75 | 1;

export type InputMode = 'desktop' | 'touch';

export type RegionGroup =
  | 'na'
  | 'carib'
  | 'sa'
  | 'eu'
  | 'af'
  | 'me'
  | 'as'
  | 'oc';

export type LandmassTag =
  | 'americas'
  | 'greenland'
  | 'eurasia'
  | 'africa'
  | 'britain'
  | 'ireland'
  | 'iceland'
  | 'madagascar'
  | 'japan'
  | 'australia'
  | 'nz'
  | 'srilanka'
  | 'philippines'
  | 'indonesia_w'
  | 'indonesia_e'
  | 'borneo'
  | 'png'
  | 'cuba'
  | 'hispaniola'
  | 'island';

export interface FlagEmblem {
  kind: 'circle' | 'star' | 'diamond' | 'crescent' | 'square';
  color: string;
  x?: number; // 0..1
  y?: number; // 0..1
  r?: number; // 0..0.5
}

export type FlagSpec =
  | { type: 'hstripes'; colors: string[]; emblem?: FlagEmblem }
  | { type: 'vstripes'; colors: string[]; emblem?: FlagEmblem }
  | { type: 'canton'; stripeColors: string[]; cantonColor: string; emblem?: FlagEmblem }
  | { type: 'cross'; bg: string; fg: string; fg2?: string }
  | { type: 'nordic'; bg: string; fg: string; fg2?: string }
  | { type: 'saltire'; bg: string; fg: string; fg2?: string }
  | { type: 'diag'; colors: string[]; emblem?: FlagEmblem }
  | { type: 'chevron'; colors: string[]; triangle: string; emblem?: FlagEmblem }
  | { type: 'circle'; bg: string; circle: string; offsetX?: number }
  | { type: 'diamond'; bg: string; diamond: string; circle?: string }
  | { type: 'quarter'; colors: [string, string, string, string]; emblem?: FlagEmblem };

export interface NationDef {
  id: number;
  code: string;
  name: string;
  lat: number;
  lon: number;
  region: RegionGroup;
  landmass: LandmassTag;
  islandStamp?: { w: number; h: number };
  flag: FlagSpec;
}

export interface NationState {
  id: number;
  code: string;
  name: string;
  troops: number;
  tileCount: number;
  alive: boolean;
  capitalTile: number; // grid index (y * MAP_W + x)
  capitalCaptured: boolean;
  // Bounding box of owned tiles in grid coordinates
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  // Center of mass in grid coordinates
  centerX: number;
  centerY: number;
  // Alliance / diplomacy timestamps (in simulation seconds)
  alliedWithPlayer: boolean;
  allyCooldownUntil: number;
  lastAttackedByPlayerAt: number;
  lastAutoHelpAt: number;
  // AI timing
  nextAiCheckAt: number;
}

export interface ActiveAttack {
  id: number;
  attackerId: number;
  defenderId: number;
  force: number;
  initialForce: number;
  progress: number;
  frontier: number[]; // tile indices belonging to defender to capture next
  frontierSet: Set<number>;
  lastCaptureTile: number;
}

export interface TileFlash {
  tileIdx: number;
  timer: number;
  duration: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Announcement {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  duration: number;
  remaining: number;
  scale: number;
}

export interface PersonalRecords {
  bestConquests: number;
  bestLandPct: number;
  gamesPlayed: number;
  victories: number;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  bestLandPct: number;
  startingNationName: string;
  startingNationCode: string;
  achievedAtMs: number;
}

export interface PendingLeaderboardRecord {
  bestLandPct: number;
  startingNationName: string;
  startingNationCode: string;
  capturedAtMs: number;
}

export interface ButtonCaptions {
  sendPct: string;
  spawn: string;
  attack: string;
  ally: string;
  help: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  demoMode: boolean;
  muted: boolean;
  inputMode: InputMode;
  sendPct: SendPercentage;
  selectedNationId: number | null;
  playerNationId: number | null;
  playerName: string;
  playerTroops: number;
  playerProdPerSec: number;
  playerLandPct: number;
  runBestLandPct: number;
  runStartingNationName: string;
  runStartingNationCode: string;
  playerConquests: number;
  conquestStreak: number;
  survivingNations: number;
  survivingAllies: number;
  helpCooldownRemaining: number;
  selectedName: string;
  selectedTroops: number;
  selectedTiles: number;
  selectedIsPlayer: boolean;
  selectedIsAlly: boolean;
  selectedAlive: boolean;
  selectedAllyCooldown: number;
  canAttack: boolean;
  canAlly: boolean;
  canHelp: boolean;
  records: PersonalRecords;
  gameOverResult: {
    won: boolean;
    conquests: number;
    landPct: number;
    previousBestConquests: number;
    isNewBestConquests: boolean;
    timeRemaining: number;
  } | null;
  announcements: Announcement[];
}
