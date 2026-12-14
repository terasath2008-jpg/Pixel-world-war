import { NATIONS_DATA } from './nations';
import { LandmassTag } from './types';

export const MAP_W = 280;
export const MAP_H = 140;
export const TOTAL_TILES = MAP_W * MAP_H;

// Project (lon, lat) into [0..MAP_W-1, 0..MAP_H-1]
// Shifts Pacific wrap past -168 so Alaska stays on the left and Fiji/Samoa/Tonga sit cleanly on the right.
export function lonLatToGrid(lon: number, lat: number): { x: number; y: number } {
  const shiftedLon = lon < -166 ? lon + 360 : lon;
  const gx = Math.round(((shiftedLon + 168) / 364) * (MAP_W - 10) + 5);
  const gy = Math.round(((76 - lat) / 134) * (MAP_H - 12) + 5);
  return {
    x: Math.max(2, Math.min(MAP_W - 3, gx)),
    y: Math.max(2, Math.min(MAP_H - 3, gy)),
  };
}

type LonLatPoint = [number, number];

interface LandPolygon {
  landmass: LandmassTag;
  points: LonLatPoint[];
}

// Simplified recognizable world coastline polygons in [lon, lat]
const LAND_POLYGONS: LandPolygon[] = [
  // North & Central America
  {
    landmass: 'americas',
    points: [
      [-166, 65], [-162, 70], [-145, 70], [-130, 70], [-115, 71], [-95, 72],
      [-82, 69], [-76, 62], [-64, 60], [-56, 52], [-60, 46], [-67, 45],
      [-71, 41], [-75, 35], [-81, 30], [-81, 25], [-83, 29], [-89, 30],
      [-97, 26], [-96, 19], [-90, 21], [-87, 21], [-88, 16], [-84, 15],
      [-83, 11], [-78, 8], [-81, 7], [-85, 9], [-90, 13], [-95, 16],
      [-105, 20], [-110, 24], [-115, 31], [-121, 35], [-124, 41], [-124, 48],
      [-130, 54], [-138, 59], [-150, 60], [-160, 56], [-165, 61],
    ],
  },
  // Greenland
  {
    landmass: 'greenland',
    points: [
      [-55, 77], [-25, 81], [-18, 76], [-24, 70], [-38, 65], [-44, 60],
      [-51, 64], [-55, 71],
    ],
  },
  // Cuba
  {
    landmass: 'cuba',
    points: [
      [-85, 22], [-79, 23], [-74, 20], [-77, 19.8], [-82, 21],
    ],
  },
  // Hispaniola
  {
    landmass: 'hispaniola',
    points: [
      [-74.5, 19.5], [-70, 19.8], [-68.3, 18.5], [-71.5, 18], [-74.3, 18.3],
    ],
  },
  // South America
  {
    landmass: 'americas',
    points: [
      [-78, 9], [-72, 12], [-62, 10], [-52, 4], [-48, 0], [-35, -6],
      [-38, -14], [-41, -22], [-48, -26], [-53, -33], [-58, -38], [-65, -43],
      [-68, -52], [-70, -55], [-75, -52], [-74, -43], [-71, -33], [-70, -20],
      [-76, -14], [-81, -5], [-79, 2],
    ],
  },
  // Great Britain
  {
    landmass: 'britain',
    points: [
      [-5.5, 58.5], [-2, 58.5], [-1, 55], [1.7, 52.5], [1, 50.8], [-5.2, 50.2],
      [-4.5, 52], [-3, 54], [-5.5, 56],
    ],
  },
  // Ireland
  {
    landmass: 'ireland',
    points: [
      [-9.8, 54.4], [-6.2, 54.8], [-6.0, 52.2], [-9.8, 51.7], [-10.2, 53.5],
    ],
  },
  // Iceland
  {
    landmass: 'iceland',
    points: [
      [-24, 65.5], [-15, 66.2], [-14, 64.2], [-22, 63.8],
    ],
  },
  // Continental Europe & Asia (Eurasia)
  {
    landmass: 'eurasia',
    points: [
      [-9.5, 37], [-9.2, 43], [-2, 43.5], [-4.5, 48], [2, 51], [6, 53.5],
      [8.5, 57], [10.5, 57.5], [5.5, 60], [6, 63], [14, 68], [25, 71],
      [33, 69], [42, 67], [55, 69], [70, 72], [95, 75], [115, 73],
      [140, 72], [175, 68], [185, 65], [170, 60], [162, 55], [156, 51],
      [142, 54], [136, 45], [129, 39], [129, 35], [126, 35], [126, 39],
      [121, 39], [122, 31], [119, 24], [110, 20], [108, 16], [109, 11],
      [104, 10], [100, 13], [104, 2], [102, 2], [98, 10], [96, 16],
      [90, 22], [85, 19], [80, 12], [77.5, 8], [72, 19], [68, 24],
      [62, 25], [56, 26], [51, 26], [56, 24], [59, 22], [54, 17],
      [44, 12.6], [42, 16], [38, 22], [35, 29], [34, 31], [36, 36],
      [30, 36], [26, 39], [23, 37], [20, 39], [18, 41], [15, 38],
      [12, 41], [9, 44], [5, 43], [0, 38], [-5.5, 36],
    ],
  },
  // Africa
  {
    landmass: 'africa',
    points: [
      [-6, 35.8], [3, 36.8], [10, 37.2], [12, 33], [20, 32], [32, 31.2],
      [35, 26], [40, 18], [43.5, 12], [51, 11.8], [48, 5], [41, -2],
      [40, -10], [35, -19], [33, -26], [27, -33], [19, -34.8], [15, -26],
      [12, -16], [13, -7], [9.5, 1], [8.5, 4.5], [2, 6], [-8, 4.5],
      [-14, 9], [-17.5, 14.7], [-16, 21], [-12, 27], [-9, 32],
    ],
  },
  // Madagascar
  {
    landmass: 'madagascar',
    points: [
      [49.5, -12], [50.3, -16], [47.5, -24.5], [44.2, -25], [44, -18], [47, -14],
    ],
  },
  // Sri Lanka
  {
    landmass: 'srilanka',
    points: [
      [80.2, 9.7], [81.8, 7.6], [80.6, 5.9], [79.7, 7.5],
    ],
  },
  // Japan
  {
    landmass: 'japan',
    points: [
      [141, 45], [145, 43], [141, 40], [140, 36], [135, 34], [130, 31.5],
      [130, 34], [136, 37], [139, 41],
    ],
  },
  // Philippines
  {
    landmass: 'philippines',
    points: [
      [120.5, 18.2], [122.5, 16], [126, 8], [124, 5.8], [121.8, 7], [120, 14.5],
    ],
  },
  // Sumatra + Java (Indonesia West)
  {
    landmass: 'indonesia_w',
    points: [
      [95.5, 5.5], [101, 1], [106, -6], [114.5, -8.5], [114, -7], [105, -5.5],
      [99, 2],
    ],
  },
  // Borneo
  {
    landmass: 'borneo',
    points: [
      [115, 6.5], [118.5, 5], [117.5, -3], [111, -3], [109, 1.5], [113, 3.5],
    ],
  },
  // Sulawesi + Maluku (Indonesia East)
  {
    landmass: 'indonesia_e',
    points: [
      [119, 1.5], [125, 1.5], [123, -5], [119.5, -5.2],
    ],
  },
  // New Guinea (split between Indonesia & PNG)
  {
    landmass: 'png',
    points: [
      [131, -1.5], [138, -2], [145, -4], [150, -9.8], [146, -9], [139, -8.2], [133, -4],
    ],
  },
  // Australia
  {
    landmass: 'australia',
    points: [
      [130, -12], [136, -12], [142, -11], [146, -17], [153.5, -26], [150, -37],
      [140, -38], [135, -34], [128, -32], [115, -34], [113.5, -24], [122, -17],
    ],
  },
  // New Zealand
  {
    landmass: 'nz',
    points: [
      [174, -35], [178, -38], [175, -41.5], [170, -45.5], [166.5, -46], [171, -41],
    ],
  },
];

function pointInPolygon(x: number, y: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export interface GeneratedWorld {
  width: number;
  height: number;
  ownerGrid: Int16Array; // -1 for ocean, 0..192 for nationId
  waterDist: Uint8Array; // 0 for land, 1..5 for coastal water distance
  capitalTiles: Int32Array; // length 193, grid index for each nation's capital
}

export function buildWorldMap(): GeneratedWorld {
  const ownerGrid = new Int16Array(TOTAL_TILES).fill(-1);
  const landmassGrid: (LandmassTag | null)[] = new Array(TOTAL_TILES).fill(null);

  // 1. Rasterize landmass polygons onto grid
  const projectedPolys = LAND_POLYGONS.map((lp) => ({
    landmass: lp.landmass,
    pts: lp.points.map(([lon, lat]) => lonLatToGrid(lon, lat)),
  }));

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const idx = y * MAP_W + x;
      for (let p = 0; p < projectedPolys.length; p++) {
        if (pointInPolygon(x + 0.35, y + 0.35, projectedPolys[p].pts)) {
          landmassGrid[idx] = projectedPolys[p].landmass;
          break;
        }
      }
    }
  }

  // Pre-project every nation's center coordinate
  const nationCoords = NATIONS_DATA.map((n) => ({
    def: n,
    ...lonLatToGrid(n.lon, n.lat),
  }));

  // Helper to check landmass compatibility for Voronoi fill
  const continentalAmericas = nationCoords.filter((n) => n.def.landmass === 'americas');
  const continentalEurasia = nationCoords.filter((n) => n.def.landmass === 'eurasia');
  const continentalAfrica = nationCoords.filter((n) => n.def.landmass === 'africa');
  const denmarkId = NATIONS_DATA.find((n) => n.code === 'DK')!.id;
  const ukId = NATIONS_DATA.find((n) => n.code === 'GB')!.id;
  const irelandId = NATIONS_DATA.find((n) => n.code === 'IE')!.id;
  const icelandId = NATIONS_DATA.find((n) => n.code === 'IS')!.id;
  const madagascarId = NATIONS_DATA.find((n) => n.code === 'MG')!.id;
  const japanId = NATIONS_DATA.find((n) => n.code === 'JP')!.id;
  const australiaId = NATIONS_DATA.find((n) => n.code === 'AU')!.id;
  const nzId = NATIONS_DATA.find((n) => n.code === 'NZ')!.id;
  const sriLankaId = NATIONS_DATA.find((n) => n.code === 'LK')!.id;
  const philippinesId = NATIONS_DATA.find((n) => n.code === 'PH')!.id;
  const indonesiaId = NATIONS_DATA.find((n) => n.code === 'ID')!.id;
  const malaysiaId = NATIONS_DATA.find((n) => n.code === 'MY')!.id;
  const pngId = NATIONS_DATA.find((n) => n.code === 'PG')!.id;
  const cubaId = NATIONS_DATA.find((n) => n.code === 'CU')!.id;
  const haitiId = NATIONS_DATA.find((n) => n.code === 'HT')!.id;
  const drId = NATIONS_DATA.find((n) => n.code === 'DO')!.id;

  const russiaId = NATIONS_DATA.find((n) => n.code === 'RU')!.id;
  const chinaId = NATIONS_DATA.find((n) => n.code === 'CN')!.id;
  const canadaId = NATIONS_DATA.find((n) => n.code === 'CA')!.id;
  const usaId = NATIONS_DATA.find((n) => n.code === 'US')!.id;

  // 2. Assign each landmass tile to its appropriate nation
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const idx = y * MAP_W + x;
      const lm = landmassGrid[idx];
      if (!lm) continue;

      switch (lm) {
        case 'greenland':
          ownerGrid[idx] = denmarkId;
          break;
        case 'britain':
          ownerGrid[idx] = ukId;
          break;
        case 'ireland':
          ownerGrid[idx] = irelandId;
          break;
        case 'iceland':
          ownerGrid[idx] = icelandId;
          break;
        case 'madagascar':
          ownerGrid[idx] = madagascarId;
          break;
        case 'japan':
          ownerGrid[idx] = japanId;
          break;
        case 'australia':
          ownerGrid[idx] = australiaId;
          break;
        case 'nz':
          ownerGrid[idx] = nzId;
          break;
        case 'srilanka':
          ownerGrid[idx] = sriLankaId;
          break;
        case 'philippines':
          ownerGrid[idx] = philippinesId;
          break;
        case 'indonesia_w':
        case 'indonesia_e':
          ownerGrid[idx] = indonesiaId;
          break;
        case 'borneo':
          ownerGrid[idx] = y < 65 ? malaysiaId : indonesiaId;
          break;
        case 'png':
          ownerGrid[idx] = x < 236 ? indonesiaId : pngId;
          break;
        case 'cuba':
          ownerGrid[idx] = cubaId;
          break;
        case 'hispaniola':
          ownerGrid[idx] = x < 76 ? haitiId : drId;
          break;
        case 'americas': {
          let bestId = continentalAmericas[0].def.id;
          let bestDist = Infinity;
          for (const c of continentalAmericas) {
            // Bias slightly so Canada covers northern latitudes and US covers middle belt cleanly
            let weight = 1;
            if (c.def.id === canadaId && y < 32) weight = 0.45;
            if (c.def.id === usaId && y >= 32 && y <= 46 && x < 85) weight = 0.55;
            const dx = x - c.x;
            const dy = y - c.y;
            const d = (dx * dx + dy * dy) * weight;
            if (d < bestDist) {
              bestDist = d;
              bestId = c.def.id;
            }
          }
          ownerGrid[idx] = bestId;
          break;
        }
        case 'africa': {
          let bestId = continentalAfrica[0].def.id;
          let bestDist = Infinity;
          for (const c of continentalAfrica) {
            const dx = x - c.x;
            const dy = y - c.y;
            const d = dx * dx + dy * dy;
            if (d < bestDist) {
              bestDist = d;
              bestId = c.def.id;
            }
          }
          ownerGrid[idx] = bestId;
          break;
        }
        case 'eurasia': {
          let bestId = continentalEurasia[0].def.id;
          let bestDist = Infinity;
          for (const c of continentalEurasia) {
            let weight = 1;
            // Russia stretches across northern Eurasia
            if (c.def.id === russiaId && y < 34 && x > 152) weight = 0.25;
            // China covers East Asia interior nicely
            if (c.def.id === chinaId && x > 195 && x < 228 && y > 35 && y < 56) weight = 0.45;
            const dx = x - c.x;
            const dy = y - c.y;
            const d = (dx * dx + dy * dy) * weight;
            if (d < bestDist) {
              bestDist = d;
              bestId = c.def.id;
            }
          }
          ownerGrid[idx] = bestId;
          break;
        }
        default:
          break;
      }
    }
  }

  // 3. Stamp island nations and microstates so every single one of the 193 nations has dedicated tiles.
  const tileCounts = new Int32Array(NATIONS_DATA.length);
  for (let i = 0; i < TOTAL_TILES; i++) {
    if (ownerGrid[i] >= 0) tileCounts[ownerGrid[i]]++;
  }

  // Track protected micro-tiles so two adjacent small countries don't overwrite each other
  const protectedTiles = new Uint8Array(TOTAL_TILES);

  const stampTargets = nationCoords.filter(
    (nc) => nc.def.islandStamp || tileCounts[nc.def.id] === 0
  );

  for (const nc of stampTargets) {
    const id = nc.def.id;
    const w = nc.def.islandStamp?.w ?? 1;
    const h = nc.def.islandStamp?.h ?? 1;

    // If this nation already has >= w*h tiles (e.g. Cuba/Haiti/DR/Sri Lanka), keep existing and mark protected
    if (tileCounts[id] >= Math.max(1, w * h)) continue;

    // Find nearest non-protected tile (prefer ocean for island landmass, or any non-protected tile for continental microstates)
    let anchorX = nc.x;
    let anchorY = nc.y;
    let found = false;

    for (let radius = 0; radius <= 8 && !found; radius++) {
      for (let dy = -radius; dy <= radius && !found; dy++) {
        for (let dx = -radius; dx <= radius && !found; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const tx = nc.x + dx;
          const ty = nc.y + dy;
          if (tx < 2 || tx >= MAP_W - 2 || ty < 2 || ty >= MAP_H - 2) continue;
          const tidx = ty * MAP_W + tx;
          if (protectedTiles[tidx]) continue;
          if (nc.def.landmass === 'island' && ownerGrid[tidx] !== -1) continue;
          anchorX = tx;
          anchorY = ty;
          found = true;
        }
      }
    }

    // Fallback if island couldn't find ocean right away: allow stealing an unprotected tile near center
    if (!found) {
      for (let radius = 0; radius <= 10 && !found; radius++) {
        for (let dy = -radius; dy <= radius && !found; dy++) {
          for (let dx = -radius; dx <= radius && !found; dx++) {
            const tx = nc.x + dx;
            const ty = nc.y + dy;
            if (tx < 2 || tx >= MAP_W - 2 || ty < 2 || ty >= MAP_H - 2) continue;
            const tidx = ty * MAP_W + tx;
            if (!protectedTiles[tidx]) {
              anchorX = tx;
              anchorY = ty;
              found = true;
            }
          }
        }
      }
    }

    let placed = 0;
    for (let sy = 0; sy < h; sy++) {
      for (let sx = 0; sx < w; sx++) {
        const tx = Math.max(1, Math.min(MAP_W - 2, anchorX + sx));
        const ty = Math.max(1, Math.min(MAP_H - 2, anchorY + sy));
        const tidx = ty * MAP_W + tx;
        if (!protectedTiles[tidx] || placed === 0) {
          const prev = ownerGrid[tidx];
          if (prev >= 0 && prev !== id) tileCounts[prev]--;
          ownerGrid[tidx] = id;
          protectedTiles[tidx] = 1;
          tileCounts[id]++;
          placed++;
        }
      }
    }
  }

  // Final guarantee: verify all 193 nations have >= 1 tile
  for (let id = 0; id < NATIONS_DATA.length; id++) {
    if (tileCounts[id] === 0) {
      const nc = nationCoords[id];
      for (let radius = 0; radius < 20; radius++) {
        let done = false;
        for (let dy = -radius; dy <= radius && !done; dy++) {
          for (let dx = -radius; dx <= radius && !done; dx++) {
            const tx = Math.max(1, Math.min(MAP_W - 2, nc.x + dx));
            const ty = Math.max(1, Math.min(MAP_H - 2, nc.y + dy));
            const tidx = ty * MAP_W + tx;
            if (!protectedTiles[tidx]) {
              const prev = ownerGrid[tidx];
              if (prev >= 0) tileCounts[prev]--;
              ownerGrid[tidx] = id;
              protectedTiles[tidx] = 1;
              tileCounts[id]++;
              done = true;
            }
          }
        }
        if (done) break;
      }
    }
  }

  // 4. Pick each nation's starting capital tile (owned tile closest to projected lat/lon)
  const capitalTiles = new Int32Array(NATIONS_DATA.length).fill(-1);
  const bestCapDist = new Float64Array(NATIONS_DATA.length).fill(Infinity);

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const idx = y * MAP_W + x;
      const id = ownerGrid[idx];
      if (id < 0) continue;
      const nc = nationCoords[id];
      const dx = x - nc.x;
      const dy = y - nc.y;
      const d = dx * dx + dy * dy;
      if (d < bestCapDist[id]) {
        bestCapDist[id] = d;
        capitalTiles[id] = idx;
      }
    }
  }

  // 5. Compute coastal water distance via BFS from all land tiles (up to distance 5)
  const waterDist = new Uint8Array(TOTAL_TILES).fill(255);
  const queue = new Int32Array(TOTAL_TILES);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < TOTAL_TILES; i++) {
    if (ownerGrid[i] >= 0) {
      waterDist[i] = 0;
      queue[tail++] = i;
    }
  }

  while (head < tail) {
    const curr = queue[head++];
    const d = waterDist[curr];
    if (d >= 5) continue;
    const cx = curr % MAP_W;
    const cy = (curr - cx) / MAP_W;
    const dirs = [
      cx > 0 ? curr - 1 : -1,
      cx < MAP_W - 1 ? curr + 1 : -1,
      cy > 0 ? curr - MAP_W : -1,
      cy < MAP_H - 1 ? curr + MAP_W : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const nb = dirs[k];
      if (nb >= 0 && waterDist[nb] > d + 1) {
        waterDist[nb] = d + 1;
        queue[tail++] = nb;
      }
    }
  }

  return {
    width: MAP_W,
    height: MAP_H,
    ownerGrid,
    waterDist,
    capitalTiles,
  };
}
