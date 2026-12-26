export const CAP_TOLERANCE_MAP: Record<string, string> = {
  B: '±0.1 pF',
  C: '±0.25 pF',
  D: '±0.5 pF',
  F: '±1%',
  G: '±2%',
  J: '±5%',
  K: '±10%',
  M: '±20%',
  Z: '+80% / −20%',
};

export const CAP_VOLTAGE_CODES: Record<string, string> = {
  '0G': '4 V',
  '0J': '6.3 V',
  '1A': '10 V',
  '1C': '16 V',
  '1E': '25 V',
  '1V': '35 V',
  '1H': '50 V',
  '2A': '100 V',
  '2E': '250 V',
  '2G': '400 V',
  '2J': '630 V',
};

export function decodeCapCode(rawCode: string) {
  const cleaned = rawCode.trim().toUpperCase();
  const match = /^(\d{2})(\d)([A-Z])?$/.exec(cleaned);
  if (!match) {
    return null;
  }
  const sig = Number.parseInt(match[1], 10);
  const mult = Number.parseInt(match[2], 10);
  const tolLetter = match[3] ?? '';

  // Special EIA multiplier 9 = x0.1, 8 = x0.01
  const factor = mult === 9 ? 0.1 : mult === 8 ? 0.01 : Math.pow(10, mult);
  const pf = sig * factor;
  const nf = pf / 1000;
  const uf = pf / 1_000_000;

  let friendly = `${pf.toFixed(pf < 10 ? 1 : 0)} pF`;
  if (uf >= 1) {
    friendly = `${Number(uf.toPrecision(4))} µF`;
  } else if (nf >= 1) {
    friendly = `${Number(nf.toPrecision(4))} nF`;
  }

  return {
    pf,
    nf,
    uf,
    friendly,
    tolerance: tolLetter ? CAP_TOLERANCE_MAP[tolLetter] ?? 'Custom code' : 'Unspecified',
  };
}

export function calcPwmStats(freqHz: number, dutyPct: number, vPeak: number) {
  const f = Math.max(1, freqHz);
  const d = Math.min(100, Math.max(0, dutyPct)) / 100;
  const vp = Math.max(0.1, vPeak);
  const periodUs = 1_000_000 / f;
  const highUs = periodUs * d;
  const lowUs = periodUs - highUs;
  const vAvg = vp * d;
  const vRms = vp * Math.sqrt(d);

  return { periodUs, highUs, lowUs, vAvg, vRms };
}

export function parseByteHex(raw: string, fallback = 0xa5): number {
  const cleaned = raw.replace(/[^0-9a-fA-F]/g, '').slice(0, 2);
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? parsed & 0xff : fallback;
}

export function formatStopwatchMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
