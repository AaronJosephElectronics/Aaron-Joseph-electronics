export type RegulationMode = 'OFF' | 'CV' | 'CC' | 'OCP';
export type EditField = 'voltage' | 'current';

export interface LoadProfile {
  id: string;
  label: string;
  resistanceOhms: number | null; // null represents Open Circuit
  description: string;
}

export interface VoltagePreset {
  id: string;
  label: string;
  voltage: number;
  currentLimit: number;
}

export interface SupplyTelemetry {
  setVoltage: number;
  currentLimit: number;
  actualVoltage: number;
  actualCurrent: number;
  powerWatts: number;
  mode: RegulationMode;
  efficiencyPercent: number;
  temperatureC: number;
}

export interface BlePacket {
  hex: string;
  byteCount: number;
  characteristicUuid: string;
  serviceUuid: string;
  summary: string;
}

export interface ReservationInput {
  fullName: string;
  email: string;
  application: string;
  quantity: number;
}

export interface ReservationValidationResult {
  valid: boolean;
  errors: {
    fullName?: string;
    email?: string;
    quantity?: string;
  };
}

export const MIN_VOLTAGE = 0.5;
export const MAX_VOLTAGE = 30.0;
export const MIN_CURRENT = 0.05;
export const MAX_CURRENT = 5.0;

export const LOAD_PROFILES: LoadProfile[] = [
  {
    id: 'open',
    label: 'Open Circuit',
    resistanceOhms: null,
    description: 'No external load connected across banana terminals',
  },
  {
    id: 'bench-10',
    label: '10 Ω Bench Load',
    resistanceOhms: 10,
    description: 'Standard resistive test fixture (1.2 A at 12.0 V)',
  },
  {
    id: 'motor-4_7',
    label: '4.7 Ω Motor Load',
    resistanceOhms: 4.7,
    description: 'High-draw DC actuator / microcontroller power rail',
  },
  {
    id: 'short-1_2',
    label: '1.2 Ω Over-Current Test',
    resistanceOhms: 1.2,
    description: 'Low-impedance load triggering Constant Current (CC) protection',
  },
];

export const VOLTAGE_PRESETS: VoltagePreset[] = [
  { id: 'v3_3', label: '3.3 V Logic', voltage: 3.3, currentLimit: 1.5 },
  { id: 'v5_0', label: '5.0 V USB', voltage: 5.0, currentLimit: 2.5 },
  { id: 'v12_0', label: '12.0 V Rail', voltage: 12.0, currentLimit: 3.0 },
  { id: 'v24_0', label: '24.0 V Industrial', voltage: 24.0, currentLimit: 3.0 },
];

export function clampVoltage(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(MAX_VOLTAGE, Math.max(MIN_VOLTAGE, rounded));
}

export function clampCurrent(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(MAX_CURRENT, Math.max(MIN_CURRENT, rounded));
}

export function appendKeypadDigit(buffer: string, digit: string): string {
  if (!/^[0-9]$/.test(digit)) {
    return buffer;
  }
  if (buffer === '0') {
    return digit;
  }
  if (buffer.includes('.')) {
    const [, decimals] = buffer.split('.');
    if (decimals.length >= 2) {
      return buffer;
    }
  } else if (buffer.length >= 2) {
    return buffer;
  }
  return buffer + digit;
}

export function appendKeypadDecimal(buffer: string): string {
  if (buffer.includes('.')) {
    return buffer;
  }
  if (buffer.length === 0) {
    return '0.';
  }
  return buffer + '.';
}

export function backspaceKeypadBuffer(buffer: string): string {
  if (buffer.length <= 1) {
    return '';
  }
  return buffer.slice(0, -1);
}

export function commitKeypadEntry(
  buffer: string,
  field: EditField,
  fallbackValue: number
): number {
  const parsed = Number.parseFloat(buffer);
  if (!Number.isFinite(parsed)) {
    return fallbackValue;
  }
  return field === 'voltage' ? clampVoltage(parsed) : clampCurrent(parsed);
}

export function calculateSupplyTelemetry(params: {
  setVoltage: number;
  currentLimit: number;
  outputEnabled: boolean;
  loadOhms: number | null;
  ocpEnabled?: boolean;
}): SupplyTelemetry {
  const setVoltage = clampVoltage(params.setVoltage);
  const currentLimit = clampCurrent(params.currentLimit);

  if (!params.outputEnabled) {
    return {
      setVoltage,
      currentLimit,
      actualVoltage: 0,
      actualCurrent: 0,
      powerWatts: 0,
      mode: 'OFF',
      efficiencyPercent: 0,
      temperatureC: 31.4,
    };
  }

  if (params.loadOhms === null || params.loadOhms <= 0) {
    return {
      setVoltage,
      currentLimit,
      actualVoltage: setVoltage,
      actualCurrent: 0,
      powerWatts: 0,
      mode: 'CV',
      efficiencyPercent: 94.2,
      temperatureC: 33.8,
    };
  }

  const demandedCurrent = setVoltage / params.loadOhms;

  if (params.ocpEnabled && demandedCurrent > currentLimit * 1.35) {
    return {
      setVoltage,
      currentLimit,
      actualVoltage: 0,
      actualCurrent: 0,
      powerWatts: 0,
      mode: 'OCP',
      efficiencyPercent: 0,
      temperatureC: 35.0,
    };
  }

  if (demandedCurrent > currentLimit) {
    const actualCurrent = currentLimit;
    const actualVoltage = Math.round(actualCurrent * params.loadOhms * 100) / 100;
    const powerWatts = Math.round(actualVoltage * actualCurrent * 100) / 100;
    return {
      setVoltage,
      currentLimit,
      actualVoltage,
      actualCurrent,
      powerWatts,
      mode: 'CC',
      efficiencyPercent: Math.round((89.5 + Math.min(4.5, actualVoltage / 8)) * 10) / 10,
      temperatureC: Math.round((34.5 + powerWatts * 0.18) * 10) / 10,
    };
  }

  const actualCurrent = Math.round(demandedCurrent * 100) / 100;
  const powerWatts = Math.round(setVoltage * actualCurrent * 100) / 100;

  return {
    setVoltage,
    currentLimit,
    actualVoltage: setVoltage,
    actualCurrent,
    powerWatts,
    mode: 'CV',
    efficiencyPercent: Math.round((91.2 + Math.min(4.8, powerWatts * 0.05)) * 10) / 10,
    temperatureC: Math.round((33.8 + powerWatts * 0.16) * 10) / 10,
  };
}

export function encodeBleTelemetryPacket(telemetry: SupplyTelemetry): BlePacket {
  // Compact 8-byte ESP32 BLE GATT Notify payload:
  // [0xA7 header] [mode byte] [V_mV hi, lo] [I_mA hi, lo] [temp*10 hi, lo]
  const modeCode =
    telemetry.mode === 'OFF' ? 0x00 : telemetry.mode === 'CV' ? 0x01 : telemetry.mode === 'CC' ? 0x02 : 0x03;
  const vMv = Math.round(telemetry.actualVoltage * 1000);
  const iMa = Math.round(telemetry.actualCurrent * 1000);
  const tempDeci = Math.round(telemetry.temperatureC * 10);

  const bytes = [
    0xa7,
    modeCode,
    (vMv >> 8) & 0xff,
    vMv & 0xff,
    (iMa >> 8) & 0xff,
    iMa & 0xff,
    (tempDeci >> 8) & 0xff,
    tempDeci & 0xff,
  ];

  const hex = bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

  return {
    hex,
    byteCount: bytes.length,
    serviceUuid: '4FAFC201-1FB5-459E-8FCC-C5C9C331914B',
    characteristicUuid: 'BEB5483E-36E1-4688-B7F5-EA07361B26A8',
    summary: `${telemetry.actualVoltage.toFixed(2)}V · ${telemetry.actualCurrent.toFixed(2)}A · ${telemetry.mode}`,
  };
}

export function validateReservationForm(input: ReservationInput): ReservationValidationResult {
  const errors: ReservationValidationResult['errors'] = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name or lab name.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailPattern.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 50) {
    errors.quantity = 'Quantity must be between 1 and 50 units.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
