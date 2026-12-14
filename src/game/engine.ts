import { NATIONS_DATA } from './nations';
import {
  ActiveAttack,
  Announcement,
  GamePhase,
  NationState,
  Particle,
  PersonalRecords,
  SendPercentage,
  TileFlash,
} from './types';
import { buildWorldMap, GeneratedWorld, MAP_H, MAP_W, TOTAL_TILES } from './worldMap';

export const CONSTANTS = {
  INITIAL_BASE_TROOPS: 150,
  INITIAL_TROOPS_PER_TILE: 9,
  MIN_PLAYER_SPAWN_TROOPS: 600,
  PROD_BASE_PER_SEC: 50,
  PROD_PER_TILE_PER_SEC: 1.2,
  PLAYER_PROTECTION_SEC: 12,
  CAPITAL_STEAL_RATIO: 0.35,
  ALLY_COOLDOWN_SEC: 15,
  ALLY_GRUDGE_SEC: 40,
  HELP_COOLDOWN_SEC: 10,
  HELP_MIN_TROOPS: 40,
  HELP_SEND_RATIO: 0.4,
  AUTO_HELP_MIN_TROOPS: 60,
  AUTO_HELP_SEND_RATIO: 0.25,
  DEFEAT_RESET_SEC: 2.6,
  VICTORY_RESET_SEC: 4.0,
  MAX_AI_SIMULTANEOUS_ATTACKS: 18,
  LAND_MILESTONES: [5, 10, 25, 50, 75] as const,
};

export function formatTroops(value: number): string {
  const v = Math.max(0, Math.floor(value));
  if (v >= 1_000_000_000) {
    const b = v / 1_000_000_000;
    return `${b >= 10 ? b.toFixed(0) : b.toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (v >= 1_000_000) {
    const m = v / 1_000_000;
    return `${m >= 10 ? m.toFixed(0) : m.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (v >= 1_000) {
    const k = v / 1_000;
    return `${k >= 100 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${v}`;
}

export function computeInitialTroops(tileCount: number): number {
  return CONSTANTS.INITIAL_BASE_TROOPS + CONSTANTS.INITIAL_TROOPS_PER_TILE * tileCount;
}

export function computeProductionPerSec(tileCount: number): number {
  return CONSTANTS.PROD_BASE_PER_SEC + CONSTANTS.PROD_PER_TILE_PER_SEC * tileCount;
}

export function computeTileCaptureCost(defenderTroops: number, defenderTiles: number): {
  defensivePortion: number;
  totalCost: number;
} {
  if (defenderTiles <= 0) {
    return { defensivePortion: 0, totalCost: 1 };
  }
  const defensivePortion = Math.max(0, defenderTroops) / defenderTiles;
  return {
    defensivePortion,
    totalCost: 1 + defensivePortion,
  };
}

export function computeAllianceOdds(params: {
  playerTroops: number;
  targetTroops: number;
  playerTiles: number;
  targetTiles: number;
  existingAllies: number;
  lastAttackedByPlayerAt: number;
  simTime: number;
}): number {
  const {
    playerTroops,
    targetTroops,
    playerTiles,
    targetTiles,
    existingAllies,
    lastAttackedByPlayerAt,
    simTime,
  } = params;

  const troopRatio = playerTroops / Math.max(1, targetTroops);
  const tileRatio = playerTiles / Math.max(1, targetTiles);

  let odds = 0.44;
  // Stronger player improves acceptance odds
  odds += Math.max(-0.26, Math.min(0.32, (troopRatio - 1) * 0.16));
  odds += Math.max(-0.1, Math.min(0.14, (tileRatio - 1) * 0.06));
  // More allies reduces odds of another acceptance
  odds -= existingAllies * 0.12;

  // Recent attack causes ~40s strong grudge
  if (lastAttackedByPlayerAt >= 0 && simTime - lastAttackedByPlayerAt < CONSTANTS.ALLY_GRUDGE_SEC) {
    odds *= 0.05;
  }

  return Math.max(0.02, Math.min(0.92, odds));
}

export interface SoundEvents {
  select: boolean;
  spawn: boolean;
  send: boolean;
  capture: boolean;
  capital: boolean;
  conquest: number; // streak level, 0 if none
  allyAccept: boolean;
  refusal: boolean;
  help: boolean;
  defeat: boolean;
  victory: boolean;
}

export class GameEngine {
  readonly baseWorld: GeneratedWorld;
  ownerGrid: Int16Array;
  nations: NationState[] = [];
  nationNeighbors: Map<number, Set<number>> = new Map();
  totalLandTiles = 0;

  phase: GamePhase = 'selection';
  demoMode = false;
  simTime = 0;
  sendPct: SendPercentage = 0.5;

  selectedNationId: number | null = null;
  playerNationId: number | null = null;
  runStartingNationId: number | null = null;
  runStartingNationName = '';
  runStartingNationCode = '';
  runBestLandPct = 0;
  playerConquests = 0;
  conquestStreak = 0;
  lastConquestAt = -999;

  helpCooldownUntil = 0;
  reachedMilestones: Set<number> = new Set();

  attacks: ActiveAttack[] = [];
  nextAttackId = 1;
  nextAnnouncementId = 1;
  nextDemoActionAt = 0;

  // Visual FX state mutated cleanly by sim
  flashes: TileFlash[] = [];
  particles: Particle[] = [];
  announcements: Announcement[] = [];
  shakeTrauma = 0;
  hitstopTimer = 0;

  records: PersonalRecords = {
    bestConquests: 0,
    bestLandPct: 0,
    gamesPlayed: 0,
    victories: 0,
  };

  gameOverResult: {
    won: boolean;
    conquests: number;
    landPct: number;
    previousBestConquests: number;
    isNewBestConquests: boolean;
    timeRemaining: number;
  } | null = null;

  // One-frame sound cue accumulator consumed by audio controller
  pendingSounds: SoundEvents = this.emptySounds();

  private rng: () => number;
  private tileSumX = new Float64Array(NATIONS_DATA.length);
  private tileSumY = new Float64Array(NATIONS_DATA.length);

  constructor(rng: () => number = Math.random, prebuiltWorld?: GeneratedWorld) {
    this.rng = rng;
    this.baseWorld = prebuiltWorld ?? buildWorldMap();
    this.ownerGrid = new Int16Array(TOTAL_TILES);
    this.resetWorld();
  }

  private emptySounds(): SoundEvents {
    return {
      select: false,
      spawn: false,
      send: false,
      capture: false,
      capital: false,
      conquest: 0,
      allyAccept: false,
      refusal: false,
      help: false,
      defeat: false,
      victory: false,
    };
  }

  consumeSounds(): SoundEvents {
    const out = { ...this.pendingSounds };
    this.pendingSounds = this.emptySounds();
    return out;
  }

  resetWorld(): void {
    this.ownerGrid.set(this.baseWorld.ownerGrid);
    this.phase = 'selection';
    this.simTime = 0;
    this.sendPct = 0.5;
    this.selectedNationId = null;
    this.playerNationId = null;
    this.runStartingNationId = null;
    this.runStartingNationName = '';
    this.runStartingNationCode = '';
    this.runBestLandPct = 0;
    this.playerConquests = 0;
    this.conquestStreak = 0;
    this.lastConquestAt = -999;
    this.helpCooldownUntil = 0;
    this.reachedMilestones.clear();
    this.attacks = [];
    this.flashes = [];
    this.particles = [];
    this.announcements = [];
    this.shakeTrauma = 0;
    this.hitstopTimer = 0;
    this.gameOverResult = null;
    this.pendingSounds = this.emptySounds();

    this.nations = NATIONS_DATA.map((def) => ({
      id: def.id,
      code: def.code,
      name: def.name,
      troops: 0,
      tileCount: 0,
      alive: false,
      capitalTile: this.baseWorld.capitalTiles[def.id],
      capitalCaptured: false,
      minX: MAP_W,
      maxX: -1,
      minY: MAP_H,
      maxY: -1,
      centerX: 0,
      centerY: 0,
      alliedWithPlayer: false,
      allyCooldownUntil: 0,
      lastAttackedByPlayerAt: -999,
      lastAutoHelpAt: -999,
      nextAiCheckAt: 1.5 + this.rng() * 3.5,
    }));

    this.recomputeAllNationStats();
    for (const n of this.nations) {
      if (n.tileCount > 0) {
        n.alive = true;
        n.troops = computeInitialTroops(n.tileCount);
      }
    }
    this.rebuildNeighborGraph();
  }

  private recomputeAllNationStats(): void {
    this.totalLandTiles = 0;
    this.tileSumX.fill(0);
    this.tileSumY.fill(0);
    for (const n of this.nations) {
      n.tileCount = 0;
      n.minX = MAP_W;
      n.maxX = -1;
      n.minY = MAP_H;
      n.maxY = -1;
    }

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const id = this.ownerGrid[y * MAP_W + x];
        if (id < 0) continue;
        this.totalLandTiles++;
        const n = this.nations[id];
        n.tileCount++;
        if (x < n.minX) n.minX = x;
        if (x > n.maxX) n.maxX = x;
        if (y < n.minY) n.minY = y;
        if (y > n.maxY) n.maxY = y;
        this.tileSumX[id] += x;
        this.tileSumY[id] += y;
      }
    }

    for (const n of this.nations) {
      if (n.tileCount > 0) {
        n.centerX = this.tileSumX[n.id] / n.tileCount;
        n.centerY = this.tileSumY[n.id] / n.tileCount;
      }
    }
  }

  private recomputeNationBounds(nationId: number): void {
    const n = this.nations[nationId];
    let minX = MAP_W;
    let maxX = -1;
    let minY = MAP_H;
    let maxY = -1;
    let count = 0;
    let sx = 0;
    let sy = 0;
    for (let y = 0; y < MAP_H; y++) {
      const row = y * MAP_W;
      for (let x = 0; x < MAP_W; x++) {
        if (this.ownerGrid[row + x] === nationId) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          sx += x;
          sy += y;
        }
      }
    }
    n.tileCount = count;
    n.minX = minX;
    n.maxX = maxX;
    n.minY = minY;
    n.maxY = maxY;
    this.tileSumX[nationId] = sx;
    this.tileSumY[nationId] = sy;
    if (count > 0) {
      n.centerX = sx / count;
      n.centerY = sy / count;
    }
  }

  private rebuildNeighborGraph(): void {
    this.nationNeighbors.clear();
    for (let i = 0; i < this.nations.length; i++) {
      this.nationNeighbors.set(i, new Set());
    }
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const idx = y * MAP_W + x;
        const a = this.ownerGrid[idx];
        if (a < 0) continue;
        if (x + 1 < MAP_W) {
          const b = this.ownerGrid[idx + 1];
          if (b >= 0 && b !== a) {
            this.nationNeighbors.get(a)!.add(b);
            this.nationNeighbors.get(b)!.add(a);
          }
        }
        if (y + 1 < MAP_H) {
          const c = this.ownerGrid[idx + MAP_W];
          if (c >= 0 && c !== a) {
            this.nationNeighbors.get(a)!.add(c);
            this.nationNeighbors.get(c)!.add(a);
          }
        }
      }
    }
  }

  getNationAtGrid(gx: number, gy: number): number | null {
    if (gx < 0 || gx >= MAP_W || gy < 0 || gy >= MAP_H) return null;
    const id = this.ownerGrid[gy * MAP_W + gx];
    return id >= 0 ? id : null;
  }

  selectNation(nationId: number | null): void {
    if (nationId === null) {
      this.selectedNationId = null;
      return;
    }
    const n = this.nations[nationId];
    if (!n || !n.alive) return;
    if (this.selectedNationId !== nationId) {
      this.selectedNationId = nationId;
      this.pendingSounds.select = true;
    }
  }

  setSendPercentage(pct: SendPercentage): void {
    this.sendPct = pct;
    this.pendingSounds.select = true;
  }

  cycleSendPercentage(): SendPercentage {
    const order: SendPercentage[] = [0.25, 0.5, 0.75, 1];
    const idx = order.indexOf(this.sendPct);
    const next = order[(idx + 1) % order.length];
    this.setSendPercentage(next);
    return next;
  }

  spawnAsSelected(demo = false): boolean {
    if (this.phase !== 'selection') return false;
    if (this.selectedNationId === null) return false;
    const player = this.nations[this.selectedNationId];
    if (!player || !player.alive) return false;

    this.demoMode = demo;
    this.playerNationId = player.id;
    player.troops = Math.max(player.troops, CONSTANTS.MIN_PLAYER_SPAWN_TROOPS);
    this.phase = 'playing';
    this.simTime = 0;
    this.playerConquests = 0;
    this.conquestStreak = 0;
    this.lastConquestAt = -999;
    this.helpCooldownUntil = 0;
    this.reachedMilestones.clear();
    this.selectedNationId = null;
    if (!demo) {
      this.runStartingNationId = player.id;
      this.runStartingNationName = player.name;
      this.runStartingNationCode = player.code;
      const initialPct = this.totalLandTiles > 0 ? (player.tileCount / this.totalLandTiles) * 100 : 0;
      this.runBestLandPct = initialPct;
      if (initialPct > this.records.bestLandPct) {
        this.records.bestLandPct = initialPct;
      }
      this.records.gamesPlayed++;
    } else {
      this.runStartingNationId = null;
      this.runStartingNationName = '';
      this.runStartingNationCode = '';
      this.runBestLandPct = 0;
    }
    this.nextDemoActionAt = 1.5;

    this.pendingSounds.spawn = true;
    this.addAnnouncement(
      `${player.name.toUpperCase()} DEPLOYED!`,
      demo ? 'AUTO DEMO ACTIVE · CLICK OR PRESS KEY TO TAKE OVER' : '12s PEACE SHIELD ACTIVE',
      '#facc15',
      2.6,
      1.15
    );
    return true;
  }

  startDemoMode(): boolean {
    this.resetWorld();
    // Pick a larger nation (>= 25 tiles, or top 15 by tile count)
    const candidates = this.nations
      .filter((n) => n.alive && n.tileCount >= 20)
      .sort((a, b) => b.tileCount - a.tileCount)
      .slice(0, 18);
    const pool = candidates.length > 0 ? candidates : this.nations.filter((n) => n.alive);
    if (pool.length === 0) return false;
    const chosen = pool[Math.floor(this.rng() * pool.length)];
    this.selectedNationId = chosen.id;
    return this.spawnAsSelected(true);
  }

  exitDemoAndReset(): void {
    this.demoMode = false;
    this.resetWorld();
  }

  addAnnouncement(text: string, subtext: string | undefined, color: string, duration = 2.4, scale = 1): void {
    this.announcements.push({
      id: this.nextAnnouncementId++,
      text,
      subtext,
      color,
      duration,
      remaining: duration,
      scale,
    });
    if (this.announcements.length > 4) {
      this.announcements.shift();
    }
  }

  launchAttack(attackerId: number, defenderId: number, ratio: number): boolean {
    if (this.phase !== 'playing') return false;
    if (attackerId === defenderId) return false;
    const attacker = this.nations[attackerId];
    const defender = this.nations[defenderId];
    if (!attacker || !defender || !attacker.alive || !defender.alive) return false;

    // Prevent direct attacks between player and allied nations
    if (
      (attackerId === this.playerNationId && defender.alliedWithPlayer) ||
      (defenderId === this.playerNationId && attacker.alliedWithPlayer)
    ) {
      return false;
    }

    const force = Math.floor(attacker.troops * ratio);
    if (force < 2) return false;

    attacker.troops -= force;

    if (attackerId === this.playerNationId) {
      defender.lastAttackedByPlayerAt = this.simTime;
      this.pendingSounds.send = true;
    }

    // Check if there's an existing attack from attacker -> defender to reinforce
    const existing = this.attacks.find(
      (a) => a.attackerId === attackerId && a.defenderId === defenderId
    );
    if (existing) {
      existing.force += force;
      existing.initialForce += force;
      return true;
    }

    const frontier = this.computeInitialFrontier(attackerId, defenderId);
    if (frontier.length === 0) {
      // Refund if defender unexpectedly has no tiles
      attacker.troops += force;
      return false;
    }

    this.attacks.push({
      id: this.nextAttackId++,
      attackerId,
      defenderId,
      force,
      initialForce: force,
      progress: 0,
      frontier,
      frontierSet: new Set(frontier),
      lastCaptureTile: frontier[0],
    });

    // If AI attacks the player, allies with > 60 troops may auto-respond
    if (defenderId === this.playerNationId) {
      this.triggerAutoAllyDefense(attackerId);
    }

    return true;
  }

  private triggerAutoAllyDefense(enemyId: number): void {
    const allies = this.nations.filter(
      (n) =>
        n.alive &&
        n.alliedWithPlayer &&
        n.id !== enemyId &&
        n.troops > CONSTANTS.AUTO_HELP_MIN_TROOPS &&
        this.simTime - n.lastAutoHelpAt >= 8
    );
    let helpers = 0;
    for (const ally of allies) {
      if (this.rng() < 0.45) {
        ally.lastAutoHelpAt = this.simTime;
        if (this.launchAttack(ally.id, enemyId, CONSTANTS.AUTO_HELP_SEND_RATIO)) {
          helpers++;
        }
      }
    }
    if (helpers > 0) {
      this.addAnnouncement(
        'ALLIED COUNTER-ATTACK!',
        `${helpers} ${helpers === 1 ? 'ally' : 'allies'} defending your borders`,
        '#4ade80',
        2.0,
        0.95
      );
    }
  }

  playerAttackSelected(): boolean {
    if (this.phase !== 'playing' || this.playerNationId === null || this.selectedNationId === null) {
      return false;
    }
    if (this.selectedNationId === this.playerNationId) return false;
    const target = this.nations[this.selectedNationId];
    if (!target || !target.alive || target.alliedWithPlayer) return false;
    return this.launchAttack(this.playerNationId, target.id, this.sendPct);
  }

  requestAllianceWithSelected(): { outcome: 'accepted' | 'refused' | 'cooldown' | 'invalid'; odds?: number } {
    if (this.phase !== 'playing' || this.playerNationId === null || this.selectedNationId === null) {
      return { outcome: 'invalid' };
    }
    const player = this.nations[this.playerNationId];
    const target = this.nations[this.selectedNationId];
    if (!player || !target || !player.alive || !target.alive) return { outcome: 'invalid' };
    if (target.id === player.id || target.alliedWithPlayer) return { outcome: 'invalid' };

    if (this.simTime < target.allyCooldownUntil) {
      const waitSec = Math.ceil(target.allyCooldownUntil - this.simTime);
      this.pendingSounds.refusal = true;
      this.addAnnouncement(
        'TOO SOON TO ASK!',
        `Wait ${waitSec}s before asking ${target.name}`,
        '#fbbf24',
        1.8,
        0.95
      );
      return { outcome: 'cooldown' };
    }

    target.allyCooldownUntil = this.simTime + CONSTANTS.ALLY_COOLDOWN_SEC;
    const survivingAllies = this.getSurvivingAlliesCount();
    const odds = computeAllianceOdds({
      playerTroops: player.troops,
      targetTroops: target.troops,
      playerTiles: player.tileCount,
      targetTiles: target.tileCount,
      existingAllies: survivingAllies,
      lastAttackedByPlayerAt: target.lastAttackedByPlayerAt,
      simTime: this.simTime,
    });

    if (this.rng() < odds) {
      target.alliedWithPlayer = true;
      this.cancelAttacksBetween(player.id, target.id);
      this.pendingSounds.allyAccept = true;
      this.addAnnouncement(
        `ALLIANCE FORMED!`,
        `${target.name} is now your ally`,
        '#4ade80',
        2.3,
        1.05
      );
      return { outcome: 'accepted', odds };
    } else {
      this.pendingSounds.refusal = true;
      const grudge =
        target.lastAttackedByPlayerAt >= 0 &&
        this.simTime - target.lastAttackedByPlayerAt < CONSTANTS.ALLY_GRUDGE_SEC;
      this.addAnnouncement(
        'ALLIANCE REFUSED',
        grudge ? `${target.name} remembers your recent attack!` : `${target.name} declined your pact`,
        '#f87171',
        2.0,
        0.95
      );
      return { outcome: 'refused', odds };
    }
  }

  private cancelAttacksBetween(aId: number, bId: number): void {
    const remaining: ActiveAttack[] = [];
    for (const atk of this.attacks) {
      const match =
        (atk.attackerId === aId && atk.defenderId === bId) ||
        (atk.attackerId === bId && atk.defenderId === aId);
      if (match) {
        const attacker = this.nations[atk.attackerId];
        if (attacker && attacker.alive && atk.force > 0) {
          attacker.troops += atk.force;
        }
      } else {
        remaining.push(atk);
      }
    }
    this.attacks = remaining;
  }

  callAlliedHelpOnSelected(): { outcome: 'sent' | 'cooldown' | 'no_allies' | 'invalid'; alliesJoined: number; totalForce: number } {
    if (this.phase !== 'playing' || this.playerNationId === null || this.selectedNationId === null) {
      return { outcome: 'invalid', alliesJoined: 0, totalForce: 0 };
    }
    const target = this.nations[this.selectedNationId];
    if (!target || !target.alive || target.id === this.playerNationId || target.alliedWithPlayer) {
      return { outcome: 'invalid', alliesJoined: 0, totalForce: 0 };
    }

    if (this.simTime < this.helpCooldownUntil) {
      const waitSec = Math.ceil(this.helpCooldownUntil - this.simTime);
      this.pendingSounds.refusal = true;
      this.addAnnouncement(
        'ALLIES REGROUPING',
        `Help ready in ${waitSec}s`,
        '#c084fc',
        1.8,
        0.95
      );
      return { outcome: 'cooldown', alliesJoined: 0, totalForce: 0 };
    }

    const eligibleAllies = this.nations.filter(
      (n) => n.alive && n.alliedWithPlayer && n.troops > CONSTANTS.HELP_MIN_TROOPS
    );

    if (eligibleAllies.length === 0) {
      this.pendingSounds.refusal = true;
      const totalAllies = this.getSurvivingAlliesCount();
      this.addAnnouncement(
        'NO ALLIED SUPPORT READY',
        totalAllies === 0 ? 'Form alliances first' : 'Allies need > 40 troops to assist',
        '#c084fc',
        2.0,
        0.95
      );
      return { outcome: 'no_allies', alliesJoined: 0, totalForce: 0 };
    }

    let joined = 0;
    let totalForce = 0;
    for (const ally of eligibleAllies) {
      const expectedForce = Math.floor(ally.troops * CONSTANTS.HELP_SEND_RATIO);
      if (this.launchAttack(ally.id, target.id, CONSTANTS.HELP_SEND_RATIO)) {
        joined++;
        totalForce += expectedForce;
      }
    }

    if (joined > 0) {
      this.helpCooldownUntil = this.simTime + CONSTANTS.HELP_COOLDOWN_SEC;
      this.pendingSounds.help = true;
      this.addAnnouncement(
        'ALLIES MOBILIZED!',
        `${joined} ${joined === 1 ? 'ally' : 'allies'} sent ${formatTroops(totalForce)} troops at ${target.name}`,
        '#c084fc',
        2.3,
        1.05
      );
      return { outcome: 'sent', alliesJoined: joined, totalForce };
    }

    return { outcome: 'no_allies', alliesJoined: 0, totalForce: 0 };
  }

  getSurvivingAlliesCount(): number {
    let count = 0;
    for (const n of this.nations) {
      if (n.alive && n.alliedWithPlayer) count++;
    }
    return count;
  }

  private computeInitialFrontier(attackerId: number, defenderId: number): number[] {
    const shared: number[] = [];
    const attacker = this.nations[attackerId];
    const d = this.nations[defenderId];

    // Scan defender's bounding box for tiles adjacent to attacker
    for (let y = d.minY; y <= d.maxY; y++) {
      for (let x = d.minX; x <= d.maxX; x++) {
        const idx = y * MAP_W + x;
        if (this.ownerGrid[idx] !== defenderId) continue;
        const adj =
          (x > 0 && this.ownerGrid[idx - 1] === attackerId) ||
          (x < MAP_W - 1 && this.ownerGrid[idx + 1] === attackerId) ||
          (y > 0 && this.ownerGrid[idx - MAP_W] === attackerId) ||
          (y < MAP_H - 1 && this.ownerGrid[idx + MAP_W] === attackerId);
        if (adj) shared.push(idx);
      }
    }

    if (shared.length > 0) {
      shared.sort((a, b) => {
        const ax = (a % MAP_W) - attacker.centerX;
        const ay = ((a / MAP_W) | 0) - attacker.centerY;
        const bx = (b % MAP_W) - attacker.centerX;
        const by = ((b / MAP_W) | 0) - attacker.centerY;
        return ax * ax + ay * ay - (bx * bx + by * by);
      });
      return shared;
    }

    // Distant attack: start at defender tile nearest attacker's center
    let bestTile = -1;
    let bestDist = Infinity;
    for (let y = d.minY; y <= d.maxY; y++) {
      for (let x = d.minX; x <= d.maxX; x++) {
        const idx = y * MAP_W + x;
        if (this.ownerGrid[idx] !== defenderId) continue;
        const dx = x - attacker.centerX;
        const dy = y - attacker.centerY;
        const dist = dx * dx + dy * dy;
        if (dist < bestDist) {
          bestDist = dist;
          bestTile = idx;
        }
      }
    }
    return bestTile >= 0 ? [bestTile] : [];
  }

  step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    // Visual effects decay even during hitstop / gameover
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].timer -= dt;
      if (this.flashes[i].timer <= 0) {
        this.flashes.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 12 * dt; // subtle arc gravity
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.announcements.length - 1; i >= 0; i--) {
      this.announcements[i].remaining -= dt;
      if (this.announcements[i].remaining <= 0) {
        this.announcements.splice(i, 1);
      }
    }

    if (this.phase === 'gameover') {
      if (this.gameOverResult) {
        this.gameOverResult.timeRemaining -= dt;
        if (this.gameOverResult.timeRemaining <= 0) {
          if (this.demoMode) {
            this.startDemoMode();
          } else {
            this.resetWorld();
          }
        }
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.simTime += dt;

    // 1. Troop production for every surviving nation
    for (const n of this.nations) {
      if (!n.alive) continue;
      n.troops += computeProductionPerSec(n.tileCount) * dt;
    }

    // 2. Demo AI controller (if in demo mode)
    if (this.demoMode && this.simTime >= this.nextDemoActionAt) {
      this.stepDemoController();
      this.nextDemoActionAt = this.simTime + 1.8 + this.rng() * 1.4;
    }

    // 3. Computer-controlled nations AI
    this.stepAiNations();

    // 4. Advance active attacks tile by tile
    this.stepAttacks(dt);

    // 5. Check player land milestones & update best land %
    this.checkMilestones();
  }

  private stepDemoController(): void {
    if (this.playerNationId === null) return;
    const player = this.nations[this.playerNationId];
    if (!player || !player.alive) return;

    // Pick a neighboring or nearby weaker non-allied nation
    const neighbors = Array.from(this.nationNeighbors.get(player.id) ?? []).filter((id) => {
      const t = this.nations[id];
      return t && t.alive && !t.alliedWithPlayer;
    });

    let target: NationState | null = null;
    if (neighbors.length > 0) {
      neighbors.sort((a, b) => this.nations[a].troops - this.nations[b].troops);
      target = this.nations[neighbors[0]];
    } else {
      const aliveEnemies = this.nations.filter(
        (n) => n.alive && n.id !== player.id && !n.alliedWithPlayer
      );
      if (aliveEnemies.length > 0) {
        aliveEnemies.sort((a, b) => {
          const da = Math.hypot(a.centerX - player.centerX, a.centerY - player.centerY);
          const db = Math.hypot(b.centerX - player.centerX, b.centerY - player.centerY);
          return da - db;
        });
        target = aliveEnemies[0];
      }
    }

    if (!target) return;
    this.selectedNationId = target.id;

    // Occasionally form an alliance if stronger neighbor isn't hostile yet
    if (this.getSurvivingAlliesCount() < 2 && this.rng() < 0.14 && this.simTime >= target.allyCooldownUntil) {
      this.requestAllianceWithSelected();
      return;
    }

    // Occasionally call allied help
    if (this.getSurvivingAlliesCount() > 0 && this.simTime >= this.helpCooldownUntil && this.rng() < 0.25) {
      this.callAlliedHelpOnSelected();
    }

    if (player.troops * 0.5 > target.troops * 0.85 || player.troops > 2500) {
      this.sendPct = player.troops > target.troops * 2 ? 0.5 : 0.75;
      this.launchAttack(player.id, target.id, this.sendPct);
    }
  }

  private stepAiNations(): void {
    const aiAttacks = this.attacks.filter((a) => a.attackerId !== this.playerNationId);
    if (aiAttacks.length >= CONSTANTS.MAX_AI_SIMULTANEOUS_ATTACKS) return;

    // Gradually scale aggression over time (0 -> 1 over ~200s)
    const aggression = Math.min(1, this.simTime / 200);
    const checkInterval = 3.2 - aggression * 1.6;
    const strengthThreshold = 1.28 - aggression * 0.42; // starts cautious (1.28x), drops to ~0.86x

    let slotsLeft = CONSTANTS.MAX_AI_SIMULTANEOUS_ATTACKS - aiAttacks.length;

    for (const n of this.nations) {
      if (slotsLeft <= 0) break;
      if (!n.alive || n.id === this.playerNationId) continue;
      if (this.simTime < n.nextAiCheckAt) continue;

      n.nextAiCheckAt = this.simTime + checkInterval * (0.7 + this.rng() * 0.7);

      // Cap per-AI simultaneous attacks at 2
      const activeFromThis = this.attacks.filter((a) => a.attackerId === n.id).length;
      if (activeFromThis >= 2) continue;
      if (n.troops < 120) continue;

      const neighbors = Array.from(this.nationNeighbors.get(n.id) ?? []);
      if (neighbors.length === 0) continue;

      // Filter valid targets (respect 12s player protection and alliance rules)
      const validTargets: NationState[] = [];
      for (const tid of neighbors) {
        const t = this.nations[tid];
        if (!t || !t.alive) continue;
        if (tid === this.playerNationId) {
          if (this.simTime < CONSTANTS.PLAYER_PROTECTION_SEC) continue;
          if (n.alliedWithPlayer) continue;
        }
        if (n.alliedWithPlayer && tid === this.playerNationId) continue;
        validTargets.push(t);
      }

      if (validTargets.length === 0) continue;

      // Pick weakest valid neighbor
      validTargets.sort((a, b) => a.troops - b.troops);
      const target = validTargets[0];
      const sendRatio = aggression > 0.5 && this.rng() < 0.4 ? 0.6 : 0.45;
      const committed = n.troops * sendRatio;

      if (committed >= target.troops * strengthThreshold) {
        if (this.launchAttack(n.id, target.id, sendRatio)) {
          slotsLeft--;
        }
      }
    }
  }

  private stepAttacks(dt: number): void {
    const finishedIds = new Set<number>();

    for (const atk of this.attacks) {
      if (finishedIds.has(atk.id)) continue;
      const attacker = this.nations[atk.attackerId];
      const defender = this.nations[atk.defenderId];

      if (!attacker || !defender || !attacker.alive || !defender.alive || atk.force <= 0) {
        finishedIds.add(atk.id);
        continue;
      }

      // Larger forces capture tiles faster
      const tilesPerSec = Math.min(75, Math.max(4.5, 3.5 + Math.sqrt(atk.force) * 0.42));
      atk.progress += tilesPerSec * dt;

      let steps = Math.floor(atk.progress);
      if (steps <= 0) continue;
      atk.progress -= steps;

      let capturedSomething = false;
      let defenderEliminated = false;

      while (steps > 0 && atk.force > 0 && defender.alive && defender.tileCount > 0) {
        steps--;

        // Pop next valid tile belonging to defender
        let targetTile = -1;
        while (atk.frontier.length > 0) {
          const cand = atk.frontier.shift()!;
          atk.frontierSet.delete(cand);
          if (this.ownerGrid[cand] === defender.id) {
            targetTile = cand;
            break;
          }
        }

        // If frontier exhausted (e.g. disconnected island), find nearest remaining tile of defender
        if (targetTile < 0) {
          targetTile = this.findNearestTileOfNation(defender.id, atk.lastCaptureTile);
        }

        if (targetTile < 0) {
          defenderEliminated = true;
          break;
        }

        const { defensivePortion, totalCost } = computeTileCaptureCost(
          defender.troops,
          defender.tileCount
        );

        if (atk.force < totalCost) {
          // Cannot pay for another tile: reduce defender's troops by remaining force and end attack
          defender.troops = Math.max(0, defender.troops - atk.force);
          atk.force = 0;
          finishedIds.add(atk.id);
          break;
        }

        // Pay cost & capture tile
        atk.force -= totalCost;
        defender.troops = Math.max(0, defender.troops - defensivePortion);

        this.ownerGrid[targetTile] = attacker.id;
        atk.lastCaptureTile = targetTile;
        capturedSomething = true;

        // Add defender neighbors of captured tile to frontier
        const tx = targetTile % MAP_W;
        const ty = (targetTile - tx) / MAP_W;
        const nbs = [
          tx > 0 ? targetTile - 1 : -1,
          tx < MAP_W - 1 ? targetTile + 1 : -1,
          ty > 0 ? targetTile - MAP_W : -1,
          ty < MAP_H - 1 ? targetTile + MAP_W : -1,
        ];
        for (let k = 0; k < 4; k++) {
          const nb = nbs[k];
          if (nb >= 0 && this.ownerGrid[nb] === defender.id && !atk.frontierSet.has(nb)) {
            atk.frontier.push(nb);
            atk.frontierSet.add(nb);
          }
        }

        // Flash & particle juice for player/enemy captures
        if (attacker.id === this.playerNationId || defender.id === this.playerNationId) {
          const isPlayerAtk = attacker.id === this.playerNationId;
          this.flashes.push({
            tileIdx: targetTile,
            timer: 0.24,
            duration: 0.24,
            color: isPlayerAtk ? '#fef08a' : '#fca5a5',
          });
          if (this.particles.length < 220 && this.rng() < 0.55) {
            this.spawnCaptureParticles(tx, ty, isPlayerAtk ? '#facc15' : '#ef4444', 3);
          }
        }

        // Update tile counts quickly (full bounds updated below if captured)
        attacker.tileCount++;
        defender.tileCount--;

        // Check capital capture!
        if (targetTile === defender.capitalTile && !defender.capitalCaptured) {
          defender.capitalCaptured = true;
          const stolen = defender.troops * CONSTANTS.CAPITAL_STEAL_RATIO;
          defender.troops = Math.max(0, defender.troops - stolen);
          atk.force += stolen;

          if (defender.id === this.playerNationId) {
            this.pendingSounds.capital = true;
            this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.7);
            this.hitstopTimer = 0.06;
            this.addAnnouncement(
              'YOUR CAPITAL FELL!',
              `${attacker.name} seized ${formatTroops(stolen)} troops`,
              '#ef4444',
              2.6,
              1.15
            );
          } else if (attacker.id === this.playerNationId) {
            this.pendingSounds.capital = true;
            this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
            this.hitstopTimer = 0.05;
            this.spawnCaptureParticles(tx, ty, '#fde047', 16);
            this.addAnnouncement(
              `${defender.name.toUpperCase()} CAPITAL CAPTURED!`,
              `+${formatTroops(stolen)} troops joined your force`,
              '#facc15',
              2.3,
              1.05
            );
          }
        }

        if (defender.tileCount <= 0) {
          defenderEliminated = true;
          break;
        }
      }

      if (capturedSomething) {
        if (attacker.id === this.playerNationId) {
          this.pendingSounds.capture = true;
        }
        this.recomputeNationBounds(attacker.id);
        this.recomputeNationBounds(defender.id);
        this.rebuildNeighborGraph();
      }

      if (defenderEliminated || defender.tileCount <= 0) {
        this.eliminateNation(defender.id, attacker.id);
        finishedIds.add(atk.id);
      } else if (atk.force <= 0) {
        finishedIds.add(atk.id);
      }
    }

    if (finishedIds.size > 0) {
      const next: ActiveAttack[] = [];
      for (const atk of this.attacks) {
        if (finishedIds.has(atk.id)) {
          const attacker = this.nations[atk.attackerId];
          if (attacker && attacker.alive && atk.force > 0) {
            attacker.troops += atk.force;
          }
        } else {
          next.push(atk);
        }
      }
      this.attacks = next;
    }
  }

  private findNearestTileOfNation(nationId: number, refTile: number): number {
    const d = this.nations[nationId];
    const rx = refTile >= 0 ? refTile % MAP_W : d.centerX;
    const ry = refTile >= 0 ? (refTile / MAP_W) | 0 : d.centerY;
    let best = -1;
    let bestDist = Infinity;
    for (let y = d.minY; y <= d.maxY; y++) {
      for (let x = d.minX; x <= d.maxX; x++) {
        const idx = y * MAP_W + x;
        if (this.ownerGrid[idx] !== nationId) continue;
        const dist = (x - rx) * (x - rx) + (y - ry) * (y - ry);
        if (dist < bestDist) {
          bestDist = dist;
          best = idx;
        }
      }
    }
    return best;
  }

  private spawnCaptureParticles(tx: number, ty: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 2 + this.rng() * 5.5;
      this.particles.push({
        x: tx + 0.5,
        y: ty + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        life: 0.35 + this.rng() * 0.3,
        maxLife: 0.65,
        color,
        size: 0.4 + this.rng() * 0.45,
      });
    }
  }

  private eliminateNation(defenderId: number, attackerId: number): void {
    const defender = this.nations[defenderId];
    if (!defender.alive) return;
    defender.alive = false;
    defender.troops = 0;
    defender.tileCount = 0;

    if (this.selectedNationId === defenderId) {
      this.selectedNationId = null;
    }

    // Cancel all active attacks FROM defender, and refund any OTHER attacks targeting defender
    const survivingAttacks: ActiveAttack[] = [];
    for (const atk of this.attacks) {
      if (atk.attackerId === defenderId) {
        continue;
      }
      if (atk.defenderId === defenderId) {
        const a = this.nations[atk.attackerId];
        if (a && a.alive && atk.force > 0) {
          a.troops += atk.force;
        }
        continue;
      }
      survivingAttacks.push(atk);
    }
    this.attacks = survivingAttacks;

    if (attackerId === this.playerNationId) {
      this.playerConquests++;
      if (this.simTime - this.lastConquestAt <= 22) {
        this.conquestStreak++;
      } else {
        this.conquestStreak = 1;
      }
      this.lastConquestAt = this.simTime;

      if (!this.demoMode && this.playerConquests > this.records.bestConquests) {
        this.records.bestConquests = this.playerConquests;
      }

      this.pendingSounds.conquest = this.conquestStreak;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.65);
      this.hitstopTimer = 0.055;
      this.addAnnouncement(
        `${defender.name.toUpperCase()} CONQUERED!`,
        `Conquests: ${this.playerConquests}${this.conquestStreak >= 2 ? ` · ${this.conquestStreak}x STREAK!` : ''}`,
        '#fde047',
        2.5,
        1.15
      );
    }

    // Check victory or defeat
    if (this.playerNationId !== null) {
      const player = this.nations[this.playerNationId];
      if (defenderId === this.playerNationId || !player.alive || player.tileCount <= 0) {
        this.triggerDefeat();
        return;
      }
      if (player.tileCount >= this.totalLandTiles) {
        this.triggerVictory();
      }
    }
  }

  private checkMilestones(): void {
    if (this.playerNationId === null || this.totalLandTiles <= 0) return;
    const player = this.nations[this.playerNationId];
    if (!player || !player.alive) return;

    const pct = (player.tileCount / this.totalLandTiles) * 100;
    if (!this.demoMode) {
      if (pct > this.runBestLandPct) {
        this.runBestLandPct = pct;
      }
      if (pct > this.records.bestLandPct) {
        this.records.bestLandPct = pct;
      }
    }

    for (const m of CONSTANTS.LAND_MILESTONES) {
      if (pct >= m && !this.reachedMilestones.has(m)) {
        this.reachedMilestones.add(m);
        this.pendingSounds.conquest = Math.max(this.pendingSounds.conquest, 1);
        this.addAnnouncement(
          `${m}% OF WORLD CONTROLLED!`,
          `${player.name} expands across the globe`,
          '#38bdf8',
          2.3,
          1.05
        );
      }
    }

    if (player.tileCount >= this.totalLandTiles) {
      this.triggerVictory();
    }
  }

  private triggerDefeat(): void {
    if (this.phase === 'gameover') return;
    const prevBest = this.records.bestConquests;
    const isNewBest = !this.demoMode && this.playerConquests >= prevBest && this.playerConquests > 0;
    const player = this.playerNationId !== null ? this.nations[this.playerNationId] : null;
    const pct = player && this.totalLandTiles > 0 ? (player.tileCount / this.totalLandTiles) * 100 : 0;

    this.phase = 'gameover';
    this.pendingSounds.defeat = true;
    this.shakeTrauma = 1;
    this.gameOverResult = {
      won: false,
      conquests: this.playerConquests,
      landPct: Number(pct.toFixed(1)),
      previousBestConquests: prevBest,
      isNewBestConquests: isNewBest,
      timeRemaining: CONSTANTS.DEFEAT_RESET_SEC,
    };
    this.addAnnouncement(
      'DEFEAT!',
      `Conquests: ${this.playerConquests}`,
      '#ef4444',
      CONSTANTS.DEFEAT_RESET_SEC,
      1.2
    );
  }

  private triggerVictory(): void {
    if (this.phase === 'gameover') return;
    const prevBest = this.records.bestConquests;
    const isNewBest = !this.demoMode && this.playerConquests >= prevBest;
    if (!this.demoMode) {
      this.runBestLandPct = 100;
      this.records.victories++;
      this.records.bestLandPct = 100;
      if (this.playerConquests > this.records.bestConquests) {
        this.records.bestConquests = this.playerConquests;
      }
    }

    this.phase = 'gameover';
    this.pendingSounds.victory = true;
    this.shakeTrauma = 0.85;
    this.gameOverResult = {
      won: true,
      conquests: this.playerConquests,
      landPct: 100,
      previousBestConquests: prevBest,
      isNewBestConquests: isNewBest,
      timeRemaining: CONSTANTS.VICTORY_RESET_SEC,
    };
    this.addAnnouncement(
      'WORLD DOMINATION!',
      `All 193 nations united · ${this.playerConquests} conquests`,
      '#fde047',
      CONSTANTS.VICTORY_RESET_SEC,
      1.3
    );
  }
}
