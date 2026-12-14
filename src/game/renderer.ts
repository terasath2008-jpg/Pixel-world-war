import { formatTroops, GameEngine } from './engine';
import { NATIONS_DATA, sampleFlagColor } from './nations';
import { MAP_H, MAP_W, TOTAL_TILES } from './worldMap';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  minZoom: number;
  maxZoom: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const rgbCache = new Map<string, [number, number, number]>();
function getRgb(hex: string): [number, number, number] {
  let v = rgbCache.get(hex);
  if (!v) {
    v = hexToRgb(hex);
    rgbCache.set(hex, v);
  }
  return v;
}

const OCEAN_COLORS: Record<number, [number, number, number]> = {
  1: [38, 116, 176],
  2: [28, 92, 148],
  3: [20, 70, 122],
  4: [14, 52, 98],
  255: [10, 38, 76],
};

interface HighlightEdge {
  x: number;
  y: number;
  side: 0 | 1 | 2 | 3; // 0:L, 1:R, 2:T, 3:B
  kind: 0 | 1 | 2; // 0:ally, 1:player, 2:selected
}

interface FoamEdge {
  x: number;
  y: number;
  side: 0 | 1 | 2 | 3;
}

interface WaveSpot {
  x: number;
  y: number;
  glint: boolean;
}

// Bake base tiles + crisp dark borders at 3x pixel resolution (840x420) only when territory changes
const BAKE_SCALE = 3;

export class WorldRenderer {
  private pixelCanvas: HTMLCanvasElement;
  private pixelCtx: CanvasRenderingContext2D;
  private pixelImageData: ImageData;

  private bakedCanvas: HTMLCanvasElement;
  private bakedCtx: CanvasRenderingContext2D;

  private lastTileChecksum = -1;
  private lastBakedAt = -999;

  private lastHighlightKey = '';
  private highlightEdges: HighlightEdge[] = [];

  private oceanBaked = false;
  private foamEdges: FoamEdge[] = [];
  private waveSpots: WaveSpot[] = [];

  private vignetteW = 0;
  private vignetteH = 0;
  private vignetteGrad: CanvasGradient | null = null;
  private sortedNationsCache: GameEngine['nations'] = [];
  private lastSortKey = '';

  constructor() {
    this.pixelCanvas = document.createElement('canvas');
    this.pixelCanvas.width = MAP_W;
    this.pixelCanvas.height = MAP_H;
    this.pixelCtx = this.pixelCanvas.getContext('2d')!;
    this.pixelImageData = this.pixelCtx.createImageData(MAP_W, MAP_H);

    this.bakedCanvas = document.createElement('canvas');
    this.bakedCanvas.width = MAP_W * BAKE_SCALE;
    this.bakedCanvas.height = MAP_H * BAKE_SCALE;
    this.bakedCtx = this.bakedCanvas.getContext('2d')!;
  }

  private precomputeOceanDecor(engine: GameEngine): void {
    const waterDist = engine.baseWorld.waterDist;
    const ownerGrid = engine.ownerGrid;
    this.foamEdges = [];
    this.waveSpots = [];

    for (let y = 0; y < MAP_H; y++) {
      const row = y * MAP_W;
      for (let x = 0; x < MAP_W; x++) {
        const idx = row + x;
        if (waterDist[idx] === 1) {
          if (x > 0 && ownerGrid[idx - 1] >= 0) this.foamEdges.push({ x, y, side: 0 });
          if (x < MAP_W - 1 && ownerGrid[idx + 1] >= 0) this.foamEdges.push({ x, y, side: 1 });
          if (y > 0 && ownerGrid[idx - MAP_W] >= 0) this.foamEdges.push({ x, y, side: 2 });
          if (y < MAP_H - 1 && ownerGrid[idx + MAP_W] >= 0) this.foamEdges.push({ x, y, side: 3 });
        } else if (ownerGrid[idx] < 0 && x % 3 === 0 && y % 2 === 0) {
          const hash = (x * 73 + y * 139) % 31;
          if (hash <= 2) {
            this.waveSpots.push({ x, y, glint: hash === 0 });
          }
        }
      }
    }
    this.oceanBaked = true;
  }

  private computeTileChecksum(engine: GameEngine): number {
    let sum = engine.totalLandTiles;
    for (let i = 0; i < engine.nations.length; i++) {
      const n = engine.nations[i];
      sum = (sum * 31 + n.tileCount + (n.minX << 3) + (n.maxX << 5)) | 0;
    }
    return sum;
  }

  private bakeWorldLayer(engine: GameEngine): void {
    const data = this.pixelImageData.data;
    const ownerGrid = engine.ownerGrid;
    const waterDist = engine.baseWorld.waterDist;
    const nations = engine.nations;

    for (let y = 0; y < MAP_H; y++) {
      const row = y * MAP_W;
      for (let x = 0; x < MAP_W; x++) {
        const idx = row + x;
        const p = idx * 4;
        const owner = ownerGrid[idx];

        if (owner < 0) {
          const wd = waterDist[idx];
          const c = OCEAN_COLORS[wd] ?? OCEAN_COLORS[255];
          data[p] = c[0];
          data[p + 1] = c[1];
          data[p + 2] = c[2];
          data[p + 3] = 255;
        } else {
          const n = nations[owner];
          const w = Math.max(1, n.maxX - n.minX + 1);
          const h = Math.max(1, n.maxY - n.minY + 1);
          const u = w === 1 ? 0.5 : (x - n.minX + 0.5) / w;
          const v = h === 1 ? 0.5 : (y - n.minY + 0.5) / h;
          const hex = sampleFlagColor(NATIONS_DATA[owner].flag, u, v);
          const rgb = getRgb(hex);
          data[p] = rgb[0];
          data[p + 1] = rgb[1];
          data[p + 2] = rgb[2];
          data[p + 3] = 255;
        }
      }
    }

    this.pixelCtx.putImageData(this.pixelImageData, 0, 0);

    // Draw crisp scaled pixels + dark nation borders once into bakedCanvas
    const bctx = this.bakedCtx;
    bctx.imageSmoothingEnabled = false;
    bctx.clearRect(0, 0, MAP_W * BAKE_SCALE, MAP_H * BAKE_SCALE);
    bctx.drawImage(this.pixelCanvas, 0, 0, MAP_W * BAKE_SCALE, MAP_H * BAKE_SCALE);

    bctx.fillStyle = '#090d16';
    for (let y = 0; y < MAP_H; y++) {
      const row = y * MAP_W;
      for (let x = 0; x < MAP_W; x++) {
        const idx = row + x;
        const id = ownerGrid[idx];
        if (id < 0) continue;
        const bx = x * BAKE_SCALE;
        const by = y * BAKE_SCALE;
        if (x === 0 || ownerGrid[idx - 1] !== id) bctx.fillRect(bx, by, 1, BAKE_SCALE);
        if (x === MAP_W - 1 || ownerGrid[idx + 1] !== id) bctx.fillRect(bx + BAKE_SCALE - 1, by, 1, BAKE_SCALE);
        if (y === 0 || ownerGrid[idx - MAP_W] !== id) bctx.fillRect(bx, by, BAKE_SCALE, 1);
        if (y === MAP_H - 1 || ownerGrid[idx + MAP_W] !== id) bctx.fillRect(bx, by + BAKE_SCALE - 1, BAKE_SCALE, 1);
      }
    }
  }

  private rebuildHighlightEdges(engine: GameEngine): void {
    const ownerGrid = engine.ownerGrid;
    const playerId = engine.playerNationId;
    const selectedId = engine.selectedNationId;
    const edges: HighlightEdge[] = [];

    for (let i = 0; i < TOTAL_TILES; i++) {
      const id = ownerGrid[i];
      if (id < 0) continue;
      const isPlayer = id === playerId;
      const isAlly = engine.nations[id].alliedWithPlayer;
      const isSelected = id === selectedId && !isPlayer;
      if (!isPlayer && !isAlly && !isSelected) continue;

      const kind: 0 | 1 | 2 = isPlayer ? 1 : isAlly ? 0 : 2;
      const x = i % MAP_W;
      const y = (i - x) / MAP_W;

      if (x === 0 || ownerGrid[i - 1] !== id) edges.push({ x, y, side: 0, kind });
      if (x === MAP_W - 1 || ownerGrid[i + 1] !== id) edges.push({ x, y, side: 1, kind });
      if (y === 0 || ownerGrid[i - MAP_W] !== id) edges.push({ x, y, side: 2, kind });
      if (y === MAP_H - 1 || ownerGrid[i + MAP_W] !== id) edges.push({ x, y, side: 3, kind });
    }
    this.highlightEdges = edges;
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: GameEngine,
    cam: CameraState,
    timeSec: number
  ): void {
    if (!this.oceanBaked) {
      this.precomputeOceanDecor(engine);
    }

    const checksum = this.computeTileChecksum(engine);
    if (checksum !== this.lastTileChecksum && (this.lastTileChecksum === -1 || timeSec - this.lastBakedAt > 0.08)) {
      this.bakeWorldLayer(engine);
      this.lastTileChecksum = checksum;
      this.lastBakedAt = timeSec;
    }

    const alliesCount = engine.getSurvivingAlliesCount();
    const hKey = `${checksum}:${engine.playerNationId}:${engine.selectedNationId}:${alliesCount}`;
    if (hKey !== this.lastHighlightKey) {
      this.rebuildHighlightEdges(engine);
      this.lastHighlightKey = hKey;
    }

    const shakeMag = engine.shakeTrauma * engine.shakeTrauma * 10;
    const shakeX = shakeMag > 0.1 ? Math.sin(timeSec * 57) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? Math.cos(timeSec * 49) * shakeMag : 0;

    const zoom = cam.zoom;
    const originX = width * 0.5 - cam.x * zoom + shakeX;
    const originY = height * 0.5 - cam.y * zoom + shakeY;

    // 1. Ocean fill
    ctx.fillStyle = '#081b33';
    ctx.fillRect(0, 0, width, height);

    // 2. Baked pixel map (flags + dark borders + coastal bands)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.bakedCanvas,
      Math.round(originX),
      Math.round(originY),
      Math.round(MAP_W * zoom),
      Math.round(MAP_H * zoom)
    );
    ctx.restore();

    const minVisX = Math.max(0, Math.floor(-originX / zoom) - 1);
    const maxVisX = Math.min(MAP_W - 1, Math.ceil((width - originX) / zoom) + 1);
    const minVisY = Math.max(0, Math.floor(-originY / zoom) - 1);
    const maxVisY = Math.min(MAP_H - 1, Math.ceil((height - originY) / zoom) + 1);

    // 3. Lightweight coastal foam + animated ocean glints/waves
    this.drawOceanEffects(ctx, originX, originY, zoom, minVisX, maxVisX, minVisY, maxVisY, timeSec);

    // 4. Faint map grid lines
    this.drawGridLines(ctx, originX, originY, zoom, minVisX, maxVisX, minVisY, maxVisY);

    // 5. Highlighted borders (Player gold alternating, Ally green, Selected pulsing)
    this.drawHighlightBorders(ctx, originX, originY, zoom, timeSec);

    // 6. Flashing captured tiles
    for (const fl of engine.flashes) {
      const tx = fl.tileIdx % MAP_W;
      const ty = (fl.tileIdx - tx) / MAP_W;
      if (tx < minVisX || tx > maxVisX || ty < minVisY || ty > maxVisY) continue;
      ctx.globalAlpha = Math.max(0, fl.timer / fl.duration) * 0.85;
      ctx.fillStyle = fl.color;
      ctx.fillRect(originX + tx * zoom, originY + ty * zoom, zoom, zoom);
    }
    ctx.globalAlpha = 1;

    // 7. Capitals (stars)
    this.drawCapitals(ctx, engine, originX, originY, zoom, minVisX, maxVisX, minVisY, maxVisY);

    // 8. Attack arrows, arrowheads & remaining force
    this.drawAttacks(ctx, engine, originX, originY, zoom, timeSec);

    // 9. Particles
    for (const p of engine.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      const sz = Math.max(2, p.size * zoom);
      ctx.fillRect(originX + p.x * zoom - sz * 0.5, originY + p.y * zoom - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;

    // 10. Troop totals & country names
    this.drawNationLabels(ctx, width, height, engine, originX, originY, zoom);

    // 11. Cached soft dark vignette
    if (!this.vignetteGrad || this.vignetteW !== width || this.vignetteH !== height) {
      this.vignetteW = width;
      this.vignetteH = height;
      const g = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.35,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      g.addColorStop(0, 'rgba(4, 10, 22, 0)');
      g.addColorStop(1, 'rgba(4, 10, 22, 0.42)');
      this.vignetteGrad = g;
    }
    ctx.fillStyle = this.vignetteGrad;
    ctx.fillRect(0, 0, width, height);
  }

  private drawOceanEffects(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    zoom: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    timeSec: number
  ): void {
    const foamPulse = 0.25 + 0.14 * Math.sin(timeSec * 3.1);
    ctx.fillStyle = `rgba(219, 244, 255, ${foamPulse.toFixed(3)})`;
    const foamW = Math.max(1, zoom * 0.2);

    for (let i = 0; i < this.foamEdges.length; i++) {
      const e = this.foamEdges[i];
      if (e.x < minX || e.x > maxX || e.y < minY || e.y > maxY) continue;
      const sx = originX + e.x * zoom;
      const sy = originY + e.y * zoom;
      if (e.side === 0) ctx.fillRect(sx, sy, foamW, zoom);
      else if (e.side === 1) ctx.fillRect(sx + zoom - foamW, sy, foamW, zoom);
      else if (e.side === 2) ctx.fillRect(sx, sy, zoom, foamW);
      else ctx.fillRect(sx, sy + zoom - foamW, zoom, foamW);
    }

    const waveDrift = timeSec * 1.4;
    const waveW = Math.max(2, zoom * 0.7);
    const waveH = Math.max(1, zoom * 0.2);
    for (let i = 0; i < this.waveSpots.length; i++) {
      const w = this.waveSpots[i];
      if (w.x < minX || w.x > maxX || w.y < minY || w.y > maxY) continue;
      const phase = Math.sin(waveDrift + w.x * 0.35 + w.y * 0.5);
      if (phase > 0.28) {
        ctx.fillStyle = w.glint
          ? `rgba(255, 255, 255, ${(0.15 * phase).toFixed(2)})`
          : `rgba(125, 211, 252, ${(0.16 * phase).toFixed(2)})`;
        ctx.fillRect(originX + (w.x + 0.2) * zoom, originY + (w.y + 0.45) * zoom, waveW, waveH);
      }
    }
  }

  private drawGridLines(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    zoom: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    ctx.save();
    ctx.lineWidth = 1;
    if (zoom >= 8) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.beginPath();
      for (let x = minX; x <= maxX + 1; x++) {
        const px = Math.round(originX + x * zoom) + 0.5;
        ctx.moveTo(px, originY + minY * zoom);
        ctx.lineTo(px, originY + (maxY + 1) * zoom);
      }
      for (let y = minY; y <= maxY + 1; y++) {
        const py = Math.round(originY + y * zoom) + 0.5;
        ctx.moveTo(originX + minX * zoom, py);
        ctx.lineTo(originX + (maxX + 1) * zoom, py);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.065)';
    ctx.beginPath();
    const startMajorX = Math.floor(minX / 20) * 20;
    for (let x = startMajorX; x <= maxX + 1; x += 20) {
      if (x < 0 || x > MAP_W) continue;
      const px = Math.round(originX + x * zoom) + 0.5;
      ctx.moveTo(px, originY);
      ctx.lineTo(px, originY + MAP_H * zoom);
    }
    const startMajorY = Math.floor(minY / 20) * 20;
    for (let y = startMajorY; y <= maxY + 1; y += 20) {
      if (y < 0 || y > MAP_H) continue;
      const py = Math.round(originY + y * zoom) + 0.5;
      ctx.moveTo(originX, py);
      ctx.lineTo(originX + MAP_W * zoom, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawHighlightBorders(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    zoom: number,
    timeSec: number
  ): void {
    if (this.highlightEdges.length === 0) return;
    const hiW = Math.max(1.6, Math.min(3.6, zoom * 0.28));
    const goldPhase = Math.floor(timeSec * 4) % 2;
    const selPulse = Math.floor(timeSec * 5) % 2 === 0;

    for (let i = 0; i < this.highlightEdges.length; i++) {
      const e = this.highlightEdges[i];
      if (e.kind === 0) {
        ctx.fillStyle = '#22c55e';
      } else if (e.kind === 1) {
        ctx.fillStyle = (e.x + e.y + goldPhase) % 2 === 0 ? '#fde047' : '#d97706';
      } else {
        ctx.fillStyle = selPulse ? '#ffffff' : '#38bdf8';
      }

      const sx = originX + e.x * zoom;
      const sy = originY + e.y * zoom;
      if (e.side === 0) ctx.fillRect(sx, sy, hiW, zoom);
      else if (e.side === 1) ctx.fillRect(sx + zoom - hiW, sy, hiW, zoom);
      else if (e.side === 2) ctx.fillRect(sx, sy, zoom, hiW);
      else ctx.fillRect(sx, sy + zoom - hiW, zoom, hiW);
    }
  }

  private drawCapitals(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    originX: number,
    originY: number,
    zoom: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const r = Math.max(2.4, Math.min(6.5, zoom * 0.42));
    for (const n of engine.nations) {
      if (!n.alive || n.capitalCaptured || n.capitalTile < 0) continue;
      const cx = n.capitalTile % MAP_W;
      const cy = (n.capitalTile - cx) / MAP_W;
      if (cx < minX || cx > maxX || cy < minY || cy > maxY) continue;

      const px = originX + (cx + 0.5) * zoom;
      const py = originY + (cy + 0.5) * zoom;

      const isPlayer = n.id === engine.playerNationId;
      const isAlly = n.alliedWithPlayer;
      const isSelected = n.id === engine.selectedNationId;
      const fill = isPlayer ? '#fde047' : isAlly ? '#4ade80' : isSelected ? '#38bdf8' : '#ffffff';

      this.drawStar(ctx, px, py, r, fill);
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, fill: string): void {
    const innerR = outerR * 0.46;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(angle) * rad;
      const y = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  private drawAttacks(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    originX: number,
    originY: number,
    zoom: number,
    timeSec: number
  ): void {
    for (const atk of engine.attacks) {
      const attacker = engine.nations[atk.attackerId];
      const defender = engine.nations[atk.defenderId];
      if (!attacker || !defender) continue;

      const isPlayerAtk = atk.attackerId === engine.playerNationId;
      const isAgainstPlayer = atk.defenderId === engine.playerNationId;

      const sx = originX + (attacker.centerX + 0.5) * zoom;
      const sy = originY + (attacker.centerY + 0.5) * zoom;
      const txTile = atk.lastCaptureTile >= 0 ? atk.lastCaptureTile : defender.capitalTile;
      const tx = txTile >= 0 ? txTile % MAP_W : defender.centerX;
      const ty = txTile >= 0 ? (txTile - tx) / MAP_W : defender.centerY;
      const ex = originX + (tx + 0.5) * zoom;
      const ey = originY + (ty + 0.5) * zoom;

      const dx = ex - sx;
      const dy = ey - sy;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) continue;

      const color = isPlayerAtk ? '#facc15' : isAgainstPlayer ? '#ef4444' : '#fb923c';
      const lineW = isPlayerAtk || isAgainstPlayer ? 2.8 : 1.4;

      ctx.save();
      ctx.lineWidth = lineW + 2;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -timeSec * 34;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.lineWidth = lineW;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();

      const angle = Math.atan2(dy, dx);
      const headLen = isPlayerAtk || isAgainstPlayer ? 10 : 6;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-headLen, -headLen * 0.55);
      ctx.lineTo(-headLen, headLen * 0.55);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fill();
      ctx.restore();

      if (isPlayerAtk || isAgainstPlayer) {
        const mx = (sx + ex) * 0.5;
        const my = (sy + ey) * 0.5;
        const label = formatTroops(atk.force);
        ctx.font = '800 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#000';
        ctx.strokeText(label, mx, my - 8);
        ctx.fillStyle = isPlayerAtk ? '#fef08a' : '#fca5a5';
        ctx.fillText(label, mx, my - 8);
      }
    }
  }

  private drawNationLabels(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: GameEngine,
    originX: number,
    originY: number,
    zoom: number
  ): void {
    const sortKey = `${this.lastTileChecksum}:${engine.playerNationId}:${engine.selectedNationId}`;
    if (sortKey !== this.lastSortKey || this.sortedNationsCache.length === 0) {
      this.lastSortKey = sortKey;
      this.sortedNationsCache = engine.nations
        .filter((n) => n.alive)
        .sort((a, b) => {
          const pa = a.id === engine.playerNationId ? 2 : a.id === engine.selectedNationId ? 1 : 0;
          const pb = b.id === engine.playerNationId ? 2 : b.id === engine.selectedNationId ? 1 : 0;
          if (pa !== pb) return pb - pa;
          return b.tileCount - a.tileCount;
        });
    }
    const sorted = this.sortedNationsCache;

    const placedRects: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let labelsDrawn = 0;

    for (let i = 0; i < sorted.length; i++) {
      const n = sorted[i];
      if (!n.alive) continue;
      const px = originX + (n.centerX + 0.5) * zoom;
      const py = originY + (n.centerY + 0.5) * zoom;
      if (px < -40 || px > width + 40 || py < -30 || py > height + 30) continue;

      const isPlayer = n.id === engine.playerNationId;
      const isSelected = n.id === engine.selectedNationId;
      const isAlly = n.alliedWithPlayer;
      const spanW = (n.maxX - n.minX + 1) * zoom;
      const spanH = (n.maxY - n.minY + 1) * zoom;

      if (!isPlayer && !isSelected && !isAlly && spanW < 18 && spanH < 18) continue;
      if (!isPlayer && !isSelected && labelsDrawn > 45) continue;

      const showName = isPlayer || isSelected || (spanW >= 48 && spanH >= 18);
      const troopStr = formatTroops(n.troops);

      const fontSize = isPlayer || isSelected ? 12 : spanW > 70 ? 11 : 10;
      const boxW = Math.max(showName ? n.name.length * 6.8 : 28, troopStr.length * 7.5);
      const boxH = showName ? 24 : 13;

      const rect = {
        x1: px - boxW * 0.5 - 4,
        y1: py - boxH * 0.5 - 3,
        x2: px + boxW * 0.5 + 4,
        y2: py + boxH * 0.5 + 3,
      };

      if (!isPlayer && !isSelected) {
        let overlaps = false;
        for (const r of placedRects) {
          if (rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
      }

      placedRects.push(rect);
      labelsDrawn++;

      const textColor = isPlayer
        ? '#fde047'
        : isAlly
        ? '#4ade80'
        : isSelected
        ? '#38bdf8'
        : '#ffffff';

      if (showName) {
        ctx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(n.name, px, py - 6);
        ctx.fillStyle = textColor;
        ctx.fillText(n.name, px, py - 6);

        ctx.font = `700 ${fontSize - 1}px "JetBrains Mono", monospace`;
        ctx.lineWidth = 3;
        ctx.strokeText(troopStr, px, py + 7);
        ctx.fillStyle = isPlayer ? '#fef9c3' : '#e2e8f0';
        ctx.fillText(troopStr, px, py + 7);
      } else {
        ctx.font = `800 ${fontSize - 1}px "JetBrains Mono", monospace`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(troopStr, px, py);
        ctx.fillStyle = textColor;
        ctx.fillText(troopStr, px, py);
      }
    }
  }
}
