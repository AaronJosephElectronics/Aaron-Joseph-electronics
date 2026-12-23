import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FolderDown,
  HardDrive,
  Loader2,
  LogOut,
  Terminal,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DriveAuthExpiredError,
  initDriveAuth,
  signInForGoogleDrive,
  signOutGoogleDrive,
  uploadTextFileToDrive,
} from '../utils/googleDrive';

type BoardId = 'esp32-wroom' | 'nodemcu-32s' | 'arduino-nano' | 'arduino-r3';

interface BoardCompilerProfile {
  id: BoardId;
  name: string;
  shortName: string;
  chip: string;
  logicVoltage: string;
  fqbn: string;
  altFqbnNote?: string;
  corePackage: string;
  boardManagerUrl: string;
  uploadBaud: string;
  defaultPortWin: string;
  defaultPortUnix: string;
  officialUrl: string;
  officialLabel: string;
  starterFilename: string;
  starterCode: string;
}

const BOARD_COMPILERS: BoardCompilerProfile[] = [
  {
    id: 'esp32-wroom',
    name: 'ESP32 WROOM',
    shortName: 'ESP32 WROOM',
    chip: 'ESP32-WROOM-32 (Dual-core 240 MHz)',
    logicVoltage: '3.3 V',
    fqbn: 'esp32:esp32:esp32',
    corePackage: 'esp32:esp32',
    boardManagerUrl: 'https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json',
    uploadBaud: '921600 (or 115200)',
    defaultPortWin: 'COM3',
    defaultPortUnix: '/dev/ttyUSB0',
    officialUrl: 'https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html',
    officialLabel: 'Espressif Arduino-ESP32 Core',
    starterFilename: 'esp32_wroom_blink',
    starterCode: `const int LED_PIN = 2; // Built-in LED on most ESP32-WROOM dev boards

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("ESP32 WROOM READY");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`,
  },
  {
    id: 'nodemcu-32s',
    name: 'NodeMCU-32S',
    shortName: 'NodeMCU-32S',
    chip: 'ESP32 (Dual-core 240 MHz, Wi-Fi + BLE)',
    logicVoltage: '3.3 V',
    fqbn: 'esp32:esp32:nodemcu-32s',
    corePackage: 'esp32:esp32',
    boardManagerUrl: 'https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json',
    uploadBaud: '921600 (or 115200)',
    defaultPortWin: 'COM4',
    defaultPortUnix: '/dev/ttyUSB0',
    officialUrl: 'https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html',
    officialLabel: 'Espressif Arduino-ESP32 Core',
    starterFilename: 'nodemcu32s_blink',
    starterCode: `const int LED_PIN = 2; // Built-in LED on NodeMCU-32S

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("NODEMCU-32S READY");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`,
  },
  {
    id: 'arduino-nano',
    name: 'Arduino Nano',
    shortName: 'Arduino Nano',
    chip: 'ATmega328P (16 MHz)',
    logicVoltage: '5 V',
    fqbn: 'arduino:avr:nano',
    altFqbnNote: 'Older clone boards often need: arduino:avr:nano:cpu=atmega328old',
    corePackage: 'arduino:avr',
    boardManagerUrl: 'Built into Arduino CLI / IDE (arduino:avr)',
    uploadBaud: '115200 (57600 old bootloader)',
    defaultPortWin: 'COM5',
    defaultPortUnix: '/dev/ttyUSB0',
    officialUrl: 'https://docs.arduino.cc/hardware/nano/',
    officialLabel: 'Arduino Nano Docs & AVR Core',
    starterFilename: 'arduino_nano_blink',
    starterCode: `const int LED_PIN = 13; // Built-in LED on Arduino Nano

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("ARDUINO NANO READY");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`,
  },
  {
    id: 'arduino-r3',
    name: 'Arduino Uno R3',
    shortName: 'Arduino R3',
    chip: 'ATmega328P (16 MHz)',
    logicVoltage: '5 V',
    fqbn: 'arduino:avr:uno',
    corePackage: 'arduino:avr',
    boardManagerUrl: 'Built into Arduino CLI / IDE (arduino:avr)',
    uploadBaud: '115200',
    defaultPortWin: 'COM6',
    defaultPortUnix: '/dev/ttyACM0',
    officialUrl: 'https://docs.arduino.cc/hardware/uno-rev3/',
    officialLabel: 'Arduino Uno R3 Docs & AVR Core',
    starterFilename: 'arduino_r3_blink',
    starterCode: `const int LED_PIN = 13; // Built-in LED on Arduino Uno R3

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("ARDUINO UNO R3 READY");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`,
  },
];

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function saveToFileManager(filename: string, content: string): Promise<string> {
  const win = window as SaveFilePickerWindow;
  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Compiler & Sketch File',
            accept: { 'text/plain': ['.ino', '.bat', '.sh', '.txt'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return `Saved ${filename} to your chosen folder.`;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'Save cancelled.';
      }
      // Fall back to standard download if picker is blocked or unavailable in mobile mode
    }
  }
  triggerDownload(filename, content);
  return `Downloaded ${filename} to your File Manager (Downloads folder).`;
}

const GoogleIcon: React.FC = () => (
  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export const CompilersSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState<BoardId>('esp32-wroom');
  const [port, setPort] = useState<string>('COM3');
  const [sketchByBoard, setSketchByBoard] = useState<Record<BoardId, string>>(() => ({
    'esp32-wroom': BOARD_COMPILERS[0].starterCode,
    'nodemcu-32s': BOARD_COMPILERS[1].starterCode,
    'arduino-nano': BOARD_COMPILERS[2].starterCode,
    'arduino-r3': BOARD_COMPILERS[3].starterCode,
  }));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [saveStatusTone, setSaveStatusTone] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [lastDriveLink, setLastDriveLink] = useState<string | null>(null);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [drivePhase, setDrivePhase] = useState<'idle' | 'connecting' | 'uploading' | 'error'>('idle');
  const [fileBusyKey, setFileBusyKey] = useState<string | null>(null);

  const hasDirectPicker =
    typeof window !== 'undefined' &&
    typeof (window as SaveFilePickerWindow).showSaveFilePicker === 'function';
  const driveConnected = Boolean(driveUser && driveToken);
  const driveBusy = drivePhase === 'connecting' || drivePhase === 'uploading';
  const anyFileBusy = Boolean(fileBusyKey);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
      },
      () => {
        setDriveUser(null);
        setDriveToken(null);
      }
    );
    return unsubscribe;
  }, []);

  const board = useMemo(
    () => BOARD_COMPILERS.find((b) => b.id === selectedId) ?? BOARD_COMPILERS[0],
    [selectedId]
  );

  const handleSelectBoard = (next: BoardCompilerProfile) => {
    setSelectedId(next.id);
    setPort(next.defaultPortWin);
  };

  const sketchFolder = board.starterFilename;
  const isCustomCoreUrl = board.boardManagerUrl.startsWith('https://');

  const installCmd = isCustomCoreUrl
    ? `arduino-cli core update-index --additional-urls ${board.boardManagerUrl}\narduino-cli core install ${board.corePackage} --additional-urls ${board.boardManagerUrl}`
    : `arduino-cli core update-index\narduino-cli core install ${board.corePackage}`;

  const compileCmd = `arduino-cli compile --fqbn ${board.fqbn} ./${sketchFolder}`;
  const uploadCmd = `arduino-cli upload -p ${port.trim() || board.defaultPortWin} --fqbn ${board.fqbn} ./${sketchFolder}`;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const buildBatContent = () => `@echo off
echo === ${board.name} Compiler & Uploader ===
echo Using FQBN: ${board.fqbn}
echo Using Port: ${port.trim() || board.defaultPortWin}
${isCustomCoreUrl ? `arduino-cli core update-index --additional-urls ${board.boardManagerUrl}\narduino-cli core install ${board.corePackage} --additional-urls ${board.boardManagerUrl}` : `arduino-cli core update-index\narduino-cli core install ${board.corePackage}`}
arduino-cli compile --fqbn ${board.fqbn} "%~dp0${sketchFolder}"
if errorlevel 1 (
  echo Compile failed. Check your code above.
  pause
  exit /b 1
)
arduino-cli upload -p ${port.trim() || board.defaultPortWin} --fqbn ${board.fqbn} "%~dp0${sketchFolder}"
pause
`;

  const buildShContent = () => {
    const unixPort = port.trim().startsWith('/') ? port.trim() : board.defaultPortUnix;
    return `#!/usr/bin/env bash
set -e
echo "=== ${board.name} Compiler & Uploader ==="
echo "FQBN: ${board.fqbn}"
echo "Port: ${unixPort}"
${isCustomCoreUrl ? `arduino-cli core update-index --additional-urls "${board.boardManagerUrl}"\narduino-cli core install ${board.corePackage} --additional-urls "${board.boardManagerUrl}"` : `arduino-cli core update-index\narduino-cli core install ${board.corePackage}`}
arduino-cli compile --fqbn ${board.fqbn} "./${sketchFolder}"
arduino-cli upload -p "${unixPort}" --fqbn ${board.fqbn} "./${sketchFolder}"
`;
  };

  const handleDriveSignIn = async (): Promise<string | null> => {
    setDrivePhase('connecting');
    setSaveStatusTone('loading');
    setSaveStatus('Waiting for Google sign-in...');
    setLastDriveLink(null);
    try {
      const { user, accessToken } = await signInForGoogleDrive();
      setDriveUser(user);
      setDriveToken(accessToken);
      setDrivePhase('idle');
      setSaveStatusTone('success');
      setSaveStatus(`Connected Google Drive as ${user.email || user.displayName || 'your account'}.`);
      return accessToken;
    } catch {
      setDrivePhase('error');
      setSaveStatusTone('error');
      setSaveStatus('Google sign-in was cancelled or blocked. Allow pop-ups and try again.');
      return null;
    }
  };

  const handleDriveSignOut = async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveToken(null);
    setDrivePhase('idle');
    setLastDriveLink(null);
    setSaveStatusTone('idle');
    setSaveStatus('Disconnected Google Drive.');
  };

  const uploadToGoogleDrive = async (filename: string, content: string) => {
    setLastDriveLink(null);
    let token = driveToken;
    if (!token) {
      token = await handleDriveSignIn();
      if (!token) return;
    }
    setDrivePhase('uploading');
    setSaveStatusTone('loading');
    setSaveStatus(`Uploading ${filename} to Google Drive...`);
    try {
      const uploaded = await uploadTextFileToDrive(filename, content, token);
      setDrivePhase('idle');
      setSaveStatusTone('success');
      setSaveStatus(`Saved ${uploaded.name} to your Google Drive.`);
      if (uploaded.webViewLink) setLastDriveLink(uploaded.webViewLink);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setDriveUser(null);
        setDriveToken(null);
        setDrivePhase('error');
        setSaveStatusTone('error');
        setSaveStatus(err.message);
      } else {
        const msg = err instanceof Error ? err.message : 'Google Drive upload failed.';
        setDrivePhase('error');
        setSaveStatusTone('error');
        setSaveStatus(msg);
      }
    }
  };

  const runFileSave = async (key: string, filename: string, content: string) => {
    setLastDriveLink(null);
    setFileBusyKey(key);
    setSaveStatusTone('loading');
    setSaveStatus(`Saving ${filename}...`);
    try {
      const msg = await saveToFileManager(filename, content);
      setSaveStatusTone(msg === 'Save cancelled.' ? 'idle' : 'success');
      setSaveStatus(msg);
    } finally {
      setFileBusyKey(null);
    }
  };

  const handleSaveBat = async () => {
    await runFileSave('bat', `compile-${board.id}.bat`, buildBatContent());
  };

  const handleSaveSh = async () => {
    await runFileSave('sh', `compile-${board.id}.sh`, buildShContent());
  };

  const handleSaveSketch = async () => {
    await runFileSave('sketch', `${board.starterFilename}.ino`, sketchByBoard[board.id]);
  };

  const buildPackText = () =>
    [
      `# ${board.name} Compiler Pack`,
      `FQBN: ${board.fqbn}`,
      `Board Manager URL: ${board.boardManagerUrl}`,
      ``,
      `## Install Core`,
      installCmd,
      ``,
      `## Compile`,
      compileCmd,
      ``,
      `## Upload`,
      uploadCmd,
      ``,
      `## Sketch (${board.starterFilename}.ino)`,
      sketchByBoard[board.id],
    ].join('\n');

  const handleSaveSketchToDrive = async () => {
    await uploadToGoogleDrive(`${board.starterFilename}.ino`, sketchByBoard[board.id]);
  };

  const handleSavePackToDrive = async () => {
    await uploadToGoogleDrive(`${board.id}-compiler-pack.txt`, buildPackText());
  };

  const handleSavePackToFileManager = async () => {
    await runFileSave('pack', `${board.id}-compiler-pack.txt`, buildPackText());
  };

  return (
    <section id="compilers" className="py-16 lg:py-20 bg-breadboard-grid border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              Board <strong className="font-bold">Compilers</strong>
            </h2>
            <p className="text-base text-slate-600 mt-2 max-w-2xl">
              Zero-server compiler packs and ready-to-run build scripts for ESP32 WROOM, NodeMCU-32S, Arduino Nano, and Arduino Uno R3.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Live Google Drive Status Badge */}
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                drivePhase === 'connecting' || drivePhase === 'uploading'
                  ? 'bg-[#F0F9FF] border-[#075985]/30 text-[#075985]'
                  : driveConnected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : drivePhase === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-white border-slate-300 text-slate-600'
              }`}
            >
              {driveBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full ${
                    driveConnected
                      ? 'bg-emerald-500'
                      : drivePhase === 'error'
                        ? 'bg-rose-500'
                        : 'bg-slate-400'
                  }`}
                />
              )}
              <span>
                {drivePhase === 'connecting'
                  ? 'Drive: Connecting...'
                  : drivePhase === 'uploading'
                    ? 'Drive: Uploading...'
                    : driveConnected
                      ? 'Drive: Connected'
                      : drivePhase === 'error'
                        ? 'Drive: Retry'
                        : 'Drive: Not connected'}
              </span>
            </span>

            {/* Live File Manager Status Badge */}
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                anyFileBusy
                  ? 'bg-[#F0F9FF] border-[#075985]/30 text-[#075985]'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {anyFileBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
              )}
              <span>
                {anyFileBusy
                  ? 'File Manager: Saving...'
                  : hasDirectPicker
                    ? 'File Manager: Folder Picker'
                    : 'File Manager: Downloads'}
              </span>
            </span>

            <a
              href="https://arduino.github.io/arduino-cli/latest/installation/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Download Arduino CLI</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* 4 Board Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BOARD_COMPILERS.map((item) => {
            const active = item.id === board.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectBoard(item)}
                className={`text-left p-5 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#F0F9FF] border-[#075985]'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                    <Cpu className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-slate-500">{item.logicVoltage}</span>
                </div>
                <h3 className="text-base font-bold text-[#1F2328]">{item.name}</h3>
                <p className="text-xs text-slate-600 mt-1">{item.chip}</p>
              </button>
            );
          })}
        </div>

        {/* Selected Board Compiler Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Specs, Install Links, Helper Scripts */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="text-xl font-bold text-[#1F2328]">{board.name}</h3>
              <p className="text-xs text-slate-600 mt-1">{board.chip}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F4F5F6] border border-slate-200">
                <p className="text-slate-500">Logic Level</p>
                <p className="font-semibold text-[#1F2328] mt-0.5">{board.logicVoltage}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F4F5F6] border border-slate-200">
                <p className="text-slate-500">Upload Baud</p>
                <p className="font-semibold text-[#1F2328] mt-0.5">{board.uploadBaud}</p>
              </div>
              <div className="col-span-2 p-3 rounded-lg bg-[#F4F5F6] border border-slate-200">
                <p className="text-slate-500">Board FQBN</p>
                <p className="font-semibold text-[#1F2328] mt-0.5 break-all">{board.fqbn}</p>
                {board.altFqbnNote && (
                  <p className="text-slate-600 mt-1">{board.altFqbnNote}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="compiler-port-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                USB Serial Port (for Upload Command)
              </label>
              <input
                id="compiler-port-input"
                type="text"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder={`${board.defaultPortWin} or ${board.defaultPortUnix}`}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">Save to File Manager or Google Drive</p>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded border ${
                    hasDirectPicker
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${hasDirectPicker ? 'bg-emerald-500' : 'bg-[#075985]'}`} />
                  <span>{hasDirectPicker ? 'Folder Picker Ready' : 'Downloads Ready'}</span>
                </span>
              </div>

              {/* Google Drive account bar with live status badge */}
              <div className="p-3 rounded-lg bg-[#F0F9FF] border border-[#075985]/20 flex flex-wrap items-center justify-between gap-2">
                {driveConnected ? (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      {drivePhase === 'uploading' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                      <span className="text-xs text-[#1F2328] truncate max-w-[190px]">
                        {drivePhase === 'uploading' ? 'Uploading to ' : 'Connected: '}
                        <strong>{driveUser?.email || driveUser?.displayName || 'Google Drive'}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDriveSignOut()}
                      disabled={driveBusy}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#1F2328] disabled:opacity-50"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleDriveSignIn()}
                    disabled={driveBusy}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors disabled:opacity-60"
                  >
                    {drivePhase === 'connecting' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#075985]" aria-hidden="true" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span>
                      {drivePhase === 'connecting' ? 'Connecting to Google Drive...' : 'Sign in with Google for Drive'}
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSaveBat()}
                  disabled={anyFileBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {fileBusyKey === 'bat' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{fileBusyKey === 'bat' ? 'Saving...' : 'Windows .bat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveSh()}
                  disabled={anyFileBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {fileBusyKey === 'sh' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{fileBusyKey === 'sh' ? 'Saving...' : 'Linux/Mac .sh'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSavePackToFileManager()}
                  disabled={anyFileBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#1F2328] bg-[#F4F5F6] hover:bg-slate-200 border border-slate-300 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {fileBusyKey === 'pack' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
                  ) : (
                    <FolderDown className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                  )}
                  <span>{fileBusyKey === 'pack' ? 'Saving...' : 'Save to File Manager'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePackToDrive()}
                  disabled={driveBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/30 rounded-lg transition-colors disabled:opacity-60"
                >
                  {driveBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span>{drivePhase === 'uploading' ? 'Uploading...' : drivePhase === 'connecting' ? 'Connecting...' : 'Save Pack to Drive'}</span>
                </button>
              </div>

              {saveStatus && (
                <div
                  className={`text-xs rounded-lg px-3 py-2.5 space-y-1.5 border ${
                    saveStatusTone === 'error'
                      ? 'text-rose-800 bg-rose-50 border-rose-200'
                      : saveStatusTone === 'success'
                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        : 'text-[#075985] bg-[#F0F9FF] border-[#075985]/20'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {saveStatusTone === 'loading' && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin mt-0.5 shrink-0" aria-hidden="true" />
                    )}
                    {saveStatusTone === 'success' && (
                      <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    )}
                    {saveStatusTone === 'error' && (
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
                    )}
                    <p>{saveStatus}</p>
                  </div>
                  {saveStatusTone === 'loading' && (
                    <div className="w-full h-1 rounded-full bg-sky-200/70 overflow-hidden">
                      <div className="h-full w-2/3 bg-[#075985] rounded-full animate-pulse" />
                    </div>
                  )}
                  {lastDriveLink && (
                    <a
                      href={lastDriveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline hover:text-emerald-900"
                    >
                      <span>Open file in Google Drive</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-500 leading-relaxed">
                <strong>File Manager</strong> saves directly to your phone folder (or Downloads in Desktop Mode). <strong>Google Drive</strong> uploads the file straight into your Drive account.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-3 text-xs">
              <a
                href={board.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#075985] hover:text-[#0C4A6E]"
              >
                <span>{board.officialLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              {isCustomCoreUrl && (
                <button
                  type="button"
                  onClick={() => void handleCopy('url', board.boardManagerUrl)}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#1F2328]"
                >
                  {copiedKey === 'url' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'url' ? 'Copied JSON URL' : 'Copy Board Manager URL'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Commands + Sketch Editor & .ino Download */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                <h4 className="text-sm font-bold text-[#1F2328]">Exact CLI Commands</h4>
              </div>

              {[
                { key: 'install', label: '1. Install Board Compiler Core (one time)', cmd: installCmd },
                { key: 'compile', label: '2. Compile Sketch', cmd: compileCmd },
                { key: 'upload', label: '3. Upload to Board', cmd: uploadCmd },
              ].map((row) => (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">{row.label}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(row.key, row.cmd)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#075985] hover:text-[#0C4A6E]"
                    >
                      {copiedKey === row.key ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === row.key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#1F2328] text-slate-100 text-xs overflow-x-auto leading-relaxed">
                    <code>{row.cmd}</code>
                  </pre>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2328]">Starter Sketch ({board.starterFilename}.ino)</h4>
                  <p className="text-xs text-slate-500">Edit right here and download into a folder named {board.starterFilename}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('sketch', sketchByBoard[board.id])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg"
                  >
                    {copiedKey === 'sketch' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'sketch' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveSketchToDrive()}
                    disabled={driveBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/30 rounded-lg transition-colors disabled:opacity-60"
                  >
                    {driveBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span>{drivePhase === 'uploading' ? 'Uploading...' : drivePhase === 'connecting' ? 'Connecting...' : 'Google Drive'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveSketch()}
                    disabled={anyFileBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {fileBusyKey === 'sketch' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FolderDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{fileBusyKey === 'sketch' ? 'Saving...' : 'File Manager'}</span>
                  </button>
                </div>
              </div>

              <textarea
                aria-label={`${board.name} starter sketch editor`}
                value={sketchByBoard[board.id]}
                onChange={(e) =>
                  setSketchByBoard((prev) => ({
                    ...prev,
                    [board.id]: e.target.value,
                  }))
                }
                rows={10}
                spellCheck={false}
                className="w-full p-4 bg-[#1F2328] text-slate-100 text-xs font-mono leading-relaxed focus:outline-none resize-y"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
