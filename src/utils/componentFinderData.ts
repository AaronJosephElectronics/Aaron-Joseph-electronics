export interface SmdResistorDecoded {
  valid: boolean;
  code: string;
  system: '3-Digit' | '4-Digit' | 'R-Notation' | 'EIA-96' | 'Jumper';
  ohms: number;
  formatted: string;
  toleranceHint: string;
  explanation: string;
}

export interface SmdResistorEncoded {
  valid: boolean;
  ohms: number;
  formatted: string;
  code3Digit: string;
  code4Digit: string;
  note?: string;
}

export interface CapDecoded {
  valid: boolean;
  code: string;
  pf: number;
  nf: number;
  uf: number;
  primaryText: string;
  toleranceText: string;
  explanation: string;
}

export interface CapEncoded {
  valid: boolean;
  pf: number;
  nf: number;
  uf: number;
  primaryText: string;
  code3Digit: string;
  shorthand: string;
}

export interface InductorDecoded {
  valid: boolean;
  code: string;
  uh: number;
  formatted: string;
  explanation: string;
}

export interface InductorEncoded {
  valid: boolean;
  uh: number;
  formatted: string;
  code3Digit: string;
}

export type PartCategory =
  | 'Voltage Regulator'
  | 'NPN Transistor'
  | 'PNP Transistor'
  | 'MOSFET'
  | 'Schottky Diode'
  | 'Switching / Rectifier Diode'
  | 'Zener Diode'
  | 'Timer & Analog IC'
  | 'Logic & Shift IC'
  | 'Motor & Relay Driver IC';

export interface SmdPartMarking {
  marking: string;
  partNumber: string;
  mount: 'SMD' | 'Normal (Through-Hole)';
  category: PartCategory;
  packageName: string;
  pinoutOrSpec: string;
  commonUse: string;
}

export interface I2cDeviceInfo {
  id: string;
  name: string;
  category: 'Display' | 'Environment' | 'Motion & Distance' | 'ADC & Power' | 'GPIO, Clock & Memory';
  defaultAddress: string;
  alternateAddresses: string[];
  voltage: '3.3V only' | '3.3V / 5V' | '5V (3.3V level shift needed)';
  pinsHint: string;
  notes: string;
  conflictWarning?: string;
}

function formatOhmsClean(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return '0 Ω';
  if (ohms === 0) return '0 Ω';
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toFixed(3))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toFixed(3))} kΩ`;
  return `${Number(ohms.toFixed(3))} Ω`;
}

// Standard EIA-96 1% significant figures (index 1..96 -> value 100..976)
const EIA96_VALUES: Record<string, number> = {
  '01': 100, '02': 102, '03': 105, '04': 107, '05': 110, '06': 113, '07': 115, '08': 118,
  '09': 121, '10': 124, '11': 127, '12': 130, '13': 133, '14': 137, '15': 140, '16': 143,
  '17': 147, '18': 150, '19': 154, '20': 158, '21': 162, '22': 165, '23': 169, '24': 174,
  '25': 178, '26': 182, '27': 187, '28': 191, '29': 196, '30': 200, '31': 205, '32': 210,
  '33': 215, '34': 221, '35': 226, '36': 232, '37': 237, '38': 243, '39': 249, '40': 255,
  '41': 261, '42': 267, '43': 274, '44': 280, '45': 287, '46': 294, '47': 301, '48': 309,
  '49': 316, '50': 324, '51': 332, '52': 340, '53': 348, '54': 357, '55': 365, '56': 374,
  '57': 383, '58': 392, '59': 402, '60': 412, '61': 422, '62': 432, '63': 442, '64': 453,
  '65': 464, '66': 475, '67': 487, '68': 499, '69': 511, '70': 523, '71': 536, '72': 549,
  '73': 562, '74': 576, '75': 590, '76': 604, '77': 619, '78': 634, '79': 649, '80': 665,
  '81': 681, '82': 698, '83': 715, '84': 732, '85': 750, '86': 768, '87': 787, '88': 806,
  '89': 825, '90': 845, '91': 866, '92': 887, '93': 909, '94': 931, '95': 953, '96': 976,
};

const EIA96_MULT: Record<string, number> = {
  Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1_000, E: 10_000, F: 100_000,
};

export function decodeSmdResistorCode(rawCode: string): SmdResistorDecoded {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!code) {
    return { valid: false, code: '', system: '3-Digit', ohms: 0, formatted: '—', toleranceHint: '—', explanation: 'Enter an SMD code like 472, 103, 1002, 4R7, or 01C.' };
  }

  // Zero-ohm jumper
  if (/^0+$/.test(code)) {
    return {
      valid: true,
      code,
      system: 'Jumper',
      ohms: 0,
      formatted: '0 Ω (Jumper)',
      toleranceHint: 'Bridge link',
      explanation: `${code} marks a zero-ohm jumper link used as a PCB bridge.`,
    };
  }

  // R / K / M decimal letter notation (e.g. 4R7, R22, 49R9, 2K2, 1M5)
  const letterMatch = code.match(/^(\d*)([RKM])(\d+)$/);
  if (letterMatch) {
    const [, whole, unit, frac] = letterMatch;
    const baseNum = Number.parseFloat(`${whole || '0'}.${frac}`);
    const factor = unit === 'M' ? 1_000_000 : unit === 'K' ? 1_000 : 1;
    const ohms = baseNum * factor;
    return {
      valid: true,
      code,
      system: 'R-Notation',
      ohms,
      formatted: formatOhmsClean(ohms),
      toleranceHint: code.length >= 4 ? '±1% typical' : '±5% typical',
      explanation: `'${unit}' acts as the decimal point → ${whole || '0'}.${frac} ${unit === 'R' ? 'Ω' : unit === 'K' ? 'kΩ' : 'MΩ'}.`,
    };
  }

  // 3-digit standard SMD (e.g. 472 -> 47 * 10^2)
  if (/^\d{3}$/.test(code)) {
    const base = Number(code.slice(0, 2));
    const zeros = Number(code[2]);
    const ohms = base * Math.pow(10, zeros);
    return {
      valid: true,
      code,
      system: '3-Digit',
      ohms,
      formatted: formatOhmsClean(ohms),
      toleranceHint: '±5% standard',
      explanation: `First 2 digits (${code.slice(0, 2)}) × 10^${zeros} = ${ohms.toLocaleString()} Ω.`,
    };
  }

  // 4-digit precision SMD (e.g. 1002 -> 100 * 10^2)
  if (/^\d{4}$/.test(code)) {
    const base = Number(code.slice(0, 3));
    const zeros = Number(code[3]);
    const ohms = base * Math.pow(10, zeros);
    return {
      valid: true,
      code,
      system: '4-Digit',
      ohms,
      formatted: formatOhmsClean(ohms),
      toleranceHint: '±1% precision',
      explanation: `First 3 digits (${code.slice(0, 3)}) × 10^${zeros} = ${ohms.toLocaleString()} Ω.`,
    };
  }

  // EIA-96 precision 1% (2 digits + letter, e.g. 01C = 100 * 100 = 10k)
  const eiaMatch = code.match(/^(\d{2})([A-Z])$/);
  if (eiaMatch) {
    const sig = EIA96_VALUES[eiaMatch[1]];
    const mult = EIA96_MULT[eiaMatch[2]];
    if (sig && mult !== undefined) {
      const ohms = sig * mult;
      return {
        valid: true,
        code,
        system: 'EIA-96',
        ohms,
        formatted: formatOhmsClean(ohms),
        toleranceHint: '±1% (EIA-96)',
        explanation: `EIA-96 table '${eiaMatch[1]}' = ${sig} × '${eiaMatch[2]}' (${mult}) = ${formatOhmsClean(ohms)}.`,
      };
    }
  }

  return {
    valid: false,
    code,
    system: '3-Digit',
    ohms: 0,
    formatted: 'Unknown code',
    toleranceHint: '—',
    explanation: 'Use 3 digits (472), 4 digits (4701), R/K/M decimal (4R7), or EIA-96 (01C).',
  };
}

export function encodeSmdResistorValue(rawInput: string): SmdResistorEncoded {
  const clean = rawInput.trim().toLowerCase().replace(/Ω|ohm|ohms|\s+/g, '');
  if (!clean) {
    return { valid: false, ohms: 0, formatted: '—', code3Digit: '—', code4Digit: '—' };
  }
  if (clean === '0') {
    return { valid: true, ohms: 0, formatted: '0 Ω', code3Digit: '000', code4Digit: '0000' };
  }

  const m = clean.match(/^(\d+(?:\.\d+)?)(m|k|r)?$/i);
  if (!m) {
    return { valid: false, ohms: 0, formatted: 'Invalid', code3Digit: '—', code4Digit: '—' };
  }
  const num = Number.parseFloat(m[1]);
  if (!Number.isFinite(num) || num <= 0) {
    return { valid: false, ohms: 0, formatted: 'Invalid', code3Digit: '—', code4Digit: '—' };
  }
  const suf = (m[2] || '').toLowerCase();
  const ohms = num * (suf === 'm' ? 1_000_000 : suf === 'k' ? 1_000 : 1);

  let code3 = '—';
  let code4 = '—';

  if (ohms < 10) {
    const fixed1 = Number(ohms.toFixed(1));
    const fixed2 = Number(ohms.toFixed(2));
    code3 = String(fixed1).includes('.')
      ? String(fixed1).replace('.', 'R')
      : `${fixed1}R0`;
    code4 = String(fixed2).includes('.')
      ? `${String(fixed2).replace('.', 'R')}`
      : `${fixed2}R00`.slice(0, 4);
    if (ohms < 1) {
      code3 = `R${Math.round(ohms * 100)}`.slice(0, 3);
      code4 = `R${String(Math.round(ohms * 1000)).padStart(3, '0')}`;
    }
  } else {
    // 3-digit
    const exp3 = Math.max(0, Math.floor(Math.log10(ohms)) - 1);
    const sig3 = Math.round(ohms / Math.pow(10, exp3));
    if (sig3 >= 100) {
      code3 = `${Math.round(sig3 / 10)}${exp3 + 1}`;
    } else if (exp3 <= 9) {
      code3 = `${sig3}${exp3}`;
    }
    if (ohms < 100 && String(ohms).includes('.')) {
      code3 = String(Number(ohms.toFixed(1))).replace('.', 'R');
    }

    // 4-digit
    if (ohms < 100) {
      code4 = String(Number(ohms.toFixed(1))).replace('.', 'R');
    } else {
      const exp4 = Math.max(0, Math.floor(Math.log10(ohms)) - 2);
      const sig4 = Math.round(ohms / Math.pow(10, exp4));
      if (sig4 >= 1000) {
        code4 = `${Math.round(sig4 / 10)}${exp4 + 1}`;
      } else if (exp4 <= 9) {
        code4 = `${sig4}${exp4}`;
      }
    }
  }

  return {
    valid: true,
    ohms,
    formatted: formatOhmsClean(ohms),
    code3Digit: code3,
    code4Digit: code4,
  };
}

const CAP_TOLERANCE_LETTERS: Record<string, string> = {
  C: '±0.25 pF',
  D: '±0.5 pF',
  F: '±1%',
  G: '±2%',
  J: '±5%',
  K: '±10%',
  M: '±20%',
  Z: '+80% / -20%',
};

function formatCapValues(pf: number): { nf: number; uf: number; primaryText: string } {
  const nf = pf / 1_000;
  const uf = pf / 1_000_000;
  let primaryText = `${Number(pf.toFixed(2))} pF`;
  if (uf >= 1) {
    primaryText = `${Number(uf.toFixed(4))} µF`;
  } else if (nf >= 1) {
    primaryText = `${Number(nf.toFixed(3))} nF (${Number(uf.toFixed(4))} µF)`;
  }
  return { nf, uf, primaryText };
}

export function decodeCapacitorCode(rawCode: string): CapDecoded {
  const clean = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) {
    return { valid: false, code: '', pf: 0, nf: 0, uf: 0, primaryText: '—', toleranceText: '—', explanation: 'Enter a capacitor code like 104, 220, 473K, or 4n7.' };
  }

  // Shorthand like 4n7, 100n, 2u2, 4p7, R47 (uF)
  const shortMatch = clean.match(/^(\d*)([PNU])(\d*)$/);
  if (shortMatch && (shortMatch[1] || shortMatch[3])) {
    const [, whole, unit, frac] = shortMatch;
    const val = Number.parseFloat(`${whole || '0'}.${frac || '0'}`);
    const pf = unit === 'U' ? val * 1_000_000 : unit === 'N' ? val * 1_000 : val;
    const fmt = formatCapValues(pf);
    return {
      valid: true,
      code: clean,
      pf,
      nf: fmt.nf,
      uf: fmt.uf,
      primaryText: fmt.primaryText,
      toleranceText: 'Standard marking',
      explanation: `'${unit}' marks decimal position → ${whole || '0'}.${frac || '0'} ${unit === 'U' ? 'µF' : unit === 'N' ? 'nF' : 'pF'}.`,
    };
  }

  // R47 -> 0.47 uF
  const rCapMatch = clean.match(/^R(\d+)$/);
  if (rCapMatch) {
    const ufVal = Number.parseFloat(`0.${rCapMatch[1]}`);
    const pf = ufVal * 1_000_000;
    const fmt = formatCapValues(pf);
    return {
      valid: true,
      code: clean,
      pf,
      nf: fmt.nf,
      uf: fmt.uf,
      primaryText: fmt.primaryText,
      toleranceText: 'Film / Tantalum',
      explanation: `R${rCapMatch[1]} means 0.${rCapMatch[1]} µF.`,
    };
  }

  // 1 or 2 digit pF direct value (e.g. 22 -> 22 pF)
  const directMatch = clean.match(/^(\d{1,2})([A-Z])?$/);
  if (directMatch) {
    const pf = Number(directMatch[1]);
    const tol = directMatch[2] ? CAP_TOLERANCE_LETTERS[directMatch[2]] ?? directMatch[2] : 'Not marked';
    const fmt = formatCapValues(pf);
    return {
      valid: true,
      code: clean,
      pf,
      nf: fmt.nf,
      uf: fmt.uf,
      primaryText: fmt.primaryText,
      toleranceText: tol,
      explanation: `2-digit codes under 100 represent direct picofarads (${pf} pF).`,
    };
  }

  // 3-digit EIA capacitor code + optional tolerance letter (e.g. 104, 104K, 220J)
  const threeMatch = clean.match(/^(\d{2})(\d)([A-Z])?$/);
  if (threeMatch) {
    const sig = Number(threeMatch[1]);
    const zeros = Number(threeMatch[2]);
    const tolCode = threeMatch[3];
    const pf = sig * Math.pow(10, zeros);
    const fmt = formatCapValues(pf);
    const tol = tolCode ? CAP_TOLERANCE_LETTERS[tolCode] ?? tolCode : 'Not specified';
    return {
      valid: true,
      code: clean,
      pf,
      nf: fmt.nf,
      uf: fmt.uf,
      primaryText: fmt.primaryText,
      toleranceText: tol,
      explanation: `${threeMatch[1]} × 10^${zeros} pF = ${pf.toLocaleString()} pF.`,
    };
  }

  return {
    valid: false,
    code: clean,
    pf: 0,
    nf: 0,
    uf: 0,
    primaryText: 'Unknown code',
    toleranceText: '—',
    explanation: 'Use 3-digit codes (104, 473K, 220), 2-digit pF (22), or shorthand (4n7, 2u2).',
  };
}

export function encodeCapacitorValue(rawInput: string): CapEncoded {
  const clean = rawInput.trim().toLowerCase().replace(/farads|farad|\s+/g, '');
  if (!clean) {
    return { valid: false, pf: 0, nf: 0, uf: 0, primaryText: '—', code3Digit: '—', shorthand: '—' };
  }
  const m = clean.match(/^(\d+(?:\.\d+)?)(pf|nf|uf|µf|p|n|u)?$/i);
  if (!m) {
    return { valid: false, pf: 0, nf: 0, uf: 0, primaryText: 'Invalid', code3Digit: '—', shorthand: '—' };
  }
  const num = Number.parseFloat(m[1]);
  if (!Number.isFinite(num) || num <= 0) {
    return { valid: false, pf: 0, nf: 0, uf: 0, primaryText: 'Invalid', code3Digit: '—', shorthand: '—' };
  }
  const u = (m[2] || 'nf').toLowerCase();
  let pf = num;
  if (u === 'nf' || u === 'n') pf = num * 1_000;
  else if (u === 'uf' || u === 'µf' || u === 'u') pf = num * 1_000_000;

  let code3 = '—';
  if (pf < 100 && pf >= 1 && Number.isInteger(pf)) {
    code3 = pf < 10 ? `${pf} pF` : `${Math.floor(pf / 10)}${pf % 10}0`;
  } else if (pf >= 10) {
    const exp = Math.max(0, Math.floor(Math.log10(pf)) - 1);
    const sig = Math.round(pf / Math.pow(10, exp));
    if (sig >= 100) {
      code3 = `${Math.round(sig / 10)}${exp + 1}`;
    } else if (exp <= 9) {
      code3 = `${sig}${exp}`;
    }
  }

  const fmt = formatCapValues(pf);
  let shorthand = `${Number(pf.toFixed(1))}p`;
  if (fmt.uf >= 1) shorthand = String(Number(fmt.uf.toFixed(2))).replace('.', 'u');
  else if (fmt.nf >= 1) shorthand = String(Number(fmt.nf.toFixed(2))).replace('.', 'n');

  return {
    valid: true,
    pf,
    nf: fmt.nf,
    uf: fmt.uf,
    primaryText: fmt.primaryText,
    code3Digit: code3,
    shorthand,
  };
}

export function decodeInductorCode(rawCode: string): InductorDecoded {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!code) {
    return { valid: false, code: '', uh: 0, formatted: '—', explanation: 'Enter an inductor code like 100, 470, 101, or 4R7.' };
  }
  const rMatch = code.match(/^(\d*)R(\d+)$/);
  if (rMatch) {
    const uh = Number.parseFloat(`${rMatch[1] || '0'}.${rMatch[2]}`);
    return {
      valid: true,
      code,
      uh,
      formatted: `${Number(uh.toFixed(3))} µH`,
      explanation: `'R' indicates decimal point in microhenries → ${uh} µH.`,
    };
  }
  if (/^\d{3}$/.test(code)) {
    const base = Number(code.slice(0, 2));
    const zeros = Number(code[2]);
    const uh = base * Math.pow(10, zeros);
    const formatted = uh >= 1_000 ? `${Number((uh / 1_000).toFixed(3))} mH (${uh} µH)` : `${uh} µH`;
    return {
      valid: true,
      code,
      uh,
      formatted,
      explanation: `First 2 digits (${code.slice(0, 2)}) × 10^${zeros} µH = ${uh} µH.`,
    };
  }
  return {
    valid: false,
    code,
    uh: 0,
    formatted: 'Unknown code',
    explanation: 'Use 3-digit µH codes (100 = 10 µH, 470 = 47 µH, 101 = 100 µH) or R notation (4R7).',
  };
}

export function encodeInductorValue(rawInput: string): InductorEncoded {
  const clean = rawInput.trim().toLowerCase().replace(/henries|henry|\s+/g, '');
  const m = clean.match(/^(\d+(?:\.\d+)?)(mh|uh|µh|nh|u|m)?$/i);
  if (!m) return { valid: false, uh: 0, formatted: 'Invalid', code3Digit: '—' };
  const num = Number.parseFloat(m[1]);
  if (!Number.isFinite(num) || num <= 0) return { valid: false, uh: 0, formatted: 'Invalid', code3Digit: '—' };
  const suf = (m[2] || 'uh').toLowerCase();
  let uh = num;
  if (suf === 'mh' || suf === 'm') uh = num * 1_000;
  else if (suf === 'nh') uh = num / 1_000;

  let code3 = '—';
  if (uh < 10) {
    code3 = String(Number(uh.toFixed(1))).replace('.', 'R');
  } else {
    const exp = Math.max(0, Math.floor(Math.log10(uh)) - 1);
    const sig = Math.round(uh / Math.pow(10, exp));
    code3 = sig >= 100 ? `${Math.round(sig / 10)}${exp + 1}` : `${sig}${exp}`;
  }

  return {
    valid: true,
    uh,
    formatted: uh >= 1_000 ? `${Number((uh / 1_000).toFixed(3))} mH` : `${Number(uh.toFixed(3))} µH`,
    code3Digit: code3,
  };
}

export const SMD_PART_MARKINGS: SmdPartMarking[] = [
  // Normal (Through-Hole) Transistors & MOSFETs
  {
    marking: '2N2222 / PN2222',
    partNumber: '2N2222A / PN2222A',
    mount: 'Normal (Through-Hole)',
    category: 'NPN Transistor',
    packageName: 'TO-92',
    pinoutOrSpec: '40V · 600mA · Flat face toward you: 1=Emitter · 2=Base · 3=Collector',
    commonUse: 'Classic Arduino/ESP32 switch for relays, buzzers, small DC motors, and high-brightness LEDs.',
  },
  {
    marking: 'BC547 / BC548',
    partNumber: 'BC547B / BC548',
    mount: 'Normal (Through-Hole)',
    category: 'NPN Transistor',
    packageName: 'TO-92',
    pinoutOrSpec: '45V · 100mA · Flat face toward you: 1=Collector · 2=Base · 3=Emitter (reverse of 2N2222!)',
    commonUse: 'Low-current signal switching, logic inverters, and sensor indicator LEDs.',
  },
  {
    marking: 'BC557',
    partNumber: 'BC557B',
    mount: 'Normal (Through-Hole)',
    category: 'PNP Transistor',
    packageName: 'TO-92',
    pinoutOrSpec: '45V · 100mA · Flat face toward you: 1=Collector · 2=Base · 3=Emitter',
    commonUse: 'High-side PNP switching and complementary amplifier pairs with BC547.',
  },
  {
    marking: '2N3904',
    partNumber: '2N3904',
    mount: 'Normal (Through-Hole)',
    category: 'NPN Transistor',
    packageName: 'TO-92',
    pinoutOrSpec: '40V · 200mA · Flat face toward you: 1=Emitter · 2=Base · 3=Collector',
    commonUse: 'General-purpose breadboard NPN switching and UART/level-shift stages.',
  },
  {
    marking: 'TIP120 / TIP122',
    partNumber: 'TIP122 Darlington',
    mount: 'Normal (Through-Hole)',
    category: 'NPN Transistor',
    packageName: 'TO-220',
    pinoutOrSpec: '100V · 5A · Front toward you: 1=Base · 2=Collector (Tab) · 3=Emitter',
    commonUse: 'Driving heavy DC motors, 12V solenoids, or high-power LED strips (always add a 1N4007 flyback diode).',
  },
  {
    marking: 'IRLZ44N',
    partNumber: 'IRLZ44N Logic-Level MOSFET',
    mount: 'Normal (Through-Hole)',
    category: 'MOSFET',
    packageName: 'TO-220',
    pinoutOrSpec: '55V · 47A · Front toward you: 1=Gate · 2=Drain (Tab) · 3=Source',
    commonUse: 'Logic-level N-MOSFET that turns ON cleanly from ESP32 3.3V or Arduino 5V GPIO (unlike IRF540N).',
  },
  {
    marking: 'IRF540N',
    partNumber: 'IRF540N Standard MOSFET',
    mount: 'Normal (Through-Hole)',
    category: 'MOSFET',
    packageName: 'TO-220',
    pinoutOrSpec: '100V · 33A · 1=Gate · 2=Drain · 3=Source (needs ~10V Gate drive for full current)',
    commonUse: 'High-voltage DC switching when driven via a 10V–12V gate driver or optocoupler.',
  },
  {
    marking: '2N7000',
    partNumber: '2N7000 Small-Signal MOSFET',
    mount: 'Normal (Through-Hole)',
    category: 'MOSFET',
    packageName: 'TO-92',
    pinoutOrSpec: '60V · 200mA · Flat face toward you: 1=Source · 2=Gate · 3=Drain',
    commonUse: 'Breadboard 3.3V ↔ 5V I2C logic level shifting and low-power LED/relay gate switching.',
  },

  // Normal (Through-Hole) Voltage Regulators
  {
    marking: 'L7805 / 7805',
    partNumber: 'LM7805 / L7805CV',
    mount: 'Normal (Through-Hole)',
    category: 'Voltage Regulator',
    packageName: 'TO-220',
    pinoutOrSpec: '5V 1.5A Output · Front: 1=VIN (7V–24V) · 2=GND (Tab) · 3=5V OUT',
    commonUse: 'Stepping down 9V/12V battery or adapter power to a steady 5V rail for Arduino & servos.',
  },
  {
    marking: 'L7812 / 7812',
    partNumber: 'LM7812 / L7812CV',
    mount: 'Normal (Through-Hole)',
    category: 'Voltage Regulator',
    packageName: 'TO-220',
    pinoutOrSpec: '12V 1.5A Output · Front: 1=VIN (14.5V–28V) · 2=GND (Tab) · 3=12V OUT',
    commonUse: 'Clean 12V rail for relays, fans, and 12V WS2811/analog LED strips.',
  },
  {
    marking: 'LD1117V33',
    partNumber: 'LD1117V33 / LD33V',
    mount: 'Normal (Through-Hole)',
    category: 'Voltage Regulator',
    packageName: 'TO-220',
    pinoutOrSpec: '3.3V 800mA LDO · Front: 1=GND · 2=3.3V OUT (Tab) · 3=VIN (different from 7805!)',
    commonUse: 'Breadboard 3.3V power supply for bare ESP32/ESP-12 modules & BME280 sensors.',
  },
  {
    marking: 'LM317',
    partNumber: 'LM317T Adjustable Regulator',
    mount: 'Normal (Through-Hole)',
    category: 'Voltage Regulator',
    packageName: 'TO-220',
    pinoutOrSpec: '1.25V–37V · 1.5A · Front: 1=ADJ · 2=VOUT (Tab) · 3=VIN · Vout = 1.25×(1 + R2/R1)',
    commonUse: 'Variable DIY bench power supply or custom Li-ion/sensor voltage tuning.',
  },
  {
    marking: '78L05',
    partNumber: 'L78L05ACZ 5V Mini Regulator',
    mount: 'Normal (Through-Hole)',
    category: 'Voltage Regulator',
    packageName: 'TO-92',
    pinoutOrSpec: '5V 100mA · Flat face toward you: 1=VOUT · 2=GND · 3=VIN (reversed vs L7805!)',
    commonUse: 'Compact low-current 5V supply for small sensors and op-amps on tight breadboards.',
  },

  // Normal (Through-Hole) Diodes
  {
    marking: '1N4007',
    partNumber: '1N4007 Rectifier Diode',
    mount: 'Normal (Through-Hole)',
    category: 'Switching / Rectifier Diode',
    packageName: 'DO-41',
    pinoutOrSpec: '1000V · 1A · Forward drop ~0.7V · Silver stripe = Cathode (-)',
    commonUse: 'Relay/motor flyback protection across inductive coils and power polarity blocking.',
  },
  {
    marking: '1N4148',
    partNumber: '1N4148 Fast Signal Diode',
    mount: 'Normal (Through-Hole)',
    category: 'Switching / Rectifier Diode',
    packageName: 'DO-35 (Glass)',
    pinoutOrSpec: '100V · 200mA · Fast 4ns switching · Black stripe = Cathode (-)',
    commonUse: '4×4 keypad matrix anti-ghosting diodes, logic OR gates, and signal clamping.',
  },
  {
    marking: '1N5819 / 1N5822',
    partNumber: '1N5819 (1A) / 1N5822 (3A)',
    mount: 'Normal (Through-Hole)',
    category: 'Schottky Diode',
    packageName: 'DO-41 / DO-201',
    pinoutOrSpec: '40V · Low forward drop (~0.35V–0.45V) · Silver stripe = Cathode (-)',
    commonUse: 'Solar panel blocking, dual-battery OR-ing, and buck converter circuits with low heat.',
  },
  {
    marking: '1N4733A (5.1V)',
    partNumber: '5.1V / 3.3V Zener Diode',
    mount: 'Normal (Through-Hole)',
    category: 'Zener Diode',
    packageName: 'DO-41 (1W)',
    pinoutOrSpec: 'Wire in REVERSE bias (Black stripe to V+, Anode to GND via series resistor)',
    commonUse: 'Clamping noisy 5V sensor signals down to safe 3.3V (1N4728A) or 5.1V (1N4733A) on GPIO pins.',
  },

  // Common DIP / Hobby ICs
  {
    marking: 'NE555 / LM555',
    partNumber: 'NE555 Timer IC',
    mount: 'Normal (Through-Hole)',
    category: 'Timer & Analog IC',
    packageName: 'DIP-8',
    pinoutOrSpec: 'VCC 4.5V–16V · 1=GND · 2=TRIG · 3=OUT · 4=RESET · 5=CTRL · 6=THRES · 7=DIS · 8=VCC',
    commonUse: 'Blinking LEDs, PWM fan/motor speed control, tone generation, and one-shot delays (no MCU needed).',
  },
  {
    marking: 'LM358',
    partNumber: 'LM358 Dual Op-Amp',
    mount: 'Normal (Through-Hole)',
    category: 'Timer & Analog IC',
    packageName: 'DIP-8',
    pinoutOrSpec: 'Single-supply 3V–32V · Pin 4=GND · Pin 8=VCC · Contains 2 independent op-amps',
    commonUse: 'Amplifying weak microphone, LDR, photodiode, or current-shunt signals before ESP32 ADC.',
  },
  {
    marking: 'LM393',
    partNumber: 'LM393 Dual Comparator',
    mount: 'Normal (Through-Hole)',
    category: 'Timer & Analog IC',
    packageName: 'DIP-8',
    pinoutOrSpec: 'Open-collector digital OUT (add 10kΩ pull-up resistor to 3.3V/5V)',
    commonUse: 'The chip on almost every Arduino IR obstacle, rain, soil-moisture, and sound trigger module.',
  },
  {
    marking: '74HC595',
    partNumber: '74HC595 8-Bit Shift Register',
    mount: 'Normal (Through-Hole)',
    category: 'Logic & Shift IC',
    packageName: 'DIP-16',
    pinoutOrSpec: '2V–6V · Controls 8 outputs from 3 GPIO pins: DS (Data), SHCP (Clock), STCP (Latch)',
    commonUse: 'Driving 8 LEDs, 7-segment displays, or relay banks when your ESP32/Arduino runs short on pins.',
  },
  {
    marking: 'CD4017',
    partNumber: 'CD4017 Decade Counter',
    mount: 'Normal (Through-Hole)',
    category: 'Logic & Shift IC',
    packageName: 'DIP-16',
    pinoutOrSpec: '3V–15V · 10 sequential outputs (Q0–Q9) advance by 1 step on every CLK rising pulse',
    commonUse: '10-LED knight-rider chasers and push-button step sequencers paired with a 555 timer.',
  },
  {
    marking: 'L293D',
    partNumber: 'L293D Dual H-Bridge Motor Driver',
    mount: 'Normal (Through-Hole)',
    category: 'Motor & Relay Driver IC',
    packageName: 'DIP-16',
    pinoutOrSpec: 'Motor supply 4.5V–36V · 600mA/channel · Built-in kickback protection diodes',
    commonUse: 'Spinning 2 DC robot wheels forward/reverse or driving 1 bipolar stepper motor from Arduino/ESP32.',
  },
  {
    marking: 'ULN2003',
    partNumber: 'ULN2003AN 7-Channel Darlington Array',
    mount: 'Normal (Through-Hole)',
    category: 'Motor & Relay Driver IC',
    packageName: 'DIP-16',
    pinoutOrSpec: '50V · 500mA per channel · Pin 8=GND · Pin 9=COM (tie to motor/relay +V for flyback diodes)',
    commonUse: 'Driving 28BYJ-48 stepper motors, 7 relays, or 12V LED loads cleanly from 3.3V/5V logic.',
  },
  {
    marking: 'PC817',
    partNumber: 'PC817 Optocoupler',
    mount: 'Normal (Through-Hole)',
    category: 'Motor & Relay Driver IC',
    packageName: 'DIP-4',
    pinoutOrSpec: '1=IR LED Anode · 2=LED Cathode · 3=Phototransistor Emitter · 4=Collector (5kV isolation)',
    commonUse: 'Electrically isolating ESP32 GPIO pins from noisy 12V/24V relay or AC-sensor circuits.',
  },
  {
    marking: 'MAX7219',
    partNumber: 'MAX7219 LED Matrix / 7-Seg Driver',
    mount: 'Normal (Through-Hole)',
    category: 'Logic & Shift IC',
    packageName: 'DIP-24',
    pinoutOrSpec: '5V supply (3.3V data usually works) · 3-wire SPI: DIN, CS/LOAD, CLK',
    commonUse: 'Driving 8×8 LED dot-matrix displays or 8-digit 7-segment displays without multiplexing flicker.',
  },

  // Common SMD Components
  {
    marking: 'AMS1117 3.3',
    partNumber: 'AMS1117-3.3',
    mount: 'SMD',
    category: 'Voltage Regulator',
    packageName: 'SOT-223',
    pinoutOrSpec: 'Pin 1: GND · Pin 2/Tab: 3.3V OUT · Pin 3: VIN (up to 12V)',
    commonUse: 'Standard 3.3V 800mA regulator on ESP32 DevKit & NodeMCU-32S boards.',
  },
  {
    marking: 'AMS1117 5.0',
    partNumber: 'AMS1117-5.0',
    mount: 'SMD',
    category: 'Voltage Regulator',
    packageName: 'SOT-223',
    pinoutOrSpec: 'Pin 1: GND · Pin 2/Tab: 5.0V OUT · Pin 3: VIN (6.5V–12V)',
    commonUse: 'Onboard 5V LDO regulator found on Arduino Nano/Mega clones and sensor shields.',
  },
  {
    marking: '7333 / HT7333',
    partNumber: 'HT7333-A Ultra-Low-Iq LDO',
    mount: 'SMD',
    category: 'Voltage Regulator',
    packageName: 'SOT-89',
    pinoutOrSpec: '3.3V 250mA · Only 4µA idle current · Pin 1: GND · Pin 2: VIN · Pin 3: VOUT',
    commonUse: 'Battery-powered ESP32/sensor nodes where AMS1117 would drain the battery too fast.',
  },
  {
    marking: 'J3Y',
    partNumber: 'S8050',
    mount: 'SMD',
    category: 'NPN Transistor',
    packageName: 'SOT-23',
    pinoutOrSpec: '40V · 500mA · Pin 1: Base, Pin 2: Emitter, Pin 3: Collector',
    commonUse: 'Switching relays, buzzers, and small DC loads from an ESP32/Arduino pin.',
  },
  {
    marking: '2TY',
    partNumber: 'S8550',
    mount: 'SMD',
    category: 'PNP Transistor',
    packageName: 'SOT-23',
    pinoutOrSpec: '40V · 500mA · High-side PNP complement to J3Y (S8050)',
    commonUse: 'High-side load switching and complementary push-pull driver pairs.',
  },
  {
    marking: '1AM',
    partNumber: 'MMBT3904 (2N3904 SMD)',
    mount: 'SMD',
    category: 'NPN Transistor',
    packageName: 'SOT-23',
    pinoutOrSpec: '40V · 200mA · General-purpose NPN signal & LED switch',
    commonUse: 'Logic level shifting, LED drivers, and UART auto-reset circuits.',
  },
  {
    marking: '702 / A702',
    partNumber: '2N7002',
    mount: 'SMD',
    category: 'MOSFET',
    packageName: 'SOT-23',
    pinoutOrSpec: '60V · 115mA N-Channel MOSFET · Logic gate threshold ~2.1V',
    commonUse: 'Bidirectional 3.3V ↔ 5V I2C level shifters between ESP32 and 5V sensors.',
  },
  {
    marking: 'A09T / 3400',
    partNumber: 'AO3400A Power Logic MOSFET',
    mount: 'SMD',
    category: 'MOSFET',
    packageName: 'SOT-23',
    pinoutOrSpec: '30V · 5.7A · Ultra-low RDS(on) at 2.5V–3.3V Gate · 1=Gate · 2=Source · 3=Drain',
    commonUse: 'Driving heavy 5V/12V LED strips or motors cleanly from an ESP32 3.3V GPIO pin.',
  },
  {
    marking: 'SS14',
    partNumber: '1N5819W / SS14',
    mount: 'SMD',
    category: 'Schottky Diode',
    packageName: 'SMA (DO-214AC)',
    pinoutOrSpec: '40V · 1A · Low forward drop (~0.45V) · Band = Cathode (-)',
    commonUse: 'USB reverse-polarity protection on ESP32 & Arduino Nano boards.',
  },
  {
    marking: 'SS34',
    partNumber: '1N5822 / SS34',
    mount: 'SMD',
    category: 'Schottky Diode',
    packageName: 'SMC',
    pinoutOrSpec: '40V · 3A · Low forward drop · Band = Cathode (-)',
    commonUse: 'Buck converter freewheeling diode and high-current 5V power rails.',
  },
  {
    marking: 'M7',
    partNumber: '1N4007 SMD',
    mount: 'SMD',
    category: 'Switching / Rectifier Diode',
    packageName: 'SMA (DO-214AC)',
    pinoutOrSpec: '1000V · 1A Rectifier · Band = Cathode (-)',
    commonUse: 'Relay coil flyback protection & DC barrel jack reverse-voltage blocking.',
  },
  {
    marking: 'T4',
    partNumber: '1N4148W',
    mount: 'SMD',
    category: 'Switching / Rectifier Diode',
    packageName: 'SOD-123',
    pinoutOrSpec: '100V · 150mA Fast switching signal diode',
    commonUse: 'Keypad matrix anti-ghosting diodes and fast signal clamping.',
  },
  {
    marking: 'KL4',
    partNumber: 'BAT54S Dual Series Schottky',
    mount: 'SMD',
    category: 'Schottky Diode',
    packageName: 'SOT-23',
    pinoutOrSpec: '30V · 200mA · Two series Schottky diodes · Pin 1=Anode · Pin 2=Cathode · Pin 3=Midpoint',
    commonUse: 'GPIO ESD/over-voltage clamping to 3.3V rail and compact reverse protection.',
  },
];

export const I2C_DEVICES: I2cDeviceInfo[] = [
  {
    id: 'ssd1306',
    name: 'SSD1306 OLED (0.96" / 1.3")',
    category: 'Display',
    defaultAddress: '0x3C',
    alternateAddresses: ['0x3D'],
    voltage: '3.3V / 5V',
    pinsHint: 'ESP32: SDA GPIO21, SCL GPIO22 · Arduino Uno/Nano: A4 SDA, A5 SCL',
    notes: 'Used in the Weather Station project. Change solder jumper R1/R2 on back for 0x3D.',
  },
  {
    id: 'pcf8574-lcd',
    name: '16×2 / 20×4 LCD I2C Backpack (PCF8574)',
    category: 'Display',
    defaultAddress: '0x27',
    alternateAddresses: ['0x3F', '0x20–0x26'],
    voltage: '5V (3.3V level shift needed)',
    pinsHint: 'Needs 5V VCC for contrast; pull-ups should stay safe for ESP32.',
    notes: 'If 0x27 prints nothing, try 0x3F (PCF8574A chip uses 0x38–0x3F).',
  },
  {
    id: 'bme280',
    name: 'BME280 Temp / Humidity / Pressure',
    category: 'Environment',
    defaultAddress: '0x76',
    alternateAddresses: ['0x77'],
    voltage: '3.3V only',
    pinsHint: 'Tie SDO → GND for 0x76, or SDO → 3.3V for 0x77.',
    notes: 'Main sensor for ESP32 Weather Station. Never wire VCC directly to 5V.',
  },
  {
    id: 'bmp280',
    name: 'BMP280 Temp / Barometer',
    category: 'Environment',
    defaultAddress: '0x76',
    alternateAddresses: ['0x77'],
    voltage: '3.3V only',
    pinsHint: 'Same I2C addresses as BME280 (no humidity reading).',
    notes: 'Chip ID register 0xD0 returns 0x58 (BME280 returns 0x60).',
  },
  {
    id: 'aht20',
    name: 'AHT20 / AHT10 / DHT20 Temp & Humidity',
    category: 'Environment',
    defaultAddress: '0x38',
    alternateAddresses: ['0x39 (AHT10 only)'],
    voltage: '3.3V / 5V',
    pinsHint: 'Fixed address 0x38 on AHT20 & DHT20.',
    notes: 'Very accurate digital humidity/temp replacement for DHT11/DHT22.',
  },
  {
    id: 'sht31',
    name: 'SHT31 / SHT30 Precision Temp & RH',
    category: 'Environment',
    defaultAddress: '0x44',
    alternateAddresses: ['0x45'],
    voltage: '3.3V / 5V',
    pinsHint: 'ADDR pin LOW = 0x44, ADDR pin HIGH = 0x45.',
    notes: 'High-accuracy outdoor weather sensor with built-in heater.',
  },
  {
    id: 'bh1750',
    name: 'BH1750 Digital Light / Lux Sensor',
    category: 'Environment',
    defaultAddress: '0x23',
    alternateAddresses: ['0x5C'],
    voltage: '3.3V / 5V',
    pinsHint: 'ADDR pin LOW/floating = 0x23, ADDR pin HIGH = 0x5C.',
    notes: 'Reads real ambient Lux (0–65,535 lx) for outdoor Weather Station daylight tracking.',
  },
  {
    id: 'mpu6050',
    name: 'MPU6050 6-Axis Gyro + Accelerometer',
    category: 'Motion & Distance',
    defaultAddress: '0x68',
    alternateAddresses: ['0x69'],
    voltage: '3.3V / 5V',
    pinsHint: 'AD0 pin LOW = 0x68, AD0 pin HIGH = 0x69.',
    notes: 'Shares 0x68 with DS3231 RTC—tie AD0 to 3.3V (0x69) if using both!',
    conflictWarning: 'Conflicts with DS3231 / DS1307 at 0x68 unless AD0 = HIGH (0x69).',
  },
  {
    id: 'vl53l0x',
    name: 'VL53L0X Laser Distance (ToF)',
    category: 'Motion & Distance',
    defaultAddress: '0x29',
    alternateAddresses: ['Software-assignable via XSHUT'],
    voltage: '3.3V / 5V',
    pinsHint: 'Use XSHUT pin to disable sensors when assigning multiple addresses.',
    notes: 'Measures 3 cm to 200 cm accurately with an invisible IR laser.',
  },
  {
    id: 'qmc5883l',
    name: 'HMC5883L / QMC5883L 3-Axis Compass',
    category: 'Motion & Distance',
    defaultAddress: '0x1E (HMC) / 0x0D (QMC)',
    alternateAddresses: ['Fixed'],
    voltage: '3.3V / 5V',
    pinsHint: 'Most clone GY-271 boards use QMC5883L at 0x0D instead of 0x1E.',
    notes: 'Run I2C scanner first to see if your board reports 0x0D or 0x1E.',
  },
  {
    id: 'ads1115',
    name: 'ADS1115 16-Bit 4-Channel ADC',
    category: 'ADC & Power',
    defaultAddress: '0x48',
    alternateAddresses: ['0x49', '0x4A', '0x4B'],
    voltage: '3.3V / 5V',
    pinsHint: 'ADDR → GND: 0x48 · VDD: 0x49 · SDA: 0x4A · SCL: 0x4B',
    notes: 'Great for reading analog sensors accurately on ESP32 without ADC non-linearity.',
  },
  {
    id: 'ina219',
    name: 'INA219 DC Current & Voltage Sensor',
    category: 'ADC & Power',
    defaultAddress: '0x40',
    alternateAddresses: ['0x41', '0x44', '0x45'],
    voltage: '3.3V / 5V',
    pinsHint: 'Solder jumpers A0 & A1 select 0x40–0x45 (16 addresses total).',
    notes: 'Reads bus voltage up to 26V and high-side current/watts directly over I2C.',
    conflictWarning: 'Default 0x40 matches PCA9685 PWM driver—jump A0 on one board to 0x41.',
  },
  {
    id: 'pca9685',
    name: 'PCA9685 16-Channel PWM / Servo Driver',
    category: 'ADC & Power',
    defaultAddress: '0x40',
    alternateAddresses: ['0x41–0x7F'],
    voltage: '3.3V / 5V',
    pinsHint: '6 address jumpers (A0–A5) let you chain up to 62 boards.',
    notes: 'Drives 16 servos or LED channels using only 2 ESP32 I2C pins.',
    conflictWarning: '0x40 conflicts with INA219 default—change A0 jumper if used together.',
  },
  {
    id: 'ds3231',
    name: 'DS3231 Precision Real-Time Clock (RTC)',
    category: 'GPIO, Clock & Memory',
    defaultAddress: '0x68',
    alternateAddresses: ['0x57 (Onboard AT24C32 EEPROM)'],
    voltage: '3.3V / 5V',
    pinsHint: 'Module usually responds at BOTH 0x68 (clock) and 0x57 (EEPROM).',
    notes: 'Keeps time with coin cell battery even when ESP32 loses Wi-Fi/power.',
    conflictWarning: 'Conflicts with MPU6050 at 0x68 unless MPU6050 AD0 is set HIGH (0x69).',
  },
  {
    id: 'mcp23017',
    name: 'MCP23017 16-Bit GPIO Expander',
    category: 'GPIO, Clock & Memory',
    defaultAddress: '0x20',
    alternateAddresses: ['0x21–0x27'],
    voltage: '3.3V / 5V',
    pinsHint: 'A0, A1, A2 pins select 0x20–0x27 (up to 128 extra GPIOs on 2 wires).',
    notes: 'Ideal for adding extra buttons, keypads, or LEDs via I2C.',
  },
  {
    id: 'tcs34725',
    name: 'TCS34725 RGB Color Sensor',
    category: 'Motion & Distance',
    defaultAddress: '0x29',
    alternateAddresses: ['Fixed'],
    voltage: '3.3V / 5V',
    pinsHint: 'Fixed 0x29; includes onboard white LED for color illumination.',
    notes: 'Reads Red, Green, Blue, and Clear light channels.',
    conflictWarning: 'Shares 0x29 with VL53L0X laser sensor.',
  },
  {
    id: 'max30102',
    name: 'MAX30102 Pulse Oximeter / Heart Rate',
    category: 'Motion & Distance',
    defaultAddress: '0x57',
    alternateAddresses: ['Fixed'],
    voltage: '3.3V only',
    pinsHint: 'Fixed 0x57. Pull-ups on many purple breakout boards require 3.3V.',
    notes: 'Shares 0x57 with the EEPROM chip on DS3231 RTC modules.',
  },
];

export const ARDUINO_I2C_SCANNER_SKETCH = `#include <Wire.h>

void setup() {
  Serial.begin(115200);
  // ESP32 default I2C pins: SDA = 21, SCL = 22
  // For Arduino Uno / Nano, change next line to: Wire.begin();
  Wire.begin(21, 22);
  Serial.println("\\nScanning I2C bus...");
}

void loop() {
  byte found = 0;
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print("Found I2C device at 0x");
      if (addr < 16) Serial.print("0");
      Serial.println(addr, HEX);
      found++;
    }
  }
  if (found == 0) Serial.println("No I2C devices found — check SDA/SCL & 3.3V/GND.");
  delay(3000);
}`;
