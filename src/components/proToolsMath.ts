export const E24_BASE = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

export function buildE24Table(minExp: number, maxExp: number): number[] {
  const out: number[] = [];
  for (let exp = minExp; exp <= maxExp; exp++) {
    const scale = Math.pow(10, exp);
    for (const base of E24_BASE) {
      out.push(Number((base * scale).toPrecision(3)));
    }
  }
  return out;
}

export function nearestE24Value(target: number, direction: 'nearest' | 'up' | 'down' = 'nearest'): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  const exp = Math.floor(Math.log10(target));
  const scaled = target / Math.pow(10, exp);
  if (direction === 'up') {
    const match = E24_BASE.find((v) => v >= scaled - 1e-9);
    return match !== undefined
      ? Number((match * Math.pow(10, exp)).toPrecision(3))
      : Number((1.0 * Math.pow(10, exp + 1)).toPrecision(3));
  }
  if (direction === 'down') {
    let prev = E24_BASE[0];
    for (const v of E24_BASE) {
      if (v <= scaled + 1e-9) prev = v;
    }
    return Number((prev * Math.pow(10, exp)).toPrecision(3));
  }
  let best = E24_BASE[0] * Math.pow(10, exp);
  let bestErr = Math.abs(best - target);
  for (const e of [exp - 1, exp, exp + 1]) {
    const mult = Math.pow(10, e);
    for (const base of E24_BASE) {
      const candidate = base * mult;
      const err = Math.abs(candidate - target);
      if (err < bestErr) {
        bestErr = err;
        best = candidate;
      }
    }
  }
  return Number(best.toPrecision(3));
}

export function formatOhms(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return '—';
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toFixed(3))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toFixed(3))} kΩ`;
  if (ohms >= 1) return `${Number(ohms.toFixed(2))} Ω`;
  return `${Number(ohms.toFixed(3))} Ω`;
}

export function formatFaradsFromUf(uf: number): string {
  if (!Number.isFinite(uf) || uf < 0) return '—';
  if (uf >= 1000) return `${Number((uf / 1000).toFixed(3))} mF`;
  if (uf >= 1) return `${Number(uf.toFixed(3))} µF`;
  if (uf >= 0.001) return `${Number((uf * 1000).toFixed(2))} nF`;
  return `${Number((uf * 1_000_000).toFixed(1))} pF`;
}

export function parseComponentList(raw: string, mode: 'resistor' | 'capacitor'): number[] {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const values: number[] = [];
  for (const tok of tokens) {
    const cleaned = tok.toLowerCase().replace(/ω|ohm|ohms|f$/g, '');
    const m = cleaned.match(/^(\d+(?:\.\d+)?)(m|k|r|u|µ|n|p|meg)?$/i);
    if (!m) continue;
    const num = Number.parseFloat(m[1]);
    if (!Number.isFinite(num) || num <= 0) continue;
    const suffix = (m[2] ?? '').toLowerCase();
    if (mode === 'resistor') {
      const mult = suffix === 'm' || suffix === 'meg' ? 1_000_000 : suffix === 'k' ? 1_000 : 1;
      values.push(num * mult);
    } else {
      // Base unit is µF
      const mult = suffix === 'm' ? 1000 : suffix === 'n' ? 0.001 : suffix === 'p' ? 0.000001 : 1;
      values.push(num * mult);
    }
  }
  return values;
}

export interface PairMatch {
  topology: 'Series' | 'Parallel';
  a: number;
  b: number;
  actual: number;
  errorPct: number;
}

export function findBestE24Pairs(target: number, mode: 'resistor' | 'capacitor'): PairMatch[] {
  if (!Number.isFinite(target) || target <= 0) return [];
  const exp = Math.floor(Math.log10(target));
  const table = buildE24Table(Math.max(mode === 'resistor' ? 0 : -6, exp - 1), Math.min(mode === 'resistor' ? 7 : 4, exp + 2));
  const matches: PairMatch[] = [];

  for (let i = 0; i < table.length; i++) {
    const a = table[i];
    for (let j = i; j < table.length; j++) {
      const b = table[j];
      const series = a + b;
      const sErr = Math.abs((series - target) / target) * 100;
      if (sErr <= 5) {
        matches.push({ topology: 'Series', a, b, actual: series, errorPct: sErr });
      }
      const parallel = (a * b) / (a + b);
      const pErr = Math.abs((parallel - target) / target) * 100;
      if (pErr <= 5) {
        matches.push({ topology: 'Parallel', a, b, actual: parallel, errorPct: pErr });
      }
    }
  }

  matches.sort((x, y) => x.errorPct - y.errorPct || (x.a === x.b ? -1 : 1));
  const deduped: PairMatch[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    const key = `${m.topology}-${m.a}-${m.b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(m);
    if (deduped.length >= 6) break;
  }
  return deduped;
}

export function parseHexBytes(raw: string): number[] {
  const cleaned = raw.replace(/0x/gi, ' ').replace(/[^0-9a-fA-F\s,:-]/g, ' ');
  const parts = cleaned
    .split(/[\s,:-]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const bytes: number[] = [];
  for (const p of parts) {
    if (p.length > 2 && p.length % 2 === 0) {
      for (let i = 0; i < p.length; i += 2) {
        bytes.push(Number.parseInt(p.slice(i, i + 2), 16));
      }
    } else {
      const val = Number.parseInt(p.slice(0, 2), 16);
      if (Number.isFinite(val)) bytes.push(val & 0xff);
    }
  }
  return bytes;
}

export function crc8Smbus(bytes: number[]): number {
  let crc = 0x00;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x80) !== 0 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    }
  }
  return crc;
}

export function crc8Maxim(bytes: number[]): number {
  let crc = 0x00;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x01) !== 0 ? (crc >> 1) ^ 0x8c : crc >> 1;
    }
  }
  return crc & 0xff;
}

export function crc16Modbus(bytes: number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x0001) !== 0 ? (crc >> 1) ^ 0xa001 : crc >> 1;
    }
  }
  return crc & 0xffff;
}

export function xorChecksum(bytes: number[]): number {
  return bytes.reduce((acc, b) => acc ^ (b & 0xff), 0) & 0xff;
}

export function sum8Checksum(bytes: number[]): number {
  return bytes.reduce((acc, b) => (acc + (b & 0xff)) & 0xff, 0);
}

export function findOpAmpRatioPair(targetRatio: number): { rf: number; rin: number; actualRatio: number; errorPct: number } {
  const table = buildE24Table(2, 5); // 100 Ω to 910 kΩ
  let best = { rf: 10000, rin: 10000, actualRatio: 1, errorPct: Math.abs(1 - targetRatio) * 100 };
  for (const rin of table) {
    for (const rf of table) {
      const ratio = rf / rin;
      const err = Math.abs((ratio - targetRatio) / targetRatio) * 100;
      if (err < best.errorPct || (Math.abs(err - best.errorPct) < 1e-6 && rin >= 1000 && rin <= 22000)) {
        best = { rf, rin, actualRatio: ratio, errorPct: err };
      }
    }
  }
  return best;
}

export function formatHex(val: number, pad = 2): string {
  return `0x${(val >>> 0).toString(16).toUpperCase().padStart(pad, '0')}`;
}

export const E12_BASE = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

export function nearestE12Value(target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  const exp = Math.floor(Math.log10(target));
  let best = E12_BASE[0] * Math.pow(10, exp);
  let bestErr = Math.abs(best - target);
  for (const e of [exp - 1, exp, exp + 1]) {
    const mult = Math.pow(10, e);
    for (const base of E12_BASE) {
      const candidate = base * mult;
      const err = Math.abs(candidate - target);
      if (err < bestErr) {
        bestErr = err;
        best = candidate;
      }
    }
  }
  return Number(best.toPrecision(3));
}

export interface ResistorKitSnap {
  e12Ohms: number;
  e12Label: string;
  e12ErrPct: number;
  e24Ohms: number;
  e24Label: string;
  e24UpOhms: number;
  e24UpLabel: string;
  e24ErrPct: number;
}

export function getResistorKitSnap(targetOhms: number): ResistorKitSnap | null {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0) return null;
  const e12 = nearestE12Value(targetOhms);
  const e24 = nearestE24Value(targetOhms, 'nearest');
  const e24Up = nearestE24Value(targetOhms, 'up');
  return {
    e12Ohms: e12,
    e12Label: formatOhms(e12),
    e12ErrPct: Math.abs((e12 - targetOhms) / targetOhms) * 100,
    e24Ohms: e24,
    e24Label: formatOhms(e24),
    e24UpOhms: e24Up,
    e24UpLabel: formatOhms(e24Up),
    e24ErrPct: Math.abs((e24 - targetOhms) / targetOhms) * 100,
  };
}

