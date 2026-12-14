import { FlagEmblem, FlagSpec, NationDef } from './types';

// Exact 193 UN-recognized sovereign nations with approximate coordinates & simplified pixel-art flag specs.
// Regions: 54 Africa + 43 Europe + 35 Americas + 47 Asia + 14 Oceania = 193 total.

const H = (colors: string[], emblem?: FlagEmblem): FlagSpec => ({
  type: 'hstripes',
  colors,
  ...(emblem ? { emblem } : {}),
});

const V = (colors: string[], emblem?: FlagEmblem): FlagSpec => ({
  type: 'vstripes',
  colors,
  ...(emblem ? { emblem } : {}),
});

export const NATIONS_DATA: NationDef[] = [
  // ======================== AMERICAS (35) ========================
  // North & Central America (10)
  { id: 0, code: 'CA', name: 'Canada', lat: 56, lon: -106, region: 'na', landmass: 'americas', flag: V(['#d80621', '#ffffff', '#ffffff', '#d80621'], { kind: 'square', color: '#d80621', x: 0.5, y: 0.5, r: 0.16 }) },
  { id: 1, code: 'US', name: 'United States', lat: 39, lon: -98, region: 'na', landmass: 'americas', flag: { type: 'canton', stripeColors: ['#b22234', '#ffffff', '#b22234', '#ffffff', '#b22234', '#ffffff', '#b22234'], cantonColor: '#3c3b6e', emblem: { kind: 'star', color: '#ffffff', x: 0.22, y: 0.25, r: 0.1 } } },
  { id: 2, code: 'MX', name: 'Mexico', lat: 23, lon: -102, region: 'na', landmass: 'americas', flag: V(['#006847', '#ffffff', '#ce1126'], { kind: 'circle', color: '#8b5a2b', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 3, code: 'GT', name: 'Guatemala', lat: 15.5, lon: -90.3, region: 'na', landmass: 'americas', flag: V(['#4997d0', '#ffffff', '#4997d0'], { kind: 'circle', color: '#4caf50', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 4, code: 'BZ', name: 'Belize', lat: 17.2, lon: -88.7, region: 'na', landmass: 'americas', islandStamp: { w: 2, h: 2 }, flag: H(['#d90f19', '#171696', '#171696', '#d90f19'], { kind: 'circle', color: '#ffffff', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 5, code: 'HN', name: 'Honduras', lat: 14.8, lon: -86.5, region: 'na', landmass: 'americas', flag: H(['#00bce4', '#ffffff', '#00bce4'], { kind: 'star', color: '#00bce4', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 6, code: 'SV', name: 'El Salvador', lat: 13.7, lon: -88.9, region: 'na', landmass: 'americas', islandStamp: { w: 2, h: 2 }, flag: H(['#0047ab', '#ffffff', '#0047ab'], { kind: 'circle', color: '#d4af37', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 7, code: 'NI', name: 'Nicaragua', lat: 12.8, lon: -85.0, region: 'na', landmass: 'americas', flag: H(['#0067c6', '#ffffff', '#0067c6'], { kind: 'diamond', color: '#f7d117', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 8, code: 'CR', name: 'Costa Rica', lat: 9.9, lon: -84.1, region: 'na', landmass: 'americas', flag: H(['#002b7f', '#ffffff', '#ce1126', '#ce1126', '#ffffff', '#002b7f']) },
  { id: 9, code: 'PA', name: 'Panama', lat: 8.5, lon: -80.1, region: 'na', landmass: 'americas', flag: { type: 'quarter', colors: ['#ffffff', '#da121a', '#072357', '#ffffff'], emblem: { kind: 'star', color: '#072357', x: 0.25, y: 0.25, r: 0.1 } } },

  // Caribbean (13)
  { id: 10, code: 'CU', name: 'Cuba', lat: 22.0, lon: -79.5, region: 'carib', landmass: 'cuba', islandStamp: { w: 6, h: 2 }, flag: { type: 'chevron', colors: ['#002a8f', '#ffffff', '#002a8f', '#ffffff', '#002a8f'], triangle: '#cf142b', emblem: { kind: 'star', color: '#ffffff', x: 0.2, y: 0.5, r: 0.12 } } },
  { id: 11, code: 'BS', name: 'Bahamas', lat: 24.5, lon: -76.5, region: 'carib', landmass: 'island', islandStamp: { w: 3, h: 2 }, flag: { type: 'chevron', colors: ['#00778b', '#ffc72c', '#00778b'], triangle: '#111111' } },
  { id: 12, code: 'JM', name: 'Jamaica', lat: 18.1, lon: -77.3, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 2 }, flag: { type: 'saltire', bg: '#009b3a', fg: '#fed100' } },
  { id: 13, code: 'HT', name: 'Haiti', lat: 19.0, lon: -72.8, region: 'carib', landmass: 'hispaniola', islandStamp: { w: 3, h: 2 }, flag: H(['#00209f', '#d21034'], { kind: 'square', color: '#ffffff', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 14, code: 'DO', name: 'Dominican Republic', lat: 19.0, lon: -70.0, region: 'carib', landmass: 'hispaniola', islandStamp: { w: 3, h: 2 }, flag: { type: 'cross', bg: '#002d62', fg: '#ffffff', fg2: '#ce1126' } },
  { id: 15, code: 'KN', name: 'Saint Kitts and Nevis', lat: 17.3, lon: -62.7, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'diag', colors: ['#009e49', '#000000', '#ce1126'] } },
  { id: 16, code: 'AG', name: 'Antigua and Barbuda', lat: 17.1, lon: -61.8, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#ce1126', '#0072c6', '#ffffff'], triangle: '#111111', emblem: { kind: 'circle', color: '#fcd116', x: 0.35, y: 0.5, r: 0.13 } } },
  { id: 17, code: 'DM', name: 'Dominica', lat: 15.4, lon: -61.3, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'cross', bg: '#006b3f', fg: '#fcd116', fg2: '#d41c30' } },
  { id: 18, code: 'LC', name: 'Saint Lucia', lat: 13.9, lon: -61.0, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#66ccff', '#66ccff'], { kind: 'diamond', color: '#fcd116', x: 0.5, y: 0.55, r: 0.25 }) },
  { id: 19, code: 'VC', name: 'Saint Vincent and the Grenadines', lat: 13.2, lon: -61.2, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: V(['#0072c6', '#fcd116', '#009e60'], { kind: 'diamond', color: '#009e60', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 20, code: 'BB', name: 'Barbados', lat: 13.1, lon: -59.5, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: V(['#00267f', '#ffc726', '#00267f'], { kind: 'square', color: '#000000', x: 0.5, y: 0.5, r: 0.11 }) },
  { id: 21, code: 'GD', name: 'Grenada', lat: 12.1, lon: -61.7, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'quarter', colors: ['#fcd116', '#007a5e', '#007a5e', '#fcd116'], emblem: { kind: 'circle', color: '#ce1126', x: 0.5, y: 0.5, r: 0.16 } } },
  { id: 22, code: 'TT', name: 'Trinidad and Tobago', lat: 10.6, lon: -61.3, region: 'carib', landmass: 'island', islandStamp: { w: 2, h: 2 }, flag: { type: 'diag', colors: ['#ce1126', '#111111', '#ce1126'] } },

  // South America (12)
  { id: 23, code: 'CO', name: 'Colombia', lat: 4.5, lon: -74.0, region: 'sa', landmass: 'americas', flag: H(['#fcd116', '#fcd116', '#003893', '#ce1126']) },
  { id: 24, code: 'VE', name: 'Venezuela', lat: 7.5, lon: -66.0, region: 'sa', landmass: 'americas', flag: H(['#ffcc00', '#00247d', '#cf142b'], { kind: 'star', color: '#ffffff', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 25, code: 'GY', name: 'Guyana', lat: 5.0, lon: -58.9, region: 'sa', landmass: 'americas', flag: { type: 'chevron', colors: ['#009e49', '#fcd116', '#009e49'], triangle: '#ce1126' } },
  { id: 26, code: 'SR', name: 'Suriname', lat: 4.0, lon: -56.0, region: 'sa', landmass: 'americas', flag: H(['#377e3f', '#ffffff', '#b40a2d', '#ffffff', '#377e3f'], { kind: 'star', color: '#ecc81d', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 27, code: 'EC', name: 'Ecuador', lat: -1.5, lon: -78.5, region: 'sa', landmass: 'americas', flag: H(['#ffd100', '#ffd100', '#0033a0', '#ef3340']) },
  { id: 28, code: 'PE', name: 'Peru', lat: -10.0, lon: -75.5, region: 'sa', landmass: 'americas', flag: V(['#d91023', '#ffffff', '#d91023']) },
  { id: 29, code: 'BR', name: 'Brazil', lat: -10.5, lon: -53.0, region: 'sa', landmass: 'americas', flag: { type: 'diamond', bg: '#009c3b', diamond: '#ffdf00', circle: '#002776' } },
  { id: 30, code: 'BO', name: 'Bolivia', lat: -16.5, lon: -64.5, region: 'sa', landmass: 'americas', flag: H(['#d52b1e', '#f9e300', '#007934']) },
  { id: 31, code: 'PY', name: 'Paraguay', lat: -23.3, lon: -58.0, region: 'sa', landmass: 'americas', flag: H(['#d52b1e', '#ffffff', '#0038a8']) },
  { id: 32, code: 'CL', name: 'Chile', lat: -33.5, lon: -70.7, region: 'sa', landmass: 'americas', flag: { type: 'canton', stripeColors: ['#ffffff', '#d52b1e'], cantonColor: '#0039a6', emblem: { kind: 'star', color: '#ffffff', x: 0.2, y: 0.25, r: 0.12 } } },
  { id: 33, code: 'AR', name: 'Argentina', lat: -35.0, lon: -64.5, region: 'sa', landmass: 'americas', flag: H(['#74acdf', '#ffffff', '#74acdf'], { kind: 'circle', color: '#f6b40e', x: 0.5, y: 0.5, r: 0.13 }) },
  { id: 34, code: 'UY', name: 'Uruguay', lat: -32.8, lon: -56.0, region: 'sa', landmass: 'americas', flag: { type: 'canton', stripeColors: ['#ffffff', '#0038a8', '#ffffff', '#0038a8', '#ffffff'], cantonColor: '#ffffff', emblem: { kind: 'circle', color: '#fcd116', x: 0.22, y: 0.25, r: 0.14 } } },

  // ======================== EUROPE (43) ========================
  { id: 35, code: 'IS', name: 'Iceland', lat: 64.9, lon: -19.0, region: 'eu', landmass: 'iceland', islandStamp: { w: 4, h: 3 }, flag: { type: 'nordic', bg: '#02529c', fg: '#ffffff', fg2: '#dc1e35' } },
  { id: 36, code: 'IE', name: 'Ireland', lat: 53.3, lon: -8.0, region: 'eu', landmass: 'ireland', islandStamp: { w: 3, h: 3 }, flag: V(['#169b62', '#ffffff', '#ff883e']) },
  { id: 37, code: 'GB', name: 'United Kingdom', lat: 54.0, lon: -2.0, region: 'eu', landmass: 'britain', flag: { type: 'cross', bg: '#012169', fg: '#ffffff', fg2: '#c8102e' } },
  { id: 38, code: 'PT', name: 'Portugal', lat: 39.6, lon: -8.2, region: 'eu', landmass: 'eurasia', flag: V(['#006600', '#ff0000', '#ff0000'], { kind: 'circle', color: '#ffcc00', x: 0.36, y: 0.5, r: 0.13 }) },
  { id: 39, code: 'ES', name: 'Spain', lat: 40.3, lon: -3.7, region: 'eu', landmass: 'eurasia', flag: H(['#aa151b', '#f1bf00', '#f1bf00', '#aa151b'], { kind: 'square', color: '#aa151b', x: 0.3, y: 0.5, r: 0.1 }) },
  { id: 40, code: 'AD', name: 'Andorra', lat: 42.5, lon: 1.5, region: 'eu', landmass: 'eurasia', islandStamp: { w: 1, h: 1 }, flag: V(['#10069f', '#fedd00', '#d50032']) },
  { id: 41, code: 'FR', name: 'France', lat: 46.8, lon: 2.3, region: 'eu', landmass: 'eurasia', flag: V(['#0055a4', '#ffffff', '#ef4135']) },
  { id: 42, code: 'MC', name: 'Monaco', lat: 43.7, lon: 7.4, region: 'eu', landmass: 'eurasia', islandStamp: { w: 1, h: 1 }, flag: H(['#ce1126', '#ffffff']) },
  { id: 43, code: 'BE', name: 'Belgium', lat: 50.8, lon: 4.5, region: 'eu', landmass: 'eurasia', flag: V(['#111111', '#fae042', '#ed2939']) },
  { id: 44, code: 'NL', name: 'Netherlands', lat: 52.3, lon: 5.3, region: 'eu', landmass: 'eurasia', flag: H(['#ae1c28', '#ffffff', '#21468b']) },
  { id: 45, code: 'LU', name: 'Luxembourg', lat: 49.8, lon: 6.1, region: 'eu', landmass: 'eurasia', islandStamp: { w: 1, h: 1 }, flag: H(['#ed2939', '#ffffff', '#00a1de']) },
  { id: 46, code: 'DE', name: 'Germany', lat: 51.2, lon: 10.4, region: 'eu', landmass: 'eurasia', flag: H(['#111111', '#dd0000', '#ffce00']) },
  { id: 47, code: 'CH', name: 'Switzerland', lat: 46.8, lon: 8.2, region: 'eu', landmass: 'eurasia', flag: { type: 'cross', bg: '#d52b1e', fg: '#ffffff' } },
  { id: 48, code: 'LI', name: 'Liechtenstein', lat: 47.1, lon: 9.5, region: 'eu', landmass: 'eurasia', islandStamp: { w: 1, h: 1 }, flag: H(['#002b7f', '#ce1126'], { kind: 'circle', color: '#ffd83d', x: 0.25, y: 0.25, r: 0.1 }) },
  { id: 49, code: 'IT', name: 'Italy', lat: 42.8, lon: 12.6, region: 'eu', landmass: 'eurasia', flag: V(['#009246', '#ffffff', '#ce2b37']) },
  { id: 50, code: 'SM', name: 'San Marino', lat: 43.9, lon: 12.45, region: 'eu', landmass: 'eurasia', islandStamp: { w: 1, h: 1 }, flag: H(['#ffffff', '#5eb6e4']) },
  { id: 51, code: 'MT', name: 'Malta', lat: 35.9, lon: 14.4, region: 'eu', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: V(['#ffffff', '#cf142b']) },
  { id: 52, code: 'DK', name: 'Denmark', lat: 56.0, lon: 9.5, region: 'eu', landmass: 'eurasia', flag: { type: 'nordic', bg: '#c60c30', fg: '#ffffff' } },
  { id: 53, code: 'NO', name: 'Norway', lat: 62.5, lon: 10.0, region: 'eu', landmass: 'eurasia', flag: { type: 'nordic', bg: '#ba0c2f', fg: '#ffffff', fg2: '#00205b' } },
  { id: 54, code: 'SE', name: 'Sweden', lat: 62.0, lon: 16.0, region: 'eu', landmass: 'eurasia', flag: { type: 'nordic', bg: '#006aa7', fg: '#fecc00' } },
  { id: 55, code: 'FI', name: 'Finland', lat: 64.0, lon: 26.0, region: 'eu', landmass: 'eurasia', flag: { type: 'nordic', bg: '#ffffff', fg: '#003580' } },
  { id: 56, code: 'EE', name: 'Estonia', lat: 58.7, lon: 25.0, region: 'eu', landmass: 'eurasia', flag: H(['#0072ce', '#111111', '#ffffff']) },
  { id: 57, code: 'LV', name: 'Latvia', lat: 56.9, lon: 24.6, region: 'eu', landmass: 'eurasia', flag: H(['#9e3039', '#9e3039', '#ffffff', '#9e3039', '#9e3039']) },
  { id: 58, code: 'LT', name: 'Lithuania', lat: 55.2, lon: 23.9, region: 'eu', landmass: 'eurasia', flag: H(['#fdb913', '#006a44', '#c1272d']) },
  { id: 59, code: 'PL', name: 'Poland', lat: 52.0, lon: 19.4, region: 'eu', landmass: 'eurasia', flag: H(['#ffffff', '#dc143c']) },
  { id: 60, code: 'CZ', name: 'Czechia', lat: 49.8, lon: 15.5, region: 'eu', landmass: 'eurasia', flag: { type: 'chevron', colors: ['#ffffff', '#d7141a'], triangle: '#11457e' } },
  { id: 61, code: 'SK', name: 'Slovakia', lat: 48.7, lon: 19.7, region: 'eu', landmass: 'eurasia', flag: H(['#ffffff', '#0b4ea2', '#ee1c25'], { kind: 'square', color: '#ee1c25', x: 0.3, y: 0.5, r: 0.12 }) },
  { id: 62, code: 'AT', name: 'Austria', lat: 47.5, lon: 14.5, region: 'eu', landmass: 'eurasia', flag: H(['#ed2939', '#ffffff', '#ed2939']) },
  { id: 63, code: 'HU', name: 'Hungary', lat: 47.2, lon: 19.5, region: 'eu', landmass: 'eurasia', flag: H(['#cd2a3e', '#ffffff', '#436f4d']) },
  { id: 64, code: 'SI', name: 'Slovenia', lat: 46.1, lon: 14.8, region: 'eu', landmass: 'eurasia', flag: H(['#ffffff', '#005da4', '#ed1c24']) },
  { id: 65, code: 'HR', name: 'Croatia', lat: 45.2, lon: 16.0, region: 'eu', landmass: 'eurasia', flag: H(['#ff0000', '#ffffff', '#171796'], { kind: 'square', color: '#ff0000', x: 0.5, y: 0.45, r: 0.12 }) },
  { id: 66, code: 'BA', name: 'Bosnia and Herzegovina', lat: 44.0, lon: 17.8, region: 'eu', landmass: 'eurasia', flag: { type: 'diag', colors: ['#002395', '#fecb00', '#002395'] } },
  { id: 67, code: 'RS', name: 'Serbia', lat: 44.0, lon: 20.9, region: 'eu', landmass: 'eurasia', flag: H(['#c6363c', '#0c4076', '#ffffff']) },
  { id: 68, code: 'ME', name: 'Montenegro', lat: 42.7, lon: 19.3, region: 'eu', landmass: 'eurasia', flag: H(['#c40308', '#c40308'], { kind: 'square', color: '#d4af37', x: 0.5, y: 0.5, r: 0.16 }) },
  { id: 69, code: 'AL', name: 'Albania', lat: 41.1, lon: 20.1, region: 'eu', landmass: 'eurasia', flag: H(['#e41e20', '#e41e20'], { kind: 'diamond', color: '#111111', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 70, code: 'MK', name: 'North Macedonia', lat: 41.6, lon: 21.7, region: 'eu', landmass: 'eurasia', flag: { type: 'saltire', bg: '#d20000', fg: '#ffe600' } },
  { id: 71, code: 'GR', name: 'Greece', lat: 39.0, lon: 22.0, region: 'eu', landmass: 'eurasia', flag: { type: 'canton', stripeColors: ['#0d5eaf', '#ffffff', '#0d5eaf', '#ffffff', '#0d5eaf'], cantonColor: '#0d5eaf', emblem: { kind: 'square', color: '#ffffff', x: 0.2, y: 0.25, r: 0.12 } } },
  { id: 72, code: 'BG', name: 'Bulgaria', lat: 42.7, lon: 25.5, region: 'eu', landmass: 'eurasia', flag: H(['#ffffff', '#00966e', '#d62612']) },
  { id: 73, code: 'RO', name: 'Romania', lat: 45.9, lon: 24.9, region: 'eu', landmass: 'eurasia', flag: V(['#002b7f', '#fcd116', '#ce1126']) },
  { id: 74, code: 'MD', name: 'Moldova', lat: 47.0, lon: 28.6, region: 'eu', landmass: 'eurasia', flag: V(['#0046ae', '#ffd200', '#cc092f'], { kind: 'square', color: '#7a4b26', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 75, code: 'UA', name: 'Ukraine', lat: 49.0, lon: 31.5, region: 'eu', landmass: 'eurasia', flag: H(['#0057b7', '#ffd700']) },
  { id: 76, code: 'BY', name: 'Belarus', lat: 53.7, lon: 28.0, region: 'eu', landmass: 'eurasia', flag: H(['#d22730', '#d22730', '#009739']) },
  { id: 77, code: 'RU', name: 'Russia', lat: 60.0, lon: 90.0, region: 'eu', landmass: 'eurasia', flag: H(['#ffffff', '#0039a6', '#d52b1e']) },

  // ======================== AFRICA (54) ========================
  { id: 78, code: 'MA', name: 'Morocco', lat: 32.0, lon: -6.0, region: 'af', landmass: 'africa', flag: H(['#c1272d', '#c1272d'], { kind: 'star', color: '#006233', x: 0.5, y: 0.5, r: 0.16 }) },
  { id: 79, code: 'DZ', name: 'Algeria', lat: 28.0, lon: 2.5, region: 'af', landmass: 'africa', flag: V(['#006233', '#ffffff'], { kind: 'crescent', color: '#d21034', x: 0.5, y: 0.5, r: 0.16 }) },
  { id: 80, code: 'TN', name: 'Tunisia', lat: 34.0, lon: 9.5, region: 'af', landmass: 'africa', flag: { type: 'circle', bg: '#e70013', circle: '#ffffff' } },
  { id: 81, code: 'LY', name: 'Libya', lat: 27.0, lon: 17.5, region: 'af', landmass: 'africa', flag: H(['#e70013', '#111111', '#111111', '#239e46'], { kind: 'crescent', color: '#ffffff', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 82, code: 'EG', name: 'Egypt', lat: 26.8, lon: 30.8, region: 'af', landmass: 'africa', flag: H(['#ce1126', '#ffffff', '#111111'], { kind: 'square', color: '#c09300', x: 0.5, y: 0.5, r: 0.1 }) },
  { id: 83, code: 'MR', name: 'Mauritania', lat: 20.5, lon: -10.5, region: 'af', landmass: 'africa', flag: H(['#d01c1f', '#00a95c', '#00a95c', '#d01c1f'], { kind: 'crescent', color: '#ffd700', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 84, code: 'CV', name: 'Cabo Verde', lat: 16.0, lon: -24.0, region: 'af', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#003893', '#ffffff', '#cf2027', '#ffffff', '#003893'], { kind: 'circle', color: '#f7d116', x: 0.4, y: 0.6, r: 0.1 }) },
  { id: 85, code: 'SN', name: 'Senegal', lat: 14.5, lon: -14.5, region: 'af', landmass: 'africa', flag: V(['#00853f', '#fdef42', '#e31b23'], { kind: 'star', color: '#00853f', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 86, code: 'GM', name: 'Gambia', lat: 13.4, lon: -15.6, region: 'af', landmass: 'africa', islandStamp: { w: 2, h: 1 }, flag: H(['#ce1126', '#ffffff', '#0c1c8c', '#ffffff', '#3a7728']) },
  { id: 87, code: 'GW', name: 'Guinea-Bissau', lat: 12.0, lon: -15.0, region: 'af', landmass: 'africa', flag: { type: 'canton', stripeColors: ['#fcd116', '#009e49'], cantonColor: '#ce1126', emblem: { kind: 'star', color: '#111111', x: 0.22, y: 0.5, r: 0.12 } } },
  { id: 88, code: 'GN', name: 'Guinea', lat: 10.5, lon: -11.0, region: 'af', landmass: 'africa', flag: V(['#ce1126', '#fcd116', '#009460']) },
  { id: 89, code: 'SL', name: 'Sierra Leone', lat: 8.5, lon: -11.8, region: 'af', landmass: 'africa', flag: H(['#1eb53a', '#ffffff', '#0072c6']) },
  { id: 90, code: 'LR', name: 'Liberia', lat: 6.4, lon: -9.4, region: 'af', landmass: 'africa', flag: { type: 'canton', stripeColors: ['#bf0a30', '#ffffff', '#bf0a30', '#ffffff', '#bf0a30'], cantonColor: '#002868', emblem: { kind: 'star', color: '#ffffff', x: 0.2, y: 0.25, r: 0.11 } } },
  { id: 91, code: 'CI', name: "Côte d'Ivoire", lat: 7.5, lon: -5.5, region: 'af', landmass: 'africa', flag: V(['#f77f00', '#ffffff', '#009e60']) },
  { id: 92, code: 'ML', name: 'Mali', lat: 17.5, lon: -4.0, region: 'af', landmass: 'africa', flag: V(['#14b53a', '#fcd116', '#ce1126']) },
  { id: 93, code: 'BF', name: 'Burkina Faso', lat: 12.2, lon: -1.5, region: 'af', landmass: 'africa', flag: H(['#ef2b2d', '#009e49'], { kind: 'star', color: '#fcd116', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 94, code: 'GH', name: 'Ghana', lat: 7.9, lon: -1.0, region: 'af', landmass: 'africa', flag: H(['#cf0921', '#fcd20f', '#006b3d'], { kind: 'star', color: '#111111', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 95, code: 'TG', name: 'Togo', lat: 8.6, lon: 1.0, region: 'af', landmass: 'africa', flag: { type: 'canton', stripeColors: ['#006a4e', '#ffce00', '#006a4e', '#ffce00', '#006a4e'], cantonColor: '#d21034', emblem: { kind: 'star', color: '#ffffff', x: 0.22, y: 0.3, r: 0.11 } } },
  { id: 96, code: 'BJ', name: 'Benin', lat: 9.3, lon: 2.3, region: 'af', landmass: 'africa', flag: { type: 'canton', stripeColors: ['#fcd116', '#e8112d'], cantonColor: '#008751' } },
  { id: 97, code: 'NE', name: 'Niger', lat: 17.5, lon: 8.0, region: 'af', landmass: 'africa', flag: H(['#e05206', '#ffffff', '#0db02b'], { kind: 'circle', color: '#e05206', x: 0.5, y: 0.5, r: 0.13 }) },
  { id: 98, code: 'NG', name: 'Nigeria', lat: 9.0, lon: 8.7, region: 'af', landmass: 'africa', flag: V(['#008751', '#ffffff', '#008751']) },
  { id: 99, code: 'TD', name: 'Chad', lat: 15.5, lon: 18.7, region: 'af', landmass: 'africa', flag: V(['#002664', '#fecb00', '#c60c30']) },
  { id: 100, code: 'CM', name: 'Cameroon', lat: 6.0, lon: 12.5, region: 'af', landmass: 'africa', flag: V(['#007a5e', '#ce1126', '#fcd116'], { kind: 'star', color: '#fcd116', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 101, code: 'CF', name: 'Central African Republic', lat: 6.6, lon: 20.9, region: 'af', landmass: 'africa', flag: H(['#003082', '#ffffff', '#289728', '#ffce00'], { kind: 'square', color: '#d21034', x: 0.5, y: 0.5, r: 0.15 }) },
  { id: 102, code: 'GQ', name: 'Equatorial Guinea', lat: 1.6, lon: 10.3, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#3e9a00', '#ffffff', '#e32118'], triangle: '#0073ce' } },
  { id: 103, code: 'ST', name: 'Sao Tome and Principe', lat: 0.3, lon: 6.7, region: 'af', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#12ad2b', '#ffce00', '#12ad2b'], triangle: '#d21034', emblem: { kind: 'star', color: '#111111', x: 0.55, y: 0.5, r: 0.1 } } },
  { id: 104, code: 'GA', name: 'Gabon', lat: -0.8, lon: 11.6, region: 'af', landmass: 'africa', flag: H(['#009e60', '#fcd116', '#3a75c4']) },
  { id: 105, code: 'CG', name: 'Congo', lat: -1.5, lon: 15.2, region: 'af', landmass: 'africa', flag: { type: 'diag', colors: ['#009543', '#fbde4a', '#dc241f'] } },
  { id: 106, code: 'CD', name: 'DR Congo', lat: -3.0, lon: 23.5, region: 'af', landmass: 'africa', flag: { type: 'diag', colors: ['#007fff', '#f7d618', '#ce1021'] } },
  { id: 107, code: 'SD', name: 'Sudan', lat: 16.0, lon: 30.0, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#d21034', '#ffffff', '#111111'], triangle: '#007229' } },
  { id: 108, code: 'SS', name: 'South Sudan', lat: 7.5, lon: 30.0, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#111111', '#da121a', '#078930'], triangle: '#0f47af', emblem: { kind: 'star', color: '#fcdd09', x: 0.2, y: 0.5, r: 0.1 } } },
  { id: 109, code: 'ER', name: 'Eritrea', lat: 15.2, lon: 39.0, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#12ad2b', '#4189dd'], triangle: '#ea0437' } },
  { id: 110, code: 'DJ', name: 'Djibouti', lat: 11.6, lon: 42.6, region: 'af', landmass: 'africa', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#6ab2e7', '#12ad2b'], triangle: '#ffffff', emblem: { kind: 'star', color: '#d7141a', x: 0.2, y: 0.5, r: 0.1 } } },
  { id: 111, code: 'ET', name: 'Ethiopia', lat: 9.0, lon: 39.5, region: 'af', landmass: 'africa', flag: H(['#078930', '#fcdd09', '#da121a'], { kind: 'circle', color: '#0f47af', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 112, code: 'SO', name: 'Somalia', lat: 5.5, lon: 46.0, region: 'af', landmass: 'africa', flag: H(['#4189dd', '#4189dd'], { kind: 'star', color: '#ffffff', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 113, code: 'KE', name: 'Kenya', lat: 0.5, lon: 37.8, region: 'af', landmass: 'africa', flag: H(['#111111', '#bb0000', '#006600'], { kind: 'diamond', color: '#ffffff', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 114, code: 'UG', name: 'Uganda', lat: 1.4, lon: 32.3, region: 'af', landmass: 'africa', flag: H(['#111111', '#fcdc04', '#d90000', '#111111', '#fcdc04', '#d90000'], { kind: 'circle', color: '#ffffff', x: 0.5, y: 0.5, r: 0.13 }) },
  { id: 115, code: 'RW', name: 'Rwanda', lat: -2.0, lon: 29.9, region: 'af', landmass: 'africa', flag: H(['#00a1de', '#00a1de', '#fad201', '#20603d']) },
  { id: 116, code: 'BI', name: 'Burundi', lat: -3.4, lon: 29.9, region: 'af', landmass: 'africa', flag: { type: 'saltire', bg: '#ce1126', fg: '#ffffff', fg2: '#1eb53a' } },
  { id: 117, code: 'TZ', name: 'Tanzania', lat: -6.3, lon: 34.8, region: 'af', landmass: 'africa', flag: { type: 'diag', colors: ['#1eb53a', '#111111', '#00a3dd'] } },
  { id: 118, code: 'AO', name: 'Angola', lat: -12.3, lon: 17.5, region: 'af', landmass: 'africa', flag: H(['#cc092f', '#111111'], { kind: 'circle', color: '#ffcb00', x: 0.5, y: 0.5, r: 0.13 }) },
  { id: 119, code: 'ZM', name: 'Zambia', lat: -13.5, lon: 27.8, region: 'af', landmass: 'africa', flag: H(['#198a00', '#198a00'], { kind: 'square', color: '#de2010', x: 0.78, y: 0.65, r: 0.22 }) },
  { id: 120, code: 'MW', name: 'Malawi', lat: -13.5, lon: 34.0, region: 'af', landmass: 'africa', flag: H(['#111111', '#ce1126', '#339e35'], { kind: 'circle', color: '#ce1126', x: 0.5, y: 0.35, r: 0.12 }) },
  { id: 121, code: 'MZ', name: 'Mozambique', lat: -18.5, lon: 35.0, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#007168', '#111111', '#fce100'], triangle: '#d21034', emblem: { kind: 'star', color: '#fce100', x: 0.2, y: 0.5, r: 0.1 } } },
  { id: 122, code: 'ZW', name: 'Zimbabwe', lat: -19.0, lon: 29.8, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#319208', '#ffd200', '#de2010', '#111111', '#319208'], triangle: '#ffffff', emblem: { kind: 'star', color: '#de2010', x: 0.2, y: 0.5, r: 0.1 } } },
  { id: 123, code: 'NA', name: 'Namibia', lat: -22.5, lon: 17.1, region: 'af', landmass: 'africa', flag: { type: 'diag', colors: ['#003580', '#d21034', '#009543'] } },
  { id: 124, code: 'BW', name: 'Botswana', lat: -22.3, lon: 24.7, region: 'af', landmass: 'africa', flag: H(['#6da9d2', '#6da9d2', '#ffffff', '#111111', '#ffffff', '#6da9d2', '#6da9d2']) },
  { id: 125, code: 'ZA', name: 'South Africa', lat: -29.0, lon: 24.5, region: 'af', landmass: 'africa', flag: { type: 'chevron', colors: ['#e03c31', '#007749', '#001489'], triangle: '#111111' } },
  { id: 126, code: 'LS', name: 'Lesotho', lat: -29.6, lon: 28.2, region: 'af', landmass: 'africa', islandStamp: { w: 2, h: 1 }, flag: H(['#00209f', '#ffffff', '#009543'], { kind: 'square', color: '#111111', x: 0.5, y: 0.5, r: 0.11 }) },
  { id: 127, code: 'SZ', name: 'Eswatini', lat: -26.5, lon: 31.5, region: 'af', landmass: 'africa', islandStamp: { w: 2, h: 1 }, flag: H(['#3e5eb9', '#ffd900', '#b10c0c', '#ffd900', '#3e5eb9'], { kind: 'diamond', color: '#ffffff', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 128, code: 'MG', name: 'Madagascar', lat: -19.0, lon: 46.7, region: 'af', landmass: 'madagascar', flag: { type: 'canton', stripeColors: ['#fc3d32', '#007e3a'], cantonColor: '#ffffff' } },
  { id: 129, code: 'KM', name: 'Comoros', lat: -11.7, lon: 43.3, region: 'af', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#ffd100', '#ffffff', '#ce1126', '#3a75c4'], triangle: '#3d8e33' } },
  { id: 130, code: 'SC', name: 'Seychelles', lat: -4.6, lon: 55.5, region: 'af', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'diag', colors: ['#003f87', '#fcd856', '#d62828', '#ffffff', '#007a3d'] } },
  { id: 131, code: 'MU', name: 'Mauritius', lat: -20.2, lon: 57.5, region: 'af', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#ea2839', '#1a206d', '#ffd500', '#00a551']) },

  // ======================== ASIA (47) ========================
  // Middle East & Caucasus (18)
  { id: 132, code: 'TR', name: 'Turkey', lat: 39.0, lon: 35.2, region: 'me', landmass: 'eurasia', flag: H(['#e30a17', '#e30a17'], { kind: 'crescent', color: '#ffffff', x: 0.42, y: 0.5, r: 0.16 }) },
  { id: 133, code: 'CY', name: 'Cyprus', lat: 35.1, lon: 33.4, region: 'me', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#ffffff', '#ffffff'], { kind: 'diamond', color: '#d57800', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 134, code: 'GE', name: 'Georgia', lat: 42.1, lon: 43.5, region: 'me', landmass: 'eurasia', flag: { type: 'cross', bg: '#ffffff', fg: '#ff0000' } },
  { id: 135, code: 'AM', name: 'Armenia', lat: 40.2, lon: 44.8, region: 'me', landmass: 'eurasia', flag: H(['#d90012', '#0033a0', '#f2a800']) },
  { id: 136, code: 'AZ', name: 'Azerbaijan', lat: 40.3, lon: 47.6, region: 'me', landmass: 'eurasia', flag: H(['#00b5e2', '#ef3340', '#509e2f'], { kind: 'crescent', color: '#ffffff', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 137, code: 'SY', name: 'Syria', lat: 35.0, lon: 38.5, region: 'me', landmass: 'eurasia', flag: H(['#ce1126', '#ffffff', '#111111'], { kind: 'star', color: '#007a3d', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 138, code: 'LB', name: 'Lebanon', lat: 33.9, lon: 35.8, region: 'me', landmass: 'eurasia', islandStamp: { w: 2, h: 1 }, flag: H(['#ee161f', '#ffffff', '#ee161f'], { kind: 'diamond', color: '#00a651', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 139, code: 'IL', name: 'Israel', lat: 31.5, lon: 34.9, region: 'me', landmass: 'eurasia', flag: H(['#0038b8', '#ffffff', '#ffffff', '#0038b8'], { kind: 'star', color: '#0038b8', x: 0.5, y: 0.5, r: 0.15 }) },
  { id: 140, code: 'JO', name: 'Jordan', lat: 31.2, lon: 36.6, region: 'me', landmass: 'eurasia', flag: { type: 'chevron', colors: ['#111111', '#ffffff', '#007a3d'], triangle: '#ce1126', emblem: { kind: 'star', color: '#ffffff', x: 0.2, y: 0.5, r: 0.1 } } },
  { id: 141, code: 'IQ', name: 'Iraq', lat: 33.2, lon: 43.7, region: 'me', landmass: 'eurasia', flag: H(['#ce1126', '#ffffff', '#111111'], { kind: 'square', color: '#007a3d', x: 0.5, y: 0.5, r: 0.12 }) },
  { id: 142, code: 'KW', name: 'Kuwait', lat: 29.3, lon: 47.6, region: 'me', landmass: 'eurasia', flag: { type: 'chevron', colors: ['#007a3d', '#ffffff', '#ce1126'], triangle: '#111111' } },
  { id: 143, code: 'SA', name: 'Saudi Arabia', lat: 24.0, lon: 45.0, region: 'me', landmass: 'eurasia', flag: H(['#006c35', '#006c35'], { kind: 'square', color: '#ffffff', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 144, code: 'BH', name: 'Bahrain', lat: 26.1, lon: 50.5, region: 'me', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#ce1126', '#ce1126'], triangle: '#ffffff' } },
  { id: 145, code: 'QA', name: 'Qatar', lat: 25.3, lon: 51.2, region: 'me', landmass: 'eurasia', islandStamp: { w: 2, h: 1 }, flag: V(['#ffffff', '#8d1b3d', '#8d1b3d']) },
  { id: 146, code: 'AE', name: 'United Arab Emirates', lat: 24.2, lon: 54.4, region: 'me', landmass: 'eurasia', flag: { type: 'canton', stripeColors: ['#00732f', '#ffffff', '#111111'], cantonColor: '#ff0000' } },
  { id: 147, code: 'OM', name: 'Oman', lat: 21.0, lon: 57.0, region: 'me', landmass: 'eurasia', flag: { type: 'canton', stripeColors: ['#ffffff', '#db161b', '#008000'], cantonColor: '#db161b' } },
  { id: 148, code: 'YE', name: 'Yemen', lat: 15.5, lon: 48.0, region: 'me', landmass: 'eurasia', flag: H(['#ce1126', '#ffffff', '#111111']) },
  { id: 149, code: 'IR', name: 'Iran', lat: 32.5, lon: 53.7, region: 'me', landmass: 'eurasia', flag: H(['#239f40', '#ffffff', '#da0000'], { kind: 'circle', color: '#da0000', x: 0.5, y: 0.5, r: 0.11 }) },

  // Central Asia (5)
  { id: 150, code: 'KZ', name: 'Kazakhstan', lat: 48.0, lon: 67.0, region: 'as', landmass: 'eurasia', flag: H(['#00afca', '#00afca'], { kind: 'circle', color: '#fec50c', x: 0.5, y: 0.5, r: 0.15 }) },
  { id: 151, code: 'UZ', name: 'Uzbekistan', lat: 41.3, lon: 64.5, region: 'as', landmass: 'eurasia', flag: H(['#0099b5', '#ffffff', '#1eb53a']) },
  { id: 152, code: 'TM', name: 'Turkmenistan', lat: 39.0, lon: 59.0, region: 'as', landmass: 'eurasia', flag: V(['#d22630', '#00843d', '#00843d', '#00843d']) },
  { id: 153, code: 'KG', name: 'Kyrgyzstan', lat: 41.2, lon: 74.7, region: 'as', landmass: 'eurasia', flag: { type: 'circle', bg: '#e8112d', circle: '#ffef00' } },
  { id: 154, code: 'TJ', name: 'Tajikistan', lat: 38.8, lon: 71.2, region: 'as', landmass: 'eurasia', flag: H(['#cc0000', '#ffffff', '#006600'], { kind: 'circle', color: '#f8c300', x: 0.5, y: 0.5, r: 0.1 }) },

  // South Asia (8)
  { id: 155, code: 'AF', name: 'Afghanistan', lat: 33.9, lon: 66.0, region: 'as', landmass: 'eurasia', flag: V(['#111111', '#bf0000', '#009900']) },
  { id: 156, code: 'PK', name: 'Pakistan', lat: 30.3, lon: 69.3, region: 'as', landmass: 'eurasia', flag: V(['#ffffff', '#01411c', '#01411c'], { kind: 'crescent', color: '#ffffff', x: 0.62, y: 0.5, r: 0.15 }) },
  { id: 157, code: 'IN', name: 'India', lat: 21.5, lon: 79.0, region: 'as', landmass: 'eurasia', flag: H(['#ff9933', '#ffffff', '#138808'], { kind: 'circle', color: '#000080', x: 0.5, y: 0.5, r: 0.13 }) },
  { id: 158, code: 'NP', name: 'Nepal', lat: 28.2, lon: 84.2, region: 'as', landmass: 'eurasia', flag: { type: 'chevron', colors: ['#003893', '#dc143c'], triangle: '#dc143c', emblem: { kind: 'star', color: '#ffffff', x: 0.3, y: 0.6, r: 0.12 } } },
  { id: 159, code: 'BT', name: 'Bhutan', lat: 27.5, lon: 90.4, region: 'as', landmass: 'eurasia', flag: { type: 'diag', colors: ['#ffd520', '#ffffff', '#ff4e12'] } },
  { id: 160, code: 'BD', name: 'Bangladesh', lat: 23.7, lon: 90.3, region: 'as', landmass: 'eurasia', flag: { type: 'circle', bg: '#006a4e', circle: '#f42a41', offsetX: -0.05 } },
  { id: 161, code: 'LK', name: 'Sri Lanka', lat: 7.8, lon: 80.7, region: 'as', landmass: 'srilanka', islandStamp: { w: 2, h: 2 }, flag: V(['#00534e', '#eb7400', '#8d153a', '#8d153a']) },
  { id: 162, code: 'MV', name: 'Maldives', lat: 3.2, lon: 73.2, region: 'as', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#d21034', '#007e3a', '#007e3a', '#d21034'], { kind: 'crescent', color: '#ffffff', x: 0.5, y: 0.5, r: 0.14 }) },

  // East Asia (5)
  { id: 163, code: 'MN', name: 'Mongolia', lat: 46.8, lon: 103.8, region: 'as', landmass: 'eurasia', flag: V(['#da2032', '#0066b3', '#da2032'], { kind: 'circle', color: '#ffd900', x: 0.18, y: 0.4, r: 0.1 }) },
  { id: 164, code: 'CN', name: 'China', lat: 35.8, lon: 104.2, region: 'as', landmass: 'eurasia', flag: H(['#de2910', '#de2910'], { kind: 'star', color: '#ffde00', x: 0.22, y: 0.28, r: 0.15 }) },
  { id: 165, code: 'KP', name: 'North Korea', lat: 40.0, lon: 127.0, region: 'as', landmass: 'eurasia', flag: H(['#024fa2', '#ffffff', '#ed1c27', '#ed1c27', '#ffffff', '#024fa2'], { kind: 'circle', color: '#ffffff', x: 0.35, y: 0.5, r: 0.14 }) },
  { id: 166, code: 'KR', name: 'South Korea', lat: 36.2, lon: 127.8, region: 'as', landmass: 'eurasia', flag: { type: 'circle', bg: '#ffffff', circle: '#cd2e3a' } },
  { id: 167, code: 'JP', name: 'Japan', lat: 36.5, lon: 138.2, region: 'as', landmass: 'japan', flag: { type: 'circle', bg: '#ffffff', circle: '#bc002d' } },

  // Southeast Asia (11)
  { id: 168, code: 'MM', name: 'Myanmar', lat: 21.9, lon: 96.0, region: 'as', landmass: 'eurasia', flag: H(['#fecb00', '#34b233', '#ea2839'], { kind: 'star', color: '#ffffff', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 169, code: 'TH', name: 'Thailand', lat: 15.5, lon: 101.0, region: 'as', landmass: 'eurasia', flag: H(['#a51931', '#f4f5f8', '#2d2a4a', '#2d2a4a', '#f4f5f8', '#a51931']) },
  { id: 170, code: 'LA', name: 'Laos', lat: 18.8, lon: 103.5, region: 'as', landmass: 'eurasia', flag: H(['#ce1126', '#002868', '#002868', '#ce1126'], { kind: 'circle', color: '#ffffff', x: 0.5, y: 0.5, r: 0.16 }) },
  { id: 171, code: 'VN', name: 'Vietnam', lat: 16.0, lon: 107.8, region: 'as', landmass: 'eurasia', flag: H(['#da251d', '#da251d'], { kind: 'star', color: '#ffff00', x: 0.5, y: 0.5, r: 0.18 }) },
  { id: 172, code: 'KH', name: 'Cambodia', lat: 12.6, lon: 104.9, region: 'as', landmass: 'eurasia', flag: H(['#032ea1', '#e00025', '#e00025', '#032ea1'], { kind: 'square', color: '#ffffff', x: 0.5, y: 0.5, r: 0.14 }) },
  { id: 173, code: 'MY', name: 'Malaysia', lat: 4.2, lon: 102.0, region: 'as', landmass: 'eurasia', flag: { type: 'canton', stripeColors: ['#cc0001', '#ffffff', '#cc0001', '#ffffff', '#cc0001'], cantonColor: '#010066', emblem: { kind: 'crescent', color: '#ffcc00', x: 0.22, y: 0.25, r: 0.12 } } },
  { id: 174, code: 'SG', name: 'Singapore', lat: 1.3, lon: 103.8, region: 'as', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#ef3340', '#ffffff'], { kind: 'crescent', color: '#ffffff', x: 0.25, y: 0.25, r: 0.12 }) },
  { id: 175, code: 'BN', name: 'Brunei', lat: 4.5, lon: 114.7, region: 'as', landmass: 'borneo', islandStamp: { w: 2, h: 1 }, flag: { type: 'diag', colors: ['#f7e017', '#ffffff', '#111111', '#f7e017'] } },
  { id: 176, code: 'ID', name: 'Indonesia', lat: -2.0, lon: 114.0, region: 'as', landmass: 'indonesia_w', flag: H(['#ff0000', '#ffffff']) },
  { id: 177, code: 'TL', name: 'Timor-Leste', lat: -8.8, lon: 125.7, region: 'as', landmass: 'indonesia_e', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#dc241f', '#dc241f'], triangle: '#111111', emblem: { kind: 'star', color: '#ffffff', x: 0.18, y: 0.5, r: 0.12 } } },
  { id: 178, code: 'PH', name: 'Philippines', lat: 12.8, lon: 122.0, region: 'as', landmass: 'philippines', flag: { type: 'chevron', colors: ['#0038a8', '#ce1126'], triangle: '#ffffff', emblem: { kind: 'circle', color: '#fcd116', x: 0.2, y: 0.5, r: 0.12 } } },

  // ======================== OCEANIA (14) ========================
  { id: 179, code: 'AU', name: 'Australia', lat: -25.0, lon: 134.0, region: 'oc', landmass: 'australia', flag: { type: 'canton', stripeColors: ['#00008b', '#00008b'], cantonColor: '#ff0000', emblem: { kind: 'star', color: '#ffffff', x: 0.65, y: 0.5, r: 0.14 } } },
  { id: 180, code: 'PG', name: 'Papua New Guinea', lat: -6.3, lon: 144.0, region: 'oc', landmass: 'png', flag: { type: 'diag', colors: ['#ce1126', '#111111'] } },
  { id: 181, code: 'NZ', name: 'New Zealand', lat: -41.5, lon: 172.5, region: 'oc', landmass: 'nz', flag: { type: 'canton', stripeColors: ['#00247d', '#00247d'], cantonColor: '#cc142b', emblem: { kind: 'star', color: '#cc142b', x: 0.7, y: 0.5, r: 0.13 } } },
  { id: 182, code: 'PW', name: 'Palau', lat: 7.5, lon: 134.6, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'circle', bg: '#0099ff', circle: '#ffde00', offsetX: -0.05 } },
  { id: 183, code: 'FM', name: 'Micronesia', lat: 6.9, lon: 158.2, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#75b2dd', '#75b2dd'], { kind: 'star', color: '#ffffff', x: 0.5, y: 0.5, r: 0.15 }) },
  { id: 184, code: 'MH', name: 'Marshall Islands', lat: 7.1, lon: 171.2, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'diag', colors: ['#003893', '#dd7500', '#ffffff', '#003893'] } },
  { id: 185, code: 'NR', name: 'Nauru', lat: -0.5, lon: 166.9, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#002b7f', '#002b7f', '#ffc61e', '#002b7f', '#002b7f'], { kind: 'star', color: '#ffffff', x: 0.3, y: 0.72, r: 0.12 }) },
  { id: 186, code: 'KI', name: 'Kiribati', lat: 1.4, lon: -173.0, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: H(['#ce1126', '#ce1126', '#ffffff', '#003f87'], { kind: 'circle', color: '#fcd116', x: 0.5, y: 0.45, r: 0.14 }) },
  { id: 187, code: 'SB', name: 'Solomon Islands', lat: -9.4, lon: 160.0, region: 'oc', landmass: 'island', islandStamp: { w: 3, h: 1 }, flag: { type: 'diag', colors: ['#0051ba', '#fcd116', '#215b33'] } },
  { id: 188, code: 'VU', name: 'Vanuatu', lat: -16.0, lon: 167.0, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'chevron', colors: ['#d21034', '#ffd100', '#009543'], triangle: '#111111' } },
  { id: 189, code: 'FJ', name: 'Fiji', lat: -17.8, lon: 178.0, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 2 }, flag: { type: 'canton', stripeColors: ['#68bfe5', '#68bfe5'], cantonColor: '#cf142b', emblem: { kind: 'square', color: '#ffffff', x: 0.72, y: 0.5, r: 0.12 } } },
  { id: 190, code: 'TV', name: 'Tuvalu', lat: -8.5, lon: 179.2, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'canton', stripeColors: ['#0099cc', '#0099cc'], cantonColor: '#cf142b', emblem: { kind: 'star', color: '#ffde00', x: 0.72, y: 0.5, r: 0.13 } } },
  { id: 191, code: 'WS', name: 'Samoa', lat: -13.8, lon: -172.1, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'canton', stripeColors: ['#ce1126', '#ce1126'], cantonColor: '#002b7f', emblem: { kind: 'star', color: '#ffffff', x: 0.25, y: 0.25, r: 0.1 } } },
  { id: 192, code: 'TO', name: 'Tonga', lat: -21.1, lon: -175.2, region: 'oc', landmass: 'island', islandStamp: { w: 2, h: 1 }, flag: { type: 'canton', stripeColors: ['#c10000', '#c10000'], cantonColor: '#ffffff', emblem: { kind: 'square', color: '#c10000', x: 0.22, y: 0.25, r: 0.1 } } },
];

export function sampleFlagColor(flag: FlagSpec, u: number, v: number): string {
  const x = Math.max(0, Math.min(0.9999, u));
  const y = Math.max(0, Math.min(0.9999, v));

  const checkEmblem = (emblem?: { kind: string; color: string; x?: number; y?: number; r?: number }): string | null => {
    if (!emblem) return null;
    const ex = emblem.x ?? 0.5;
    const ey = emblem.y ?? 0.5;
    const er = emblem.r ?? 0.14;
    const dx = x - ex;
    const dy = y - ey;
    const dist = Math.hypot(dx, dy);
    if (emblem.kind === 'circle' && dist <= er) return emblem.color;
    if (emblem.kind === 'square' && Math.abs(dx) <= er && Math.abs(dy) <= er) return emblem.color;
    if (emblem.kind === 'diamond' && Math.abs(dx) + Math.abs(dy) <= er * 1.35) return emblem.color;
    if (emblem.kind === 'star' && (Math.abs(dx) + Math.abs(dy) <= er * 1.2 || (Math.abs(dx) <= er * 0.45 && Math.abs(dy) <= er * 1.25) || (Math.abs(dy) <= er * 0.45 && Math.abs(dx) <= er * 1.25))) {
      return emblem.color;
    }
    if (emblem.kind === 'crescent') {
      if (dist <= er && Math.hypot(x - (ex + er * 0.35), dy) > er * 0.78) return emblem.color;
    }
    return null;
  };

  switch (flag.type) {
    case 'hstripes': {
      const emb = checkEmblem(flag.emblem);
      if (emb) return emb;
      const idx = Math.floor(y * flag.colors.length);
      return flag.colors[Math.min(idx, flag.colors.length - 1)];
    }
    case 'vstripes': {
      const emb = checkEmblem(flag.emblem);
      if (emb) return emb;
      const idx = Math.floor(x * flag.colors.length);
      return flag.colors[Math.min(idx, flag.colors.length - 1)];
    }
    case 'canton': {
      const emb = checkEmblem(flag.emblem);
      if (emb) return emb;
      if (x < 0.45 && y < 0.52) return flag.cantonColor;
      const idx = Math.floor(y * flag.stripeColors.length);
      return flag.stripeColors[Math.min(idx, flag.stripeColors.length - 1)];
    }
    case 'cross': {
      const cx = Math.abs(x - 0.5);
      const cy = Math.abs(y - 0.5);
      if (flag.fg2 && (cx < 0.08 || cy < 0.08)) return flag.fg2;
      if (cx < 0.14 || cy < 0.15) return flag.fg;
      return flag.bg;
    }
    case 'nordic': {
      const cx = Math.abs(x - 0.36);
      const cy = Math.abs(y - 0.5);
      if (flag.fg2 && (cx < 0.06 || cy < 0.07)) return flag.fg2;
      if (cx < 0.12 || cy < 0.14) return flag.fg;
      return flag.bg;
    }
    case 'saltire': {
      const d1 = Math.abs(x - y);
      const d2 = Math.abs(x + y - 1);
      if (flag.fg2 && (d1 < 0.06 || d2 < 0.06)) return flag.fg2;
      if (d1 < 0.13 || d2 < 0.13) return flag.fg;
      return flag.bg;
    }
    case 'diag': {
      const t = (x + (1 - y)) * 0.5;
      const idx = Math.floor(Math.max(0, Math.min(0.9999, t)) * flag.colors.length);
      return flag.colors[idx];
    }
    case 'chevron': {
      const emb = checkEmblem(flag.emblem);
      if (emb) return emb;
      if (x < 0.48 && Math.abs(y - 0.5) <= 0.5 - x * 1.04) {
        return flag.triangle;
      }
      const idx = Math.floor(y * flag.colors.length);
      return flag.colors[Math.min(idx, flag.colors.length - 1)];
    }
    case 'circle': {
      const cx = 0.5 + (flag.offsetX ?? 0);
      if (Math.hypot(x - cx, y - 0.5) <= 0.26) return flag.circle;
      return flag.bg;
    }
    case 'diamond': {
      if (flag.circle && Math.hypot(x - 0.5, y - 0.5) <= 0.16) return flag.circle;
      if (Math.abs(x - 0.5) + Math.abs(y - 0.5) <= 0.36) return flag.diamond;
      return flag.bg;
    }
    case 'quarter': {
      const emb = checkEmblem(flag.emblem);
      if (emb) return emb;
      const q = (y < 0.5 ? 0 : 2) + (x < 0.5 ? 0 : 1);
      return flag.colors[q];
    }
  }
}
