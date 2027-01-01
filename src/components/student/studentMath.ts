// Pure client-side math & helper utilities for Student Mode ($0 offline-first)

export const GRAY_2 = [0, 1];
export const GRAY_4 = [0, 1, 3, 2];

export type KMapCellVal = 0 | 1 | 'X';

export interface ImplicantGroup {
  bits: string; // e.g. "0-1-"
  term: string; // e.g. "A'C"
  minterms: number[];
  color: string;
}

const GROUP_COLORS = [
  '#0284C7', // sky-600
  '#059669', // emerald-600
  '#D97706', // amber-600
  '#7C3AED', // violet-600
  '#DC2626', // red-600
  '#0D9488', // teal-600
  '#DB2777', // pink-600
  '#4F46E5', // indigo-600
];

export const KMAP_VARS = ['A', 'B', 'C', 'D'] as const;

export function toPaddedBin(num: number, width: number): string {
  return (num >>> 0).toString(2).padStart(width, '0').slice(-width);
}

export function bitsToProductTerm(bits: string): string {
  const parts: string[] = [];
  for (let i = 0; i < bits.length; i++) {
    const ch = bits[i];
    if (ch === '1') parts.push(KMAP_VARS[i]);
    else if (ch === '0') parts.push(`${KMAP_VARS[i]}'`);
  }
  return parts.length > 0 ? parts.join('') : '1';
}

function countOnes(bits: string): number {
  let c = 0;
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') c++;
  }
  return c;
}

function diffByOne(a: string, b: string): number {
  let diffIdx = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (diffIdx !== -1) return -1;
      diffIdx = i;
    }
  }
  return diffIdx;
}

function coversMinterm(pattern: string, minterm: number, vars: number): boolean {
  const bin = toPaddedBin(minterm, vars);
  for (let i = 0; i < vars; i++) {
    if (pattern[i] !== '-' && pattern[i] !== bin[i]) return false;
  }
  return true;
}

/**
 * Real Quine-McCluskey minimizer returning simplified SOP expression + prime implicant groups
 * for 2, 3, or 4 variables with Don't Care support.
 */
export function simplifyKMapSOP(
  vars: 2 | 3 | 4,
  values: KMapCellVal[]
): { expression: string; groups: ImplicantGroup[]; minterms: number[]; dontCares: number[] } {
  const total = 1 << vars;
  const minterms: number[] = [];
  const dontCares: number[] = [];
  for (let i = 0; i < total; i++) {
    if (values[i] === 1) minterms.push(i);
    else if (values[i] === 'X') dontCares.push(i);
  }

  if (minterms.length === 0) {
    return { expression: '0', groups: [], minterms, dontCares };
  }
  if (minterms.length + dontCares.length === total) {
    return {
      expression: '1',
      groups: [
        {
          bits: '-'.repeat(vars),
          term: '1',
          minterms: Array.from({ length: total }, (_, i) => i),
          color: GROUP_COLORS[0],
        },
      ],
      minterms,
      dontCares,
    };
  }

  const allOn = [...minterms, ...dontCares];
  let current = Array.from(new Set(allOn.map((m) => toPaddedBin(m, vars))));
  const primes = new Set<string>();

  while (current.length > 0) {
    const used = new Set<string>();
    const next = new Set<string>();
    const byOnes = new Map<number, string[]>();

    for (const pat of current) {
      const ones = countOnes(pat);
      const list = byOnes.get(ones);
      if (list) list.push(pat);
      else byOnes.set(ones, [pat]);
    }

    const keys = Array.from(byOnes.keys()).sort((a, b) => a - b);
    for (const k of keys) {
      const g1 = byOnes.get(k) ?? [];
      const g2 = byOnes.get(k + 1) ?? [];
      for (const a of g1) {
        for (const b of g2) {
          const idx = diffByOne(a, b);
          if (idx !== -1) {
            used.add(a);
            used.add(b);
            next.add(`${a.slice(0, idx)}-${a.slice(idx + 1)}`);
          }
        }
      }
    }

    for (const pat of current) {
      if (!used.has(pat)) primes.add(pat);
    }
    current = Array.from(next);
  }

  const primeList = Array.from(primes);
  const uncovered = new Set<number>(minterms);
  const selectedPatterns: string[] = [];

  // 1) Pick essential prime implicants
  for (const m of minterms) {
    const matching = primeList.filter((p) => coversMinterm(p, m, vars));
    if (matching.length === 1 && !selectedPatterns.includes(matching[0])) {
      selectedPatterns.push(matching[0]);
      for (const t of Array.from(uncovered)) {
        if (coversMinterm(matching[0], t, vars)) uncovered.delete(t);
      }
    }
  }

  // 2) Greedy cover remaining minterms (prefer largest group / fewest literals)
  while (uncovered.size > 0) {
    let bestPat = '';
    let bestCoverCount = -1;
    let bestDashes = -1;

    for (const p of primeList) {
      if (selectedPatterns.includes(p)) continue;
      let count = 0;
      for (const m of uncovered) {
        if (coversMinterm(p, m, vars)) count++;
      }
      const dashes = p.split('-').length - 1;
      if (count > bestCoverCount || (count === bestCoverCount && dashes > bestDashes)) {
        bestPat = p;
        bestCoverCount = count;
        bestDashes = dashes;
      }
    }

    if (!bestPat || bestCoverCount <= 0) break;
    selectedPatterns.push(bestPat);
    for (const m of Array.from(uncovered)) {
      if (coversMinterm(bestPat, m, vars)) uncovered.delete(m);
    }
  }

  const groups: ImplicantGroup[] = selectedPatterns.map((bits, idx) => ({
    bits,
    term: bitsToProductTerm(bits),
    minterms: allOn.filter((m) => coversMinterm(bits, m, vars)).sort((a, b) => a - b),
    color: GROUP_COLORS[idx % GROUP_COLORS.length],
  }));

  const expression = groups.map((g) => g.term).join(' + ');
  return { expression, groups, minterms, dontCares };
}

export function parseNumberList(raw: string, maxExclusive: number): number[] {
  const out = new Set<number>();
  const parts = raw.split(/[,\s;]+/).filter(Boolean);
  for (const part of parts) {
    const n = Number(part);
    if (Number.isInteger(n) && n >= 0 && n < maxExclusive) {
      out.add(n);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

// IEEE-754 Single Precision (32-bit) breakdown
export interface Ieee754Breakdown {
  hex: string;
  bits: string; // 32 chars
  signBit: string;
  exponentBits: string;
  mantissaBits: string;
  biasedExp: number;
  unbiasedExp: number;
  label: string;
}

export function getIeee754Float32(value: number): Ieee754Breakdown {
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, value, false); // big-endian
  const u32 = view.getUint32(0, false);
  const bits = u32.toString(2).padStart(32, '0');
  const hex = `0x${u32.toString(16).toUpperCase().padStart(8, '0')}`;
  const signBit = bits.slice(0, 1);
  const exponentBits = bits.slice(1, 9);
  const mantissaBits = bits.slice(9, 32);
  const biasedExp = parseInt(exponentBits, 2);
  const unbiasedExp = biasedExp === 0 ? -126 : biasedExp - 127;

  let label = 'Normal finite float';
  if (biasedExp === 255) {
    label = mantissaBits.includes('1') ? 'NaN (Not a Number)' : signBit === '1' ? '-Infinity' : '+Infinity';
  } else if (biasedExp === 0) {
    label = mantissaBits.includes('1') ? 'Subnormal number' : signBit === '1' ? 'Negative zero (-0.0)' : 'Positive zero (+0.0)';
  }

  return { hex, bits, signBit, exponentBits, mantissaBits, biasedExp, unbiasedExp, label };
}

export function toTwosComplement(signedVal: number, bits: 8 | 16): string {
  const mask = bits === 8 ? 0xff : 0xffff;
  const u = (Math.trunc(signedVal) & mask) >>> 0;
  return u.toString(2).padStart(bits, '0');
}

// Compute exact aliased apparent frequency when sampling fSig at fSample
export function computeAliasedFreq(fSig: number, fSample: number): number {
  if (fSample <= 0) return fSig;
  const k = Math.round(fSig / fSample);
  return Math.abs(fSig - k * fSample);
}

// 2nd-order control system step response metrics
export interface StepResponseMetrics {
  regime: 'Underdamped' | 'Critically Damped' | 'Overdamped' | 'Undamped (Oscillatory)';
  overshootPct: number;
  tp: number | null;
  ts2Pct: number | null;
  wd: number;
  polesText: string;
}

export function analyzeSecondOrder(wn: number, zeta: number): StepResponseMetrics {
  const safeWn = Math.max(0.1, wn);
  const z = Math.max(0, zeta);

  if (z === 0) {
    return {
      regime: 'Undamped (Oscillatory)',
      overshootPct: 100,
      tp: Math.PI / safeWn,
      ts2Pct: null,
      wd: safeWn,
      polesText: `s = ±j${safeWn.toFixed(2)}`,
    };
  }
  if (z < 0.999) {
    const wd = safeWn * Math.sqrt(1 - z * z);
    const os = Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)) * 100;
    const tp = Math.PI / wd;
    const ts = 4 / (z * safeWn);
    return {
      regime: 'Underdamped',
      overshootPct: os,
      tp,
      ts2Pct: ts,
      wd,
      polesText: `s = -${(z * safeWn).toFixed(2)} ± j${wd.toFixed(2)}`,
    };
  }
  if (z <= 1.001) {
    return {
      regime: 'Critically Damped',
      overshootPct: 0,
      tp: null,
      ts2Pct: 5.83 / safeWn,
      wd: 0,
      polesText: `s = -${safeWn.toFixed(2)} (repeated)`,
    };
  }
  const root = safeWn * Math.sqrt(z * z - 1);
  const p1 = -(z * safeWn - root);
  const p2 = -(z * safeWn + root);
  return {
    regime: 'Overdamped',
    overshootPct: 0,
    tp: null,
    ts2Pct: 4 / Math.abs(p1),
    wd: 0,
    polesText: `s₁ = ${p1.toFixed(2)}, s₂ = ${p2.toFixed(2)}`,
  };
}

export function evalSecondOrderStep(t: number, wn: number, zeta: number): number {
  if (t <= 0) return 0;
  const safeWn = Math.max(0.1, wn);
  const z = Math.max(0, zeta);

  if (z === 0) {
    return 1 - Math.cos(safeWn * t);
  }
  if (z < 0.999) {
    const sq = Math.sqrt(1 - z * z);
    const wd = safeWn * sq;
    return 1 - (Math.exp(-z * safeWn * t) / sq) * Math.sin(wd * t + Math.acos(z));
  }
  if (z <= 1.001) {
    return 1 - Math.exp(-safeWn * t) * (1 + safeWn * t);
  }
  const sq = Math.sqrt(z * z - 1);
  const r1 = -safeWn * (z - sq);
  const r2 = -safeWn * (z + sq);
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

// Formatting helper for engineering units
export function formatEng(value: number, unit: string, digits = 3): string {
  if (!Number.isFinite(value)) return `— ${unit}`;
  const abs = Math.abs(value);
  if (abs === 0) return `0 ${unit}`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(digits).replace(/\.?0+$/, '')} M${unit}`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(digits).replace(/\.?0+$/, '')} k${unit}`;
  if (abs >= 1) return `${value.toFixed(digits).replace(/\.?0+$/, '')} ${unit}`;
  if (abs >= 1e-3) return `${(value * 1e3).toFixed(digits).replace(/\.?0+$/, '')} m${unit}`;
  if (abs >= 1e-6) return `${(value * 1e6).toFixed(digits).replace(/\.?0+$/, '')} µ${unit}`;
  if (abs >= 1e-9) return `${(value * 1e9).toFixed(digits).replace(/\.?0+$/, '')} n${unit}`;
  return `${(value * 1e12).toFixed(digits).replace(/\.?0+$/, '')} p${unit}`;
}

export function triggerTextDownload(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printStudentSurface(): void {
  document.body.classList.add('student-printing');
  const cleanup = () => {
    document.body.classList.remove('student-printing');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  // Fallback cleanup if browser doesn't emit afterprint in sandboxed frame
  window.setTimeout(() => {
    document.body.classList.remove('student-printing');
  }, 1500);
}
