import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Flame,
  FolderOpen,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
  Upload,
  Usb,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';
import { LightCodeEditor } from './LightCodeEditor';
import { MicropythonFirmwareGuide } from './MicropythonFirmwareGuide';
import { useSerialHub } from '../context/SerialHubContext';
import {
  ARDUINO_PRESETS,
  convertArduinoToMicropython,
  DEFAULT_ST7735_PINS,
} from '../utils/arduinoToMicropython';
import {
  IDE_BOARDS,
  IdeBoardId,
  SketchVerifyReport,
  verifyArduinoSketch,
} from '../utils/arduinoSketchChecker';
import {
  flashEsp32FirmwareBins,
  FlashFileEntry,
  verifyEspBinSignature,
} from '../utils/espWebFlasher';
import { sendMicropythonControlCommand, uploadMicropythonMainPy } from '../utils/micropythonRepl';
import {
  inspectTextPayloadSecurity,
  redactSecretsInCode,
  sanitizeSerialText,
  sanitizeSketchFilename,
  scanCodeForSecretsAndHazards,
} from '../utils/sketchSecurityGuard';
import {
  uploadBinViaHttpOta,
  uploadMicropythonViaWebReplOta,
  validateOtaTargetUrl,
} from '../utils/wifiOtaUploader';
import { CloudCompilePanel } from './CloudCompilePanel';
import { UsbTroublePanel } from './UsbTroublePanel';
import {
  buildAiErrorReport,
  CloudCompileStep,
  CompiledBinRecord,
  downloadCloudCompileBinary,
  getCloudCompileConfig,
  isCloudCompileBoardSupported,
  parseCompilerErrors,
  ParsedCodeIssue,
  pollCloudCompileStatus,
  startCloudCompile,
} from '../utils/cloudCompileClient';

interface SavedSketch {
  id: string;
  name: string;
  board: IdeBoardId;
  code: string;
  updatedAt: string;
}

type CodeAppViewMode = 'ide' | 'mpython' | 'flasher';
type ConsolePaneTab = 'output' | 'serial';

const SKETCHES_STORAGE_KEY = 'aje_st_joseph_code_sketches_v1';
const ACTIVE_SKETCH_STORAGE_KEY = 'aje_st_joseph_code_active_id_v1';
const MAX_INO_BYTES = 512 * 1024; // 512 KB text sketch limit for safety
const MAX_JSON_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB backup limit
const MAX_BIN_BYTES = 16 * 1024 * 1024; // 16 MB firmware cap
const VALID_BOARD_IDS = new Set<IdeBoardId>(['esp32', 'esp32s3', 'esp32c3', 'uno', 'pico']);

const getPresetCode = (id: string, fallback = ''): string =>
  ARDUINO_PRESETS.find((p) => p.id === id)?.code ?? fallback;

const SAFE_SNIPPETS: Array<{ id: string; label: string; code: string }> = [
  {
    id: 'blink',
    label: 'Safe LED Blink (GPIO 2 · LED ON / OFF)',
    code: `// Safe built-in LED blink (prints LED ON / LED OFF to Serial Monitor)
const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  delay(200);
  Serial.println("ESP32 Blink Ready!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED ON");
  delay(500);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED OFF");
  delay(500);
}`,
  },
  {
    id: 'tft_test',
    label: 'ST7735 1.8" TFT Test (CS 4, DC 16, RST 17)',
    code: getPresetCode('st7735-tft'),
  },
  {
    id: 'tft_joy_keypad',
    label: 'Joystick & 4x4 Keypad Test in TFT',
    code: getPresetCode('tft-joystick-keypad'),
  },
  {
    id: 'button',
    label: 'Safe Button Pull-Up (GPIO 4)',
    code: `// Connect button between GPIO 4 and GND (no external resistor needed)
const int BTN_PIN = 4;
const int LED_PIN = 2;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  bool pressed = (digitalRead(BTN_PIN) == LOW);
  digitalWrite(LED_PIN, pressed ? HIGH : LOW);
  if (pressed) Serial.println("Button Pressed!");
  delay(80);
}`,
  },
  {
    id: 'servo',
    label: 'Safe Servo Signal (GPIO 13)',
    code: `#include <ESP32Servo.h>
// IMPORTANT: Power servo red wire from external 5V + Common GND, NOT ESP32 3.3V!
Servo arm;

void setup() {
  Serial.begin(115200);
  arm.attach(13);
}

void loop() {
  arm.write(0);
  delay(800);
  arm.write(90);
  delay(800);
}`,
  },
  {
    id: 'ultrasonic',
    label: 'HC-SR04 Distance (GPIO 5 & 18)',
    code: `// Reminder: HC-SR04 Echo pin is 5V — use a 1k+2k resistor divider to protect ESP32!
const int TRIG_PIN = 5;
const int ECHO_PIN = 18;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long us = pulseIn(ECHO_PIN, HIGH, 30000);
  float cm = us * 0.034 / 2.0;
  Serial.print("Distance cm: ");
  Serial.println(cm);
  delay(250);
}`,
  },
  {
    id: 'wifi-ota',
    label: 'Safe Wi-Fi HTTP OTA (/update)',
    code: `#include <WiFi.h>
#include <WebServer.h>
#include <Update.h>

// Safe placeholders — fill locally before flashing; Cyber Shield warns on real passwords
const char* ssid = "YOUR_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
WebServer server(80);

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(300); }
  Serial.println(WiFi.localIP());

  server.on("/update", HTTP_POST, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(200, "text/plain", Update.hasError() ? "FAIL" : "OK");
    ESP.restart();
  }, []() {
    HTTPUpload& upload = server.upload();
    if (upload.status == UPLOAD_FILE_START) {
      Update.begin(UPDATE_SIZE_UNKNOWN);
    } else if (upload.status == UPLOAD_FILE_WRITE) {
      Update.write(upload.buf, upload.currentSize);
    } else if (upload.status == UPLOAD_FILE_END) {
      Update.end(true);
    }
  });
  server.begin();
}

void loop() {
  server.handleClient();
}`,
  },
];

function createDefaultSketches(): SavedSketch[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'sk-blink',
      name: 'blink_serial.ino',
      board: 'esp32',
      code: getPresetCode('blink-serial', SAFE_SNIPPETS[0].code),
      updatedAt: now,
    },
    {
      id: 'sk-tft-test',
      name: 'tft_test.ino',
      board: 'esp32',
      code: getPresetCode('st7735-tft'),
      updatedAt: now,
    },
    {
      id: 'sk-tft-joy-keypad',
      name: 'tft_joystick_keypad.ino',
      board: 'esp32',
      code: getPresetCode('tft-joystick-keypad'),
      updatedAt: now,
    },
    {
      id: 'sk-button',
      name: 'safe_button_led.ino',
      board: 'esp32',
      code: SAFE_SNIPPETS.find((s) => s.id === 'button')?.code ?? SAFE_SNIPPETS[0].code,
      updatedAt: now,
    },
    {
      id: 'sk-dual',
      name: 'dual_esp_uart.ino',
      board: 'esp32',
      code: getPresetCode('dual-esp-serial2'),
      updatedAt: now,
    },
  ];
}

function parseSafeSketchesArray(parsed: unknown): SavedSketch[] {
  if (!Array.isArray(parsed)) return [];
  const results: SavedSketch[] = [];
  for (const item of parsed.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const rawId = (item as { id?: unknown }).id;
    const rawName = (item as { name?: unknown }).name;
    const rawBoard = (item as { board?: unknown }).board;
    const rawCode = (item as { code?: unknown }).code;
    const rawUpdated = (item as { updatedAt?: unknown }).updatedAt;

    if (typeof rawId !== 'string' || typeof rawName !== 'string' || typeof rawCode !== 'string') {
      continue;
    }
    if (rawCode.length > MAX_INO_BYTES) continue;
    const inspected = inspectTextPayloadSecurity(rawCode);
    if (inspected.blockedReason) continue;

    const board: IdeBoardId =
      typeof rawBoard === 'string' && VALID_BOARD_IDS.has(rawBoard as IdeBoardId)
        ? (rawBoard as IdeBoardId)
        : 'esp32';

    results.push({
      id: rawId.replace(/[^\w-]/g, '').slice(0, 48) || `sk-${Date.now()}-${results.length}`,
      name: sanitizeSketchFilename(rawName),
      board,
      code: inspected.cleanText,
      updatedAt: typeof rawUpdated === 'string' ? rawUpdated : new Date().toISOString(),
    });
  }
  return results;
}

function loadSavedSketches(): SavedSketch[] {
  if (typeof window === 'undefined') return createDefaultSketches();
  try {
    const raw = window.localStorage.getItem(SKETCHES_STORAGE_KEY);
    if (!raw) return createDefaultSketches();
    const parsed = JSON.parse(raw) as unknown;
    const clean = parseSafeSketchesArray(parsed);
    if (clean.length === 0) return createDefaultSketches();

    const defaults = createDefaultSketches();
    const freshBlink = defaults.find((d) => d.id === 'sk-blink');
    let result = clean.map((sk) => {
      if (
        sk.id === 'sk-blink' &&
        freshBlink &&
        (/mpython|micropython|nodemcu-32s ready|pulse #/i.test(sk.code) ||
          (sk.code.includes('LED ON') && !sk.code.includes('LED OFF')))
      ) {
        return { ...sk, code: freshBlink.code, updatedAt: new Date().toISOString() };
      }
      return sk;
    });

    for (const essentialId of ['sk-tft-test', 'sk-tft-joy-keypad']) {
      const essential = defaults.find((d) => d.id === essentialId);
      if (essential && !result.some((s) => s.id === essentialId)) {
        result = [...result, essential];
      }
    }
    return result;
  } catch {
    return createDefaultSketches();
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const StJosephCodePage: React.FC = () => {
  const {
    usbSupported,
    webUsbSupported,
    webSerialSupported,
    usbConnected,
    usbBaud,
    setUsbBaud,
    usbStatus,
    usbApiMode,
    setUsbApiMode,
    connectUsb,
    disconnectUsb,
    resetUsbBoard,
    logs: serialLogs,
    clearLogs: clearSerialLogs,
    sendMessage,
    addSystemLog,
  } = useSerialHub();

  // Unlimited Sketches Store
  const [sketches, setSketches] = useState<SavedSketch[]>(loadSavedSketches);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_SKETCH_STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
    return sketches[0]?.id ?? 'sk-blink';
  });

  const activeSketch = useMemo(
    () => sketches.find((s) => s.id === activeId) ?? sketches[0],
    [sketches, activeId]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SKETCHES_STORAGE_KEY, JSON.stringify(sketches));
      if (activeSketch) {
        window.localStorage.setItem(ACTIVE_SKETCH_STORAGE_KEY, activeSketch.id);
      }
    } catch {
      // ignore storage errors
    }
  }, [sketches, activeSketch]);

  const [viewMode, setViewMode] = useState<CodeAppViewMode>('ide');
  const [bottomPane, setBottomPane] = useState<ConsolePaneTab>('output');
  const [sketchesDrawerOpen, setSketchesDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [safetyModalTab, setSafetyModalTab] = useState<'physical' | 'cyber' | 'preflight'>('physical');
  const [preflightUnplugged, setPreflightUnplugged] = useState(false);
  const [preflightVoltageOk, setPreflightVoltageOk] = useState(false);
  const [preflightGroundOk, setPreflightGroundOk] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Verify & Upload (USB OTG or Wi-Fi OTA) state
  const [uploadEngine, setUploadEngine] = useState<'arduino' | 'micropython'>('arduino');
  const [uploadTransport, setUploadTransport] = useState<'otg' | 'ota'>('otg');
  const [otaWsUrl, setOtaWsUrl] = useState('ws://192.168.4.1:8266/');
  const [otaPassword, setOtaPassword] = useState('');
  const [otaReboot, setOtaReboot] = useState(true);
  const [verifyReport, setVerifyReport] = useState<SketchVerifyReport | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    'St. Joseph Code Ready — Native Arduino C++ (.bin) compiler & USB OTG flasher (MicroPython optional).',
  ]);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [pyOverride, setPyOverride] = useState<string | null>(null);
  const [targetPyFile, setTargetPyFile] = useState<'main.py' | 'boot.py'>('main.py');

  // Built-in Serial Monitor input & Output drawer state
  const [serialInput, setSerialInput] = useState('');
  const serialBottomRef = useRef<HTMLDivElement | null>(null);
  const consoleBottomRef = useRef<HTMLDivElement | null>(null);
  const outputBarRef = useRef<HTMLDivElement | null>(null);
  const [outputOpen, setOutputOpen] = useState(true);
  const [jumpToLine, setJumpToLine] = useState<{ line: number; seq: number } | null>(null);
  const [copiedErrorForAi, setCopiedErrorForAi] = useState(false);
  const [copiedConsoleLog, setCopiedConsoleLog] = useState(false);

  // Inline GitHub Actions real .ino -> .bin compile state (right on the code screen!)
  const [cloudConfigured, setCloudConfigured] = useState<boolean | null>(null);
  const [cloudState, setCloudState] = useState<'idle' | 'starting' | 'polling' | 'ready' | 'failed'>('idle');
  const [cloudElapsedSec, setCloudElapsedSec] = useState(0);
  const [cloudSteps, setCloudSteps] = useState<CloudCompileStep[]>([]);
  const [cloudRunUrl, setCloudRunUrl] = useState<string | null>(null);
  const [cloudIssues, setCloudIssues] = useState<ParsedCodeIssue[]>([]);
  const [latestCloudBin, setLatestCloudBin] = useState<{
    file: File;
    flashOffset: string;
    compiledAt: string;
    signature: string;
  } | null>(null);
  const [compiledBins, setCompiledBins] = useState<CompiledBinRecord[]>([]);
  const cloudPollTimerRef = useRef<number | null>(null);
  const cloudClockTimerRef = useRef<number | null>(null);
  const cloudStartedAtRef = useRef<number>(0);
  const cloudSeenStepsRef = useRef<Map<string, string>>(new Map());
  const cloudLogsAppendedRef = useRef<boolean>(false);

  // Pro .bin Flasher state (USB OTG + Wi-Fi HTTP OTA) with signature tracking
  const [flashTransport, setFlashTransport] = useState<'otg' | 'ota'>('otg');
  const [otaHttpUrl, setOtaHttpUrl] = useState('http://192.168.4.1/update');
  const [otaHttpUser, setOtaHttpUser] = useState('');
  const [otaHttpPass, setOtaHttpPass] = useState('');
  const [flashFiles, setFlashFiles] = useState<FlashFileEntry[]>([]);
  const [binSignatures, setBinSignatures] = useState<Record<string, string>>({});
  const [flashBaud, setFlashBaud] = useState<number>(115200);
  const [eraseAll, setEraseAll] = useState<boolean>(false);
  const [confirmEraseArmed, setConfirmEraseArmed] = useState<boolean>(false);
  const [defaultOffsetHex, setDefaultOffsetHex] = useState<string>('0x1000');
  const [flashBusy, setFlashBusy] = useState(false);
  const [flashProgress, setFlashProgress] = useState<{
    fileIndex: number;
    totalFiles: number;
    percent: number;
    chipName?: string;
  } | null>(null);
  const [flashLogs, setFlashLogs] = useState<string[]>([]);
  const [flashError, setFlashError] = useState('');
  const [flashDoneChip, setFlashDoneChip] = useState('');

  const inoFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonBackupInputRef = useRef<HTMLInputElement | null>(null);
  const binFileInputRef = useRef<HTMLInputElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [moreOpen]);

  useEffect(() => {
    if (bottomPane === 'serial' && outputOpen) {
      serialBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [serialLogs, bottomPane, outputOpen]);

  useEffect(() => {
    if (bottomPane === 'output' && outputOpen && consoleBottomRef.current) {
      consoleBottomRef.current.scrollTop = consoleBottomRef.current.scrollHeight;
    }
  }, [consoleLogs, bottomPane, outputOpen]);

  useEffect(() => {
    let active = true;
    getCloudCompileConfig()
      .then((cfg) => {
        if (active) setCloudConfigured(cfg.configured);
      })
      .catch(() => {
        if (active) setCloudConfigured(false);
      });
    return () => {
      active = false;
      if (cloudPollTimerRef.current !== null) window.clearTimeout(cloudPollTimerRef.current);
      if (cloudClockTimerRef.current !== null) window.clearInterval(cloudClockTimerRef.current);
    };
  }, []);

  const currentBoard =
    IDE_BOARDS.find((b) => b.id === activeSketch.board) ?? IDE_BOARDS[0];
  const lineCount = useMemo(() => activeSketch.code.split(/\r?\n/).length, [activeSketch.code]);
  const codeSecurity = useMemo(
    () => scanCodeForSecretsAndHazards(activeSketch.code),
    [activeSketch.code]
  );
  const conversion = useMemo(
    () => convertArduinoToMicropython(activeSketch.code, DEFAULT_ST7735_PINS),
    [activeSketch.code]
  );
  const effectivePython = pyOverride ?? conversion.pythonCode;

  const updateActiveSketch = (patch: Partial<SavedSketch>) => {
    setSketches((prev) =>
      prev.map((s) =>
        s.id === activeSketch.id
          ? { ...s, ...patch, updatedAt: new Date().toISOString() }
          : s
      )
    );
  };

  const handleNewSketch = (templateCode = SAFE_SNIPPETS[0].code, baseName = 'new_sketch') => {
    const existingCount = sketches.length + 1;
    const created: SavedSketch = {
      id: `sk-${Date.now()}`,
      name: `${baseName}_${existingCount}.ino`,
      board: activeSketch.board,
      code: templateCode,
      updatedAt: new Date().toISOString(),
    };
    setSketches((prev) => [created, ...prev]);
    setActiveId(created.id);
    setPyOverride(null);
    setVerifyReport(null);
    setConsoleLogs([`Created "${created.name}". Saved locally (${sketches.length + 1} sketches total).`]);
  };

  const handleDuplicateSketch = () => {
    const cleanBase = activeSketch.name.replace(/\.ino$/i, '');
    const copy: SavedSketch = {
      id: `sk-${Date.now()}`,
      name: `${cleanBase}_copy.ino`,
      board: activeSketch.board,
      code: activeSketch.code,
      updatedAt: new Date().toISOString(),
    };
    setSketches((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    setPyOverride(null);
  };

  const handleDeleteSketch = (id: string) => {
    if (sketches.length <= 1) return;
    const next = sketches.filter((s) => s.id !== id);
    setSketches(next);
    if (activeSketch.id === id) {
      setActiveId(next[0].id);
      setPyOverride(null);
      setVerifyReport(null);
    }
  };

  const handleStartRename = (sk: SavedSketch) => {
    setRenamingId(sk.id);
    setRenameText(sk.name);
  };

  const handleCommitRename = () => {
    if (!renamingId) return;
    const cleaned = sanitizeSketchFilename(renameText, '.ino');
    if (cleaned) {
      const finalName = cleaned.endsWith('.ino') ? cleaned : `${cleaned}.ino`;
      setSketches((prev) =>
        prev.map((s) => (s.id === renamingId ? { ...s, name: finalName } : s))
      );
    }
    setRenamingId(null);
  };

  const handleRedactActiveSecrets = () => {
    const cleaned = redactSecretsInCode(activeSketch.code);
    updateActiveSketch({ code: cleaned });
    setPyOverride(null);
    setConsoleLogs((prev) => [
      ...prev.slice(-40),
      'Cyber Shield: Replaced hardcoded Wi-Fi passwords / API keys with safe placeholders.',
    ]);
  };

  const handleOpenInoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!['.ino', '.cpp', '.c', '.h', '.txt'].some((ext) => lower.endsWith(ext))) {
      setBottomPane('output');
      setUploadError('Cyber Shield: Only .ino, .cpp, .c, .h, or .txt text files are allowed.');
      return;
    }
    if (file.size > MAX_INO_BYTES) {
      setBottomPane('output');
      setUploadError('Safety limit: Sketch files must be under 512 KB.');
      return;
    }
    const rawText = await file.text();
    const inspected = inspectTextPayloadSecurity(rawText);
    if (inspected.blockedReason) {
      setBottomPane('output');
      setUploadError(inspected.blockedReason);
      return;
    }
    const safeName = sanitizeSketchFilename(file.name, '.ino');
    const created: SavedSketch = {
      id: `sk-${Date.now()}`,
      name: safeName,
      board: activeSketch.board,
      code: inspected.cleanText,
      updatedAt: new Date().toISOString(),
    };
    setSketches((prev) => [created, ...prev]);
    setActiveId(created.id);
    setPyOverride(null);
    setVerifyReport(null);
    setUploadError('');
    setConsoleLogs([
      `Imported "${safeName}" (${formatBytes(file.size)}) cleanly.`,
      ...(inspected.bidiStrippedCount > 0
        ? [`Cyber Shield stripped ${inspected.bidiStrippedCount} hidden Unicode direction character(s).`]
        : []),
    ]);
  };

  const handleImportBackupJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBottomPane('output');
    if (!file.name.toLowerCase().endsWith('.json')) {
      setUploadError('Cyber Shield: Only .json sketch backup files can be restored here.');
      return;
    }
    if (file.size > MAX_JSON_BACKUP_BYTES) {
      setUploadError('Safety limit: Backup JSON files must be under 2 MB.');
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const safeImported = parseSafeSketchesArray(parsed);
      if (safeImported.length === 0) {
        setUploadError('Could not restore backup: no valid, safe sketches found in that JSON file.');
        return;
      }
      setSketches((prev) => {
        const existingIds = new Set(prev.map((s) => s.id));
        const merged = [...prev];
        for (const item of safeImported) {
          const uniqueId = existingIds.has(item.id)
            ? `${item.id}-${Math.random().toString(36).slice(2, 6)}`
            : item.id;
          merged.push({ ...item, id: uniqueId });
        }
        return merged;
      });
      setUploadError('');
      setUploadSuccess(`Restored ${safeImported.length} verified sketch(es) safely.`);
      setConsoleLogs((prev) => [
        ...prev.slice(-40),
        `Cyber Shield verified & restored ${safeImported.length} sketch(es) from "${sanitizeSketchFilename(file.name, '.json')}".`,
      ]);
    } catch {
      setUploadError('Invalid JSON backup file.');
    }
  };

  const handleDownloadIno = () => {
    const safeFile = sanitizeSketchFilename(activeSketch.name, '.ino');
    const blob = new Blob([activeSketch.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFile.endsWith('.ino') ? safeFile : `${safeFile}.ino`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportAllBackup = () => {
    const blob = new Blob([JSON.stringify(sketches, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'st-joseph-code-sketches-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeSketch.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const clearCloudTimers = () => {
    if (cloudPollTimerRef.current !== null) {
      window.clearTimeout(cloudPollTimerRef.current);
      cloudPollTimerRef.current = null;
    }
    if (cloudClockTimerRef.current !== null) {
      window.clearInterval(cloudClockTimerRef.current);
      cloudClockTimerRef.current = null;
    }
  };

  const formatElapsedShort = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pushIdeConsoleLine = (line: string) => {
    setConsoleLogs((prev) => [...prev.slice(-180), sanitizeSerialText(line)]);
  };

  const activeIssues: ParsedCodeIssue[] = useMemo(() => {
    const verifyIssues: ParsedCodeIssue[] = (verifyReport?.diagnostics || [])
      .filter((d) => (d.level === 'error' || d.level === 'warn') && typeof d.line === 'number' && d.line > 0)
      .map((d) => ({
        level: d.level === 'error' ? 'error' : 'warn',
        line: d.line!,
        message: d.message,
        source: 'verify' as const,
      }));
    const seen = new Set<string>();
    const merged: ParsedCodeIssue[] = [];
    for (const issue of [...cloudIssues, ...verifyIssues]) {
      const key = `${issue.level}:${issue.line}:${issue.message}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(issue);
      }
    }
    return merged.sort((a, b) => (a.level === b.level ? a.line - b.line : a.level === 'error' ? -1 : 1));
  }, [cloudIssues, verifyReport]);

  const editorErrorLines = useMemo(
    () => activeIssues.filter((i) => i.level === 'error').map((i) => i.line),
    [activeIssues]
  );
  const editorWarningLines = useMemo(
    () => activeIssues.filter((i) => i.level === 'warn').map((i) => i.line),
    [activeIssues]
  );

  const handleJumpToProblemLine = (line: number) => {
    setJumpToLine((prev) => ({ line, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleCopyErrorForAi = async () => {
    const text = buildAiErrorReport({
      boardLabel: currentBoard.label,
      sketchName: activeSketch.name,
      issues: activeIssues,
      logs: uploadError ? [...consoleLogs, `Upload Error: ${uploadError}`] : consoleLogs,
      code: activeSketch.code,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedErrorForAi(true);
      window.setTimeout(() => setCopiedErrorForAi(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyConsoleLog = async () => {
    try {
      await navigator.clipboard.writeText(consoleLogs.join('\n'));
      setCopiedConsoleLog(true);
      window.setTimeout(() => setCopiedConsoleLog(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatStepDuration = (step: CloudCompileStep): string | null => {
    if (!step.startedAt) return null;
    const startMs = Date.parse(step.startedAt);
    if (!Number.isFinite(startMs)) return null;
    const endMs = step.completedAt ? Date.parse(step.completedAt) : Date.now();
    if (!Number.isFinite(endMs) || endMs < startMs) return null;
    const secs = Math.max(0, Math.round((endMs - startMs) / 1000));
    return `${secs}s`;
  };

  const loadFileIntoFlasher = async (
    file: File,
    flashOffset: string,
    logNote?: string
  ): Promise<FlashFileEntry> => {
    const entry: FlashFileEntry = {
      id: `cloud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      addressHex: flashOffset,
    };
    const sig = await verifyEspBinSignature(file, flashOffset);
    setFlashTransport('otg');
    setDefaultOffsetHex(flashOffset);
    setFlashFiles([entry]);
    setBinSignatures({ [entry.id]: sig.detectedKind });
    setFlashError(sig.valid ? '' : sig.reason || 'Warning: Check binary header before flashing.');
    setFlashDoneChip('');
    if (logNote) {
      setFlashLogs((prev) => [...prev.slice(-80), sanitizeSerialText(logNote)]);
    }
    return entry;
  };

  const registerCompiledBin = async (record: CompiledBinRecord, syncFlashFiles = true) => {
    setCompiledBins((prev) => [record, ...prev.filter((item) => item.id !== record.id)].slice(0, 10));
    setLatestCloudBin({
      file: record.file,
      flashOffset: record.flashOffset,
      compiledAt: record.compiledAt,
      signature: record.signature,
    });
    if (syncFlashFiles) {
      await loadFileIntoFlasher(
        record.file,
        record.flashOffset,
        `Loaded compiled "${record.file.name}" (${record.boardLabel}) at offset ${record.flashOffset}.`
      );
    }
  };

  const handleDownloadLatestCloudBin = () => {
    if (!latestCloudBin) return;
    const url = URL.createObjectURL(latestCloudBin.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = latestCloudBin.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleInlineFlashCompiledBin = async (
    file: File,
    flashOffset: string,
    filterMode: 'serial-chips' | 'all' = 'serial-chips'
  ) => {
    setBottomPane('output');
    setOutputOpen(true);
    setUploadError('');
    setUploadSuccess('');
    setUploadBusy(true);
    setUploadProgress(2);
    const entry: FlashFileEntry = {
      id: `inline-cloud-${Date.now()}`,
      file,
      addressHex: flashOffset,
    };
    setFlashFiles([entry]);
    setDefaultOffsetHex(flashOffset);
    pushIdeConsoleLine(
      `--- Flashing "${file.name}" via USB OTG (offset ${flashOffset}${filterMode === 'all' ? ', all USB devices' : ''}) ---`
    );
    try {
      if (usbConnected) {
        pushIdeConsoleLine('Pausing Serial Monitor cleanly to release USB port...');
        await disconnectUsb();
      }
      const chipName = await flashEsp32FirmwareBins({
        files: [entry],
        baudRate: flashBaud,
        eraseAll: false,
        usbMode: usbApiMode,
        filterMode,
        onLog: (line) => pushIdeConsoleLine(line),
        onProgress: (info) => setUploadProgress(info.percent),
      });
      setUploadProgress(100);
      setFlashDoneChip(chipName);
      setUploadSuccess(
        `Done uploading "${file.name}" to ${chipName} via USB OTG! Open Serial Monitor (115200 baud) to watch messages.`
      );
      pushIdeConsoleLine(`✓ Done uploading "${file.name}" to ${chipName}!`);
      addSystemLog(`St. Joseph Code flashed ${file.name} via USB OTG`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'USB OTG flash failed.';
      setUploadProgress(0);
      setUploadError(msg);
      pushIdeConsoleLine(`ERROR: ${msg}`);
    } finally {
      setUploadBusy(false);
    }
  };

  const handleInlineCloudCompile = async () => {
    clearCloudTimers();
    setBottomPane('output');
    setOutputOpen(true);
    window.setTimeout(() => {
      outputBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    setUploadError('');
    setUploadSuccess('');
    setCloudIssues([]);
    setCloudSteps([]);
    setCloudRunUrl(null);
    setCloudElapsedSec(0);
    cloudSeenStepsRef.current = new Map();
    cloudLogsAppendedRef.current = false;

    const report = verifyArduinoSketch(activeSketch.code, activeSketch.board);
    setVerifyReport(report);

    if (!isCloudCompileBoardSupported(activeSketch.board)) {
      setCloudState('failed');
      setUploadError('Online .bin compiling currently supports ESP32, ESP32-S3, and ESP32-C3 boards.');
      setConsoleLogs([
        'ERROR: Switch the target board to ESP32, ESP32-S3, or ESP32-C3 to compile a .bin online.',
      ]);
      return;
    }

    if (!activeSketch.code.trim()) {
      setCloudState('failed');
      setUploadError('Editor is empty. Load a starter sketch or paste Arduino code first.');
      setConsoleLogs(['ERROR: Editor is empty — nothing to compile.']);
      return;
    }

    const pinSafetyErrors = report.diagnostics.filter(
      (d) => d.level === 'error' && /Physical Safety Block/i.test(d.message)
    );
    if (pinSafetyErrors.length > 0) {
      setCloudState('failed');
      setUploadError('Physical Safety Block: Fix the unsafe pin error(s) below before compiling.');
      setConsoleLogs([
        `Pre-compile safety check on "${activeSketch.name}" (${currentBoard.label}):`,
        ...pinSafetyErrors.map((d) => `ERROR: ${d.line ? `Line ${d.line}: ` : ''}${d.message}`),
      ]);
      const firstErrLine = pinSafetyErrors.find((d) => d.line)?.line;
      if (firstErrLine) handleJumpToProblemLine(firstErrLine);
      return;
    }

    const currentSketchSignature = `${activeSketch.board}::${activeSketch.code}`;

    // Always stay on the code screen and attempt real cloud compile directly (never redirect to Flasher).
    setCloudState('starting');
    setCloudSteps([
      { name: 'Send sketch to compiler queue', status: 'in_progress', conclusion: null },
      { name: 'Assign GitHub Actions runner', status: 'queued', conclusion: null },
      { name: 'Compile ESP32 C++ (.merged.bin)', status: 'queued', conclusion: null },
      { name: 'Package verified .bin artifact', status: 'queued', conclusion: null },
    ]);
    cloudStartedAtRef.current = Date.now();
    const preCheckNotes = report.diagnostics
      .filter((d) => d.level === 'error' || d.level === 'warn')
      .slice(0, 6)
      .map((d) => `[00:00] NOTE: ${d.line ? `Line ${d.line}: ` : ''}${d.message}`);
    setConsoleLogs([
      `[00:00] Starting real Arduino C++ compile for "${activeSketch.name}" (${currentBoard.label})...`,
      `[00:00] Sending sketch (${new Blob([activeSketch.code]).size} bytes) to GitHub Online Compiler...`,
      ...preCheckNotes,
      ...(cloudConfigured === false
        ? ['[00:00] Checking server compiler connection...']
        : []),
    ]);

    cloudClockTimerRef.current = window.setInterval(() => {
      setCloudElapsedSec(Math.floor((Date.now() - cloudStartedAtRef.current) / 1000));
    }, 1000);

    const logTimed = (line: string) => {
      const sec = Math.max(0, Math.floor((Date.now() - cloudStartedAtRef.current) / 1000));
      pushIdeConsoleLine(`[${formatElapsedShort(sec)}] ${line}`);
    };

    try {
      const started = await startCloudCompile({
        sketchCode: activeSketch.code,
        boardId: activeSketch.board,
        sketchName: activeSketch.name,
      });
      setCloudState('polling');
      setCloudSteps([
        { name: 'Send sketch to compiler queue', status: 'completed', conclusion: 'success' },
        { name: 'Assign GitHub Actions runner', status: 'in_progress', conclusion: null },
        { name: 'Compile ESP32 C++ (.merged.bin)', status: 'queued', conclusion: null },
        { name: 'Package verified .bin artifact', status: 'queued', conclusion: null },
      ]);
      logTimed(`Queued on GitHub Actions (job ${started.jobId.slice(0, 8)}). Waiting for runner...`);

      let currentRunUrl: string | null = null;

      const pollOnce = async (attempt: number) => {
        try {
          const st = await pollCloudCompileStatus(started.jobId);
          if (st.htmlUrl) {
            currentRunUrl = st.htmlUrl;
            setCloudRunUrl(st.htmlUrl);
          }

          if (Array.isArray(st.steps) && st.steps.length > 0) {
            setCloudSteps(st.steps);
            for (const step of st.steps) {
              const key = `${step.status}:${step.conclusion || ''}`;
              if (cloudSeenStepsRef.current.get(step.name) !== key) {
                cloudSeenStepsRef.current.set(step.name, key);
                if (step.status === 'in_progress') {
                  logTimed(`▸ ${step.name}...`);
                } else if (step.status === 'completed') {
                  const mark = step.conclusion === 'success' ? '✓' : step.conclusion === 'skipped' ? '–' : '✕';
                  logTimed(`${mark} ${step.name} (${step.conclusion || 'done'})`);
                }
              }
            }
          }

          if (
            st.status === 'completed' &&
            !cloudLogsAppendedRef.current &&
            Array.isArray(st.compilerLogs) &&
            st.compilerLogs.length > 0
          ) {
            cloudLogsAppendedRef.current = true;
            const parsed = parseCompilerErrors(st.compilerLogs);
            if (parsed.length > 0) {
              setCloudIssues(parsed);
              const firstErr = parsed.find((p) => p.level === 'error');
              if (firstErr) handleJumpToProblemLine(firstErr.line);
            }
            setConsoleLogs((prev) => [
              ...prev.slice(-100),
              '--- arduino-cli compiler output ---',
              ...st.compilerLogs!.slice(-120).map((l) => sanitizeSerialText(l)),
              '-----------------------------------',
            ]);
          }

          if (st.status === 'completed') {
            if (st.conclusion === 'success' && st.artifactReady) {
              logTimed('Downloading verified .bin firmware...');
              const downloaded = await downloadCloudCompileBinary(started.jobId);
              clearCloudTimers();
              const compiledAt = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              setCloudConfigured(true);
              const record: CompiledBinRecord = {
                id: `${started.jobId}-${Date.now()}`,
                file: downloaded.file,
                flashOffset: downloaded.flashOffset,
                boardLabel: currentBoard.label,
                compiledAt,
                runUrl: currentRunUrl,
                signature: currentSketchSignature,
              };
              await registerCompiledBin(record, true);
              setCloudState('ready');
              const kb = Math.max(1, Math.round(downloaded.file.size / 1024));
              logTimed(
                `✓ Done compiling! "${downloaded.file.name}" (${kb} KB · offset ${downloaded.flashOffset} · 0xE9 OK)`
              );
              setUploadSuccess(
                `Compiled "${downloaded.file.name}" (${kb} KB)! Tap "Flash USB OTG" below or open ".bin Flasher" to upload it to your ESP32.`
              );
              return;
            }
            if (st.conclusion === 'success' && !st.artifactReady && attempt < 150) {
              cloudPollTimerRef.current = window.setTimeout(() => {
                void pollOnce(attempt + 1);
              }, 2000);
              return;
            }
            clearCloudTimers();
            setCloudState('failed');
            const errMsg = st.message || 'Compilation failed. Check the highlighted line(s) and output below.';
            setUploadError(errMsg);
            logTimed(`ERROR: ${errMsg}`);
            return;
          }

          if (attempt >= 150) {
            clearCloudTimers();
            setCloudState('failed');
            setUploadError('Timed out waiting for the build runner after 6 minutes.');
            logTimed('ERROR: Timed out waiting for GitHub Actions runner.');
            return;
          }

          cloudPollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 2000);
        } catch (err) {
          if (attempt >= 150) {
            clearCloudTimers();
            setCloudState('failed');
            const msg = err instanceof Error ? err.message : 'Lost connection while polling build.';
            setUploadError(msg);
            logTimed(`ERROR: ${msg}`);
            return;
          }
          cloudPollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 3000);
        }
      };

      cloudPollTimerRef.current = window.setTimeout(() => {
        void pollOnce(1);
      }, 2000);
    } catch (err) {
      clearCloudTimers();
      setCloudState('failed');
      const rawMsg = err instanceof Error ? err.message : 'Could not start online compile.';
      const isUnconfigured = /not active|not linked|GITHUB_COMPILE|Settings/i.test(rawMsg);
      if (isUnconfigured) {
        setCloudConfigured(false);
        const isAiStudioPreview =
          typeof window !== 'undefined' && /\.run\.app$/i.test(window.location.hostname);
        const msg = isAiStudioPreview
          ? 'Online C++ compiler is not active inside this preview frame. Open your live Render HTTPS website where GITHUB_COMPILE_TOKEN and GITHUB_COMPILE_REPO are set.'
          : rawMsg;
        setUploadError(msg);
        logTimed(`ERROR: ${msg}`);
      } else {
        setUploadError(rawMsg);
        logTimed(`ERROR: ${rawMsg}`);
      }
    }
  };

  const handleVerify = (): SketchVerifyReport => {
    const report = verifyArduinoSketch(activeSketch.code, activeSketch.board);
    setVerifyReport(report);
    setCloudIssues([]);
    setBottomPane('output');
    setOutputOpen(true);
    setUploadError('');
    setUploadSuccess('');
    setConsoleLogs([
      `Safety & Syntax Check on "${activeSketch.name}" (${currentBoard.label}):`,
      ...report.diagnostics.map((d) =>
        d.level === 'error'
          ? `ERROR: ${d.line ? `Line ${d.line}: ` : ''}${d.message}`
          : d.level === 'warn'
            ? `WARNING: ${d.line ? `Line ${d.line}: ` : ''}${d.message}`
            : d.message
      ),
    ]);
    const firstErr = report.diagnostics.find((d) => d.level === 'error' && d.line);
    if (firstErr?.line) handleJumpToProblemLine(firstErr.line);
    return report;
  };

  const handleUpload = async (
    fromConverter = false,
    forcedMode?: 'otg' | 'ota',
    filterMode: 'serial-chips' | 'all' = 'serial-chips'
  ) => {
    const mode = forcedMode ?? uploadTransport;
    setBottomPane('output');
    setOutputOpen(true);
    setUploadError('');
    setUploadSuccess('');
    setUploadProgress(0);

    // Native Arduino C++ (.bin) mode — DEFAULT for ESP32 / ESP32-S3 / ESP32-C3 (no MicroPython!)
    if (!fromConverter && uploadEngine === 'arduino' && isCloudCompileBoardSupported(activeSketch.board)) {
      if (mode === 'ota') {
        setFlashTransport('ota');
        setViewMode('flasher');
        return;
      }
      const sig = `${activeSketch.board}::${activeSketch.code}`;
      if (latestCloudBin && latestCloudBin.signature === sig) {
        await handleInlineFlashCompiledBin(latestCloudBin.file, latestCloudBin.flashOffset, filterMode);
        return;
      }
      await handleInlineCloudCompile();
      return;
    }

    // Mandatory pre-upload Safety & Syntax Gate
    if (!fromConverter) {
      const report = handleVerify();
      if (!report.passed) {
        setUploadError('Safety Gate: Fix the syntax or unsafe pin errors below before uploading.');
        return;
      }

      if (!currentBoard.directWebUpload) {
        setConsoleLogs((prev) => [
          ...prev,
          `Passed syntax check! ${currentBoard.label} uses compiled C++ — click "Save .ino" to upload via Arduino IDE or ArduinoDroid.`,
        ]);
        return;
      }
    }

    const pyFilename = fromConverter ? targetPyFile : 'main.py';

    if (mode === 'ota') {
      const urlCheck = validateOtaTargetUrl(otaWsUrl, 'ws');
      if (!urlCheck.valid) {
        setUploadError(urlCheck.reason || 'Invalid Wi-Fi WebREPL OTA address.');
        return;
      }

      setUploadBusy(true);
      setConsoleLogs([`Starting Wi-Fi WebREPL OTA upload to ${urlCheck.normalizedUrl}...`]);

      try {
        await uploadMicropythonViaWebReplOta({
          wsUrl: urlCheck.normalizedUrl,
          password: otaPassword,
          filename: pyFilename,
          code: effectivePython,
          softReboot: otaReboot,
          onLog: (line) => setConsoleLogs((prev) => [...prev.slice(-80), sanitizeSerialText(line)]),
          onProgress: setUploadProgress,
        });
        setUploadSuccess(
          `Done uploading wirelessly via Wi-Fi OTA! ${pyFilename} is running on your ${currentBoard.label}.`
        );
        addSystemLog(`St. Joseph Code uploaded ${pyFilename} via Wi-Fi OTA`, 'wifi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Wi-Fi OTA upload failed.';
        setUploadProgress(0);
        setUploadError(msg);
        setConsoleLogs((prev) => [...prev.slice(-80), `Error: ${sanitizeSerialText(msg)}`]);
      } finally {
        setUploadBusy(false);
      }
      return;
    }

    if (!usbSupported) {
      setUploadError(
        'Direct USB OTG upload requires Chrome or Edge on Desktop, or Chrome on Android with a USB OTG cable (or switch to Wi-Fi OTA).'
      );
      return;
    }

    setUploadBusy(true);
    setConsoleLogs([`Connecting safely to ${currentBoard.label} over USB OTG...`]);

    try {
      if (usbConnected) {
        setConsoleLogs((prev) => [...prev, 'Pausing Serial Monitor cleanly to release USB port...']);
        await disconnectUsb();
      }
      await uploadMicropythonMainPy({
        code: effectivePython,
        filename: pyFilename,
        mode: usbApiMode,
        filterMode,
        onLog: (line) => setConsoleLogs((prev) => [...prev.slice(-80), sanitizeSerialText(line)]),
        onProgress: setUploadProgress,
      });
      setUploadSuccess(
        `Done uploading via USB OTG! Code is running on your ${currentBoard.label}.`
      );
      addSystemLog(`St. Joseph Code uploaded ${pyFilename} via USB OTG`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'USB OTG upload failed.';
      setUploadProgress(0);
      setUploadError(msg);
      setConsoleLogs((prev) => [...prev.slice(-80), `Error: ${sanitizeSerialText(msg)}`]);
    } finally {
      setUploadBusy(false);
    }
  };

  const handleReplControl = async (action: 'stop' | 'reboot') => {
    setUploadError('');
    try {
      if (usbConnected) await disconnectUsb();
      const msg = await sendMicropythonControlCommand(action, usbApiMode);
      setConsoleLogs((prev) => [...prev.slice(-60), sanitizeSerialText(msg)]);
      setUploadSuccess(msg);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Command failed.');
    }
  };

  const handleAddBinFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const validBins: FlashFileEntry[] = [];
    const newSigs: Record<string, string> = {};
    const errors: string[] = [];

    for (const file of picked) {
      if (!file.name.toLowerCase().endsWith('.bin')) {
        errors.push(
          file.name.toLowerCase().endsWith('.ino')
            ? `"${file.name}" is an Arduino source file (.ino), not a compiled .bin firmware image. Flash a MicroPython .bin from the links above once (then open your .ino in the IDE tab), or export a .bin via Arduino IDE (Sketch → Export Compiled Binary).`
            : `Skipped "${file.name}" — only .bin firmware files are safe to flash here.`
        );
        continue;
      }
      if (file.size > MAX_BIN_BYTES) {
        errors.push(`Skipped "${file.name}" — exceeds 16 MB safety limit.`);
        continue;
      }
      const lower = file.name.toLowerCase();
      let addr = defaultOffsetHex;
      if (lower.includes('bootloader')) addr = '0x1000';
      else if (lower.includes('partition')) addr = '0x8000';
      else if (lower.includes('boot_app')) addr = '0xe000';
      else if (lower.includes('merged')) addr = '0x0';
      else if (lower.includes('.ino.bin') || lower.includes('firmware') || lower.includes('app')) {
        addr = picked.length > 1 ? '0x10000' : defaultOffsetHex;
      }

      const sig = await verifyEspBinSignature(file, addr);
      if (!sig.valid) {
        errors.push(sig.reason || `Blocked invalid .bin "${file.name}".`);
        continue;
      }

      const entryId = `${Date.now()}-${validBins.length}-${sanitizeSketchFilename(file.name, '.bin')}`;
      newSigs[entryId] = sig.detectedKind;
      validBins.push({
        id: entryId,
        file,
        addressHex: addr,
      });
    }

    if (errors.length > 0) {
      setFlashError(errors[0]);
    } else if (validBins.length > 0) {
      setFlashError('');
    }

    if (validBins.length > 0) {
      setBinSignatures((prev) => ({ ...prev, ...newSigs }));
      setFlashFiles((prev) => [...prev, ...validBins]);
    }
  };

  const handleStartBinFlash = async (filterMode: 'serial-chips' | 'all' = 'serial-chips') => {
    if (flashFiles.length === 0) return;

    if (flashTransport === 'ota') {
      const urlCheck = validateOtaTargetUrl(otaHttpUrl, 'http');
      if (!urlCheck.valid) {
        setFlashError(urlCheck.reason || 'Enter a valid local LAN /update OTA URL.');
        return;
      }

      const appEntry =
        flashFiles.find((f) => {
          const n = f.file.name.toLowerCase();
          return !n.includes('bootloader') && !n.includes('partition') && !n.includes('boot_app');
        }) ?? flashFiles[0];

      setFlashError('');
      setFlashDoneChip('');
      setFlashLogs([
        flashFiles.length > 1
          ? `Wi-Fi OTA flashes the single app binary "${appEntry.file.name}". Skipping bootloader/partition splits cleanly.`
          : `Preparing Wi-Fi HTTP OTA for "${appEntry.file.name}"...`,
      ]);
      setFlashProgress({ fileIndex: 0, totalFiles: 1, percent: 0, chipName: 'ESP32 Wi-Fi OTA' });
      setFlashBusy(true);

      try {
        await uploadBinViaHttpOta({
          endpointUrl: urlCheck.normalizedUrl,
          file: appEntry.file,
          addressHex: appEntry.addressHex,
          username: otaHttpUser.trim() || undefined,
          password: otaHttpPass || undefined,
          onLog: (line) => setFlashLogs((prev) => [...prev.slice(-100), sanitizeSerialText(line)]),
          onProgress: (pct) =>
            setFlashProgress({ fileIndex: 0, totalFiles: 1, percent: pct, chipName: 'ESP32 Wi-Fi OTA' }),
        });
        setFlashDoneChip('ESP32 over Wi-Fi OTA');
        addSystemLog(`St. Joseph Code flashed ${appEntry.file.name} via Wi-Fi OTA`, 'wifi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Wi-Fi OTA flash failed.';
        setFlashError(msg);
        setFlashLogs((prev) => [...prev.slice(-100), `Error: ${sanitizeSerialText(msg)}`]);
      } finally {
        setFlashBusy(false);
      }
      return;
    }

    if (eraseAll && !confirmEraseArmed) {
      setConfirmEraseArmed(true);
      return;
    }

    const hasUnsafeMerged = flashFiles.some(
      (f) => f.file.name.toLowerCase().includes('merged') && f.addressHex.toLowerCase() !== '0x0'
    );
    if (hasUnsafeMerged) {
      setFlashError('Safety Alert: Merged .bin images belong at offset 0x0 (not 0x1000). Check the offset before flashing.');
      return;
    }

    setFlashError('');
    setFlashDoneChip('');
    setFlashLogs([]);
    setConfirmEraseArmed(false);
    setFlashProgress({ fileIndex: 0, totalFiles: flashFiles.length, percent: 0 });
    setFlashBusy(true);

    try {
      if (usbConnected) {
        await disconnectUsb();
      }
      const chipName = await flashEsp32FirmwareBins({
        files: flashFiles,
        baudRate: flashBaud,
        eraseAll,
        usbMode: usbApiMode,
        filterMode,
        onLog: (line) => setFlashLogs((prev) => [...prev.slice(-100), sanitizeSerialText(line)]),
        onProgress: (info) => setFlashProgress(info),
      });
      setFlashDoneChip(chipName);
      addSystemLog(`St. Joseph Code flashed ${flashFiles.length} .bin file(s) to ${chipName}`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Flashing failed.';
      setFlashError(msg);
      setFlashLogs((prev) => [...prev.slice(-100), `Error: ${sanitizeSerialText(msg)}`]);
    } finally {
      setFlashBusy(false);
    }
  };

  const handleCompiledBinReady = async (file: File, flashOffset: string, autoFlash: boolean) => {
    const entry = await loadFileIntoFlasher(
      file,
      flashOffset,
      `Loaded compiled "${file.name}" at offset ${flashOffset}.`
    );

    if (!autoFlash) return;

    setFlashProgress({ fileIndex: 0, totalFiles: 1, percent: 0 });
    setFlashBusy(true);
    try {
      if (usbConnected) {
        await disconnectUsb();
      }
      const chipName = await flashEsp32FirmwareBins({
        files: [entry],
        baudRate: flashBaud,
        eraseAll: false,
        usbMode: usbApiMode,
        onLog: (line) => setFlashLogs((prev) => [...prev.slice(-100), sanitizeSerialText(line)]),
        onProgress: (info) => setFlashProgress(info),
      });
      setFlashDoneChip(chipName);
      addSystemLog(`St. Joseph Code flashed cloud-compiled ${file.name} to ${chipName}`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Flashing failed.';
      setFlashError(msg);
      setFlashLogs((prev) => [...prev.slice(-100), `Error: ${sanitizeSerialText(msg)}`]);
    } finally {
      setFlashBusy(false);
    }
  };

  const handleSendSerial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialInput.trim()) return;
    const sent = await sendMessage(serialInput, '\n', 'usb');
    if (sent) {
      setSerialInput('');
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-12">
      {/* Standalone App Header */}
      <div className="bg-white border-b border-slate-200 py-5 px-4 sm:px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <StandaloneAppIcon app="code" size="sm" />
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-semibold text-[#075985]">
                One of the Only Free Web Apps · Sketch, Compile &amp; Upload via USB OTG · No Ads, No Limits
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-normal">
                St. Joseph Code
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Write sketches, compile real ESP32 C++ (.bin) firmware with live steps, and upload straight through USB OTG — with zero ads and zero compile or upload limits.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
            <StandaloneAppInstallButton app="code" isActiveRoute className="shrink-0" />

            <button
              type="button"
              onClick={() => setSafetyModalOpen(true)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                codeSecurity.riskLevel === 'safe'
                  ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                  : 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
              }`}
            >
              {codeSecurity.riskLevel === 'safe' ? (
                <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
              )}
              <span className="sm:hidden">Safety Shield</span>
              <span className="hidden sm:inline">Physical &amp; Cyber Shield</span>
            </button>

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((p) => !p)}
                aria-expanded={moreOpen}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1F2328] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <MoreHorizontal className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                <span>More Tools</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreOpen && (
                <>
                  <div
                    className="fixed inset-0 bg-black/40 z-40 sm:hidden"
                    onClick={() => setMoreOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="fixed inset-x-3 bottom-3 z-50 max-h-[75vh] overflow-y-auto rounded-2xl sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 sm:max-h-[80vh] sm:rounded-xl bg-white border border-slate-200 shadow-xl p-2 sm:p-1.5 space-y-1">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 sm:hidden">
                      <span className="text-xs font-bold text-[#1F2328]">More Tools</span>
                      <button
                        type="button"
                        onClick={() => setMoreOpen(false)}
                        aria-label="Close More Tools menu"
                        className="p-1 text-slate-500 hover:text-slate-800 rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {(
                      [
                        { id: 'ide' as const, label: 'Arduino IDE Workspace', desc: 'Clean sketch editor, Verify & USB Upload' },
                        { id: 'mpython' as const, label: 'MicroPython (main.py / boot.py)', desc: 'View/edit Python & REPL controls' },
                        { id: 'flasher' as const, label: 'ESP32 .bin Firmware Flasher', desc: 'Magic-byte verified .bin flasher' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setViewMode(opt.id);
                          setMoreOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 sm:py-2 rounded-lg transition-colors ${
                          viewMode === opt.id
                            ? 'bg-[#F0F9FF] text-[#075985] border border-[#075985]/30'
                            : 'hover:bg-slate-50 text-[#1F2328] border border-transparent'
                        }`}
                      >
                        <span className="block text-xs font-bold">{opt.label}</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">{opt.desc}</span>
                      </button>
                    ))}
                    <div className="border-t border-slate-100 pt-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleExportAllBackup();
                          setMoreOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 sm:py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Backup All Sketches (.json)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          jsonBackupInputRef.current?.click();
                        }}
                        className="w-full text-left px-3 py-2.5 sm:py-2 rounded-lg text-xs font-semibold text-[#075985] hover:bg-[#F0F9FF]"
                      >
                        Restore Backup (.json)
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <input
              ref={jsonBackupInputRef}
              type="file"
              accept=".json"
              onChange={(e) => void handleImportBackupJson(e)}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Main Coding Workspace */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-4 sm:pt-5">
        <input
          ref={inoFileInputRef}
          type="file"
          accept=".ino,.cpp,.c,.h,.txt"
          onChange={(e) => void handleOpenInoFile(e)}
          className="hidden"
        />

        {viewMode === 'ide' && (
          <div className="w-full rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-xs">
            {/* ArduinoDroid Top Action Bar (Light Mode) */}
            <div className="bg-[#F8FAFC] border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setSketchesDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#1F2328] bg-white hover:bg-[#F0F9FF] hover:text-[#075985] border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                  <span>Sketches ({sketches.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={uploadBusy || cloudState === 'starting' || cloudState === 'polling'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#1F2328] bg-white hover:bg-emerald-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Verify</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleInlineCloudCompile()}
                  disabled={uploadBusy || cloudState === 'starting' || cloudState === 'polling'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
                >
                  {cloudState === 'starting' || cloudState === 'polling' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Cloud className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {cloudState === 'starting' || cloudState === 'polling'
                      ? `Compiling ${formatElapsedShort(cloudElapsedSec)}`
                      : 'Compile .bin'}
                  </span>
                </button>

                <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-lg border border-slate-300 shrink-0" role="group" aria-label="Firmware mode">
                  <button
                    type="button"
                    onClick={() => setUploadEngine('arduino')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                      uploadEngine === 'arduino'
                        ? 'bg-white text-emerald-800 shadow-2xs'
                        : 'text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    <span>C++ (.bin)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadEngine('micropython')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                      uploadEngine === 'micropython'
                        ? 'bg-white text-[#075985] shadow-2xs'
                        : 'text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    <span>MicroPython</span>
                  </button>
                </div>

                <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-lg border border-slate-300 shrink-0" role="group" aria-label="Upload connection method">
                  <button
                    type="button"
                    onClick={() => setUploadTransport('otg')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                      uploadTransport === 'otg'
                        ? 'bg-white text-[#1F2328] shadow-2xs'
                        : 'text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    <Usb className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    <span>OTG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadTransport('ota')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                      uploadTransport === 'ota'
                        ? 'bg-white text-[#075985] shadow-2xs'
                        : 'text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    <Wifi className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    <span>OTA Wi-Fi</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleUpload(false)}
                  disabled={uploadBusy || cloudState === 'starting' || cloudState === 'polling'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
                >
                  {uploadBusy ? (
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : uploadTransport === 'ota' ? (
                    <Wifi className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {uploadBusy
                      ? `Uploading ${uploadProgress}%`
                      : uploadEngine === 'arduino' && isCloudCompileBoardSupported(activeSketch.board)
                        ? uploadTransport === 'ota'
                          ? 'OTA .bin'
                          : latestCloudBin &&
                              latestCloudBin.signature === `${activeSketch.board}::${activeSketch.code}`
                            ? 'Flash .bin OTG'
                            : 'Compile & Upload'
                        : !currentBoard.directWebUpload
                          ? 'Check & Save'
                          : uploadTransport === 'ota'
                            ? 'Upload OTA (py)'
                            : 'Upload OTG (py)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadIno}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Save .ino</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <select
                  aria-label="Select target board"
                  value={activeSketch.board}
                  onChange={(e) => {
                    updateActiveSketch({ board: e.target.value as IdeBoardId });
                    setVerifyReport(null);
                  }}
                  className="min-w-0 max-w-full flex-1 sm:flex-initial px-2.5 py-2 text-xs font-semibold text-[#1F2328] bg-white border border-slate-300 rounded-lg"
                >
                  {IDE_BOARDS.map((b) => (
                    <option key={b.id} value={b.id}>
                      Board: {b.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (bottomPane === 'output' && outputOpen) {
                      setOutputOpen(false);
                    } else {
                      setBottomPane('output');
                      setOutputOpen(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                    bottomPane === 'output' && outputOpen
                      ? editorErrorLines.length > 0
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-[#075985] text-white border-[#075985]'
                      : editorErrorLines.length > 0
                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-white text-[#1F2328] border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Output{editorErrorLines.length > 0 ? ` (${editorErrorLines.length})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (bottomPane === 'serial' && outputOpen) {
                      setOutputOpen(false);
                    } else {
                      setBottomPane('serial');
                      setOutputOpen(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                    bottomPane === 'serial' && outputOpen
                      ? 'bg-[#075985] text-white border-[#075985]'
                      : 'bg-white text-[#075985] border-[#075985]/35 hover:bg-[#F0F9FF]'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Serial</span>
                </button>
              </div>
            </div>

            {/* Compact live compile/error strip right under toolbar so feedback is always visible */}
            {(cloudState === 'starting' || cloudState === 'polling' || (cloudState === 'failed' && uploadError)) && (
              <div
                className={`border-b px-3 sm:px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                  cloudState === 'failed'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-sky-50 border-sky-200 text-[#075985]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 font-semibold">
                  {cloudState === 'failed' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {cloudState === 'failed'
                      ? uploadError
                      : `Compiling "${activeSketch.name}" on GitHub Actions (${formatElapsedShort(cloudElapsedSec)})...`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBottomPane('output');
                    setOutputOpen(true);
                    outputBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="text-[11px] font-bold underline shrink-0"
                >
                  View Output ↓
                </button>
              </div>
            )}

            {/* Wi-Fi OTA Settings Bar when OTA Wi-Fi upload mode is selected */}
            {uploadTransport === 'ota' && (
              <div className="bg-[#F0F9FF] border-b border-sky-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#075985] min-w-[200px] flex-1 sm:flex-initial">
                    <span className="shrink-0">WebREPL URL:</span>
                    <input
                      type="text"
                      value={otaWsUrl}
                      onChange={(e) => setOtaWsUrl(e.target.value)}
                      placeholder="ws://192.168.4.1:8266/"
                      className="min-w-0 flex-1 sm:w-52 px-2.5 py-1.5 text-xs font-mono bg-white text-[#1F2328] border border-sky-300 rounded-md"
                    />
                  </label>

                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
                    <span className="shrink-0">Password:</span>
                    <input
                      type="password"
                      value={otaPassword}
                      onChange={(e) => setOtaPassword(e.target.value)}
                      placeholder="WebREPL pass"
                      className="w-28 sm:w-32 px-2.5 py-1.5 text-xs font-mono bg-white text-[#1F2328] border border-sky-300 rounded-md"
                    />
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F2328] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={otaReboot}
                      onChange={(e) => setOtaReboot(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Reboot after OTA</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFlashTransport('ota');
                    setViewMode('flasher');
                  }}
                  className="text-xs font-bold text-[#075985] hover:underline whitespace-nowrap shrink-0"
                >
                  Need HTTP `.bin` OTA (`/update`)? →
                </button>
              </div>
            )}

            {/* ArduinoDroid Horizontal Sketch Tabs Strip (Light Mode) */}
            <div className="bg-[#F1F5F9] border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 py-0.5">
                {sketches.map((sk) => {
                  const isActive = sk.id === activeSketch.id;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => {
                        setActiveId(sk.id);
                        setPyOverride(null);
                        setVerifyReport(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white text-[#075985] border-slate-300 font-bold shadow-2xs'
                          : 'bg-transparent text-slate-600 border-transparent hover:bg-white/70 hover:text-[#1F2328]'
                      }`}
                    >
                      <FileCode2
                        className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#075985]' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      <span>{sk.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleNewSketch()}
                  title="New blank sketch"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#075985] bg-white hover:bg-[#F0F9FF] border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New</span>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono text-slate-500 tabular-nums">
                  {lineCount} lines
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-md whitespace-nowrap"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-500" />}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Physical & Cyber Safety Reminder Bar */}
            <div
              className={`border-b px-3 sm:px-4 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                codeSecurity.riskLevel === 'safe'
                  ? 'bg-emerald-50/85 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <span>
                {currentBoard.logicVoltage === '5V'
                  ? 'Physical Shield: 5V board — keep USB D0/D1 clear while testing Serial & protect 3.3V sensors.'
                  : 'Physical Shield: 3.3V GPIO only — never connect 5V directly to GPIO or drive motors off MCU pins.'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {codeSecurity.findings.length > 0 ? (
                  <>
                    <span className="font-semibold text-amber-900">
                      Cyber Alert: {codeSecurity.findings[0].title}
                    </span>
                    {codeSecurity.hasSecrets && (
                      <button
                        type="button"
                        onClick={handleRedactActiveSecrets}
                        className="px-2 py-0.5 text-[11px] font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded"
                      >
                        Redact Secrets
                      </button>
                    )}
                  </>
                ) : (
                  <span className="font-mono text-emerald-800">
                    Cyber Shield: No Exposed Secrets · 100% Local
                  </span>
                )}
              </div>
            </div>

            {/* Light ArduinoDroid Code Editor with Line Numbers & Symbol Bar */}
            <LightCodeEditor
              ariaLabel="St. Joseph Code sketch editor"
              value={activeSketch.code}
              errorLines={editorErrorLines}
              warningLines={editorWarningLines}
              jumpToLine={jumpToLine}
              onChange={(nextVal) => {
                const inspected = inspectTextPayloadSecurity(nextVal);
                if (inspected.blockedReason) return;
                updateActiveSketch({ code: inspected.cleanText });
                setPyOverride(null);
                if (verifyReport) setVerifyReport(null);
                if (cloudIssues.length > 0) setCloudIssues([]);
              }}
              rows={16}
            />

            {(uploadBusy || uploadProgress > 0) && (
              <div className="w-full h-1.5 bg-slate-200">
                <div
                  className="h-full bg-[#075985] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}

            {/* ArduinoDroid-style Collapsible Output Bar & Live Compile/Upload Console */}
            <div ref={outputBarRef} className="bg-[#F8FAFC] border-t border-slate-200">
              <div className="bg-[#F1F5F9] px-3 sm:px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (bottomPane === 'output' && outputOpen) {
                        setOutputOpen(false);
                      } else {
                        setBottomPane('output');
                        setOutputOpen(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      bottomPane === 'output' && outputOpen
                        ? 'bg-white text-[#1F2328] border-slate-300 shadow-2xs'
                        : 'border-transparent text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    <span>
                      Output{editorErrorLines.length > 0 ? ` (${editorErrorLines.length} err)` : ''}
                    </span>
                    {bottomPane === 'output' && outputOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBottomPane('serial');
                      setOutputOpen(true);
                    }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      bottomPane === 'serial' && outputOpen
                        ? 'bg-white text-[#075985] border-slate-300 shadow-2xs'
                        : 'border-transparent text-slate-600 hover:text-[#1F2328]'
                    }`}
                  >
                    Serial Monitor {usbConnected ? '(Connected)' : ''}
                  </button>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`text-[11px] font-mono font-semibold truncate max-w-[240px] sm:max-w-[380px] ${
                      cloudState === 'starting' || cloudState === 'polling'
                        ? 'text-[#075985]'
                        : uploadBusy
                          ? 'text-[#075985]'
                          : editorErrorLines.length > 0 || uploadError
                            ? 'text-rose-700'
                            : cloudState === 'ready' || verifyReport?.passed
                              ? 'text-emerald-700'
                              : 'text-slate-600'
                    }`}
                  >
                    {cloudState === 'starting' || cloudState === 'polling'
                      ? `Compiling ${formatElapsedShort(cloudElapsedSec)}...`
                      : uploadBusy
                        ? `Uploading ${uploadProgress}%...`
                        : editorErrorLines.length > 0
                          ? `Error on Line ${editorErrorLines[0]}`
                          : latestCloudBin
                            ? `Ready: ${latestCloudBin.file.name}`
                            : verifyReport
                              ? verifyReport.summary
                              : 'Ready'}
                  </span>

                  {outputOpen && bottomPane === 'output' && (
                    <button
                      type="button"
                      onClick={() => void handleCopyConsoleLog()}
                      className="inline-flex items-center gap-1 rounded bg-white hover:bg-slate-50 border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700 whitespace-nowrap"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>{copiedConsoleLog ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {outputOpen && (bottomPane === 'output' ? (
                <div className="p-3.5 sm:p-4 bg-white space-y-2.5">
                  {/* Live Compilation Steps inside Output */}
                  {cloudSteps.length > 0 && (
                    <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#1F2328]">
                          {(cloudState === 'starting' || cloudState === 'polling') && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
                          )}
                          <span>Live Compilation Steps</span>
                          <span className="font-mono font-normal text-[11px] text-slate-600">
                            {cloudSteps.filter((s) => s.status === 'completed').length} / {cloudSteps.length}
                            {cloudState === 'starting' || cloudState === 'polling'
                              ? ` · ${formatElapsedShort(cloudElapsedSec)}`
                              : ''}
                          </span>
                        </div>
                        {cloudRunUrl && (
                          <a
                            href={cloudRunUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075985] hover:underline"
                          >
                            <span>Full GitHub log</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {cloudSteps.map((step, idx) => {
                          const doneOk = step.status === 'completed' && step.conclusion === 'success';
                          const doneErr =
                            step.status === 'completed' &&
                            step.conclusion &&
                            step.conclusion !== 'success' &&
                            step.conclusion !== 'skipped';
                          const running = step.status === 'in_progress';
                          const dur = formatStepDuration(step);
                          return (
                            <div
                              key={step.name}
                              className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                                doneOk
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                  : doneErr
                                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                                    : running
                                      ? 'bg-[#F0F9FF] border-sky-300 text-[#075985] font-semibold'
                                      : 'bg-white border-slate-200 text-slate-500'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {doneOk ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                                ) : doneErr ? (
                                  <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" aria-hidden="true" />
                                ) : running ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985] shrink-0" aria-hidden="true" />
                                ) : (
                                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300 text-[10px] font-mono flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                )}
                                <span className="truncate">{step.name}</span>
                              </div>
                              {dur ? (
                                <span className="font-mono text-[11px] opacity-80 shrink-0">{dur}</span>
                              ) : running ? (
                                <span className="font-mono text-[11px] text-[#075985] shrink-0">running</span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Clickable Problem Line Cards + Copy Error for AI / Web */}
                  {activeIssues.length > 0 && (
                    <div className="rounded-lg bg-rose-50/80 border border-rose-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-rose-900">
                          Problem lines found — tap a line to jump straight to it:
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyErrorForAi()}
                          className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-rose-100 border border-rose-300 px-2.5 py-1 text-[11px] font-bold text-rose-800 transition-colors"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>{copiedErrorForAi ? 'Copied for AI / Web!' : 'Copy Error for AI / Web'}</span>
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {activeIssues.map((issue, i) => (
                          <button
                            key={`${issue.level}-${issue.line}-${i}`}
                            type="button"
                            onClick={() => handleJumpToProblemLine(issue.line)}
                            className={`w-full text-left rounded-md border px-2.5 py-1.5 text-xs font-mono transition-colors flex flex-wrap items-baseline gap-2 ${
                              issue.level === 'error'
                                ? 'bg-white hover:bg-rose-100/70 border-rose-300 text-rose-900'
                                : 'bg-white hover:bg-amber-50 border-amber-300 text-amber-900'
                            }`}
                          >
                            <span
                              className={`font-bold shrink-0 ${
                                issue.level === 'error' ? 'text-rose-700' : 'text-amber-700'
                              }`}
                            >
                              Line {issue.line}
                              {issue.column ? `:${issue.column}` : ''}
                            </span>
                            <span className="break-words">{issue.message}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Freshly Compiled .bin ready right inside the code screen Output */}
                  {latestCloudBin && (() => {
                    const isStaleBin =
                      latestCloudBin.signature !== `${activeSketch.board}::${activeSketch.code}`;
                    return (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-900 font-mono break-all">
                          Compiled .bin ready: {latestCloudBin.file.name}
                        </p>
                        <p className="text-[11px] text-emerald-800 font-mono">
                          {Math.max(1, Math.round(latestCloudBin.file.size / 1024))} KB · Offset {latestCloudBin.flashOffset} · 0xE9 Verified · {latestCloudBin.compiledAt}
                          {isStaleBin ? ' · Outdated (code changed)' : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={uploadBusy}
                          onClick={() =>
                            void handleInlineFlashCompiledBin(
                              latestCloudBin.file,
                              latestCloudBin.flashOffset
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                        >
                          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Flash USB OTG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('flasher')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#075985] hover:bg-[#0c4a6e] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors"
                        >
                          <span>Open in .bin Flasher</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadLatestCloudBin}
                          className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-slate-50 border border-emerald-300 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download .bin</span>
                        </button>
                      </div>
                    </div>
                    );
                  })()}

                  {uploadError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2.5">
                      <p className="leading-relaxed break-words">{uploadError}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyErrorForAi()}
                          className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-rose-100 border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{copiedErrorForAi ? 'Copied!' : 'Copy Error for AI / Web'}</span>
                        </button>
                        {uploadEngine === 'micropython' && /micropython|repl/i.test(uploadError) && (
                          <button
                            type="button"
                            onClick={() => {
                              setFlashTransport('otg');
                              setDefaultOffsetHex(
                                activeSketch.board === 'esp32s3' || activeSketch.board === 'esp32c3'
                                  ? '0x0'
                                  : '0x1000'
                              );
                              setViewMode('flasher');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#075985] hover:bg-[#0C4A6E] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                          >
                            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open .bin Flasher</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDownloadIno}
                          className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#075985] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save .ino File</span>
                        </button>
                      </div>
                      {/usb|webusb|web serial|device|port|chrome|otg|cable|driver|blocked/i.test(uploadError) && (() => {
                        const hasMatchingCloudBin =
                          uploadEngine === 'arduino' &&
                          latestCloudBin !== null &&
                          latestCloudBin.signature === `${activeSketch.board}::${activeSketch.code}`;
                        return (
                        <UsbTroublePanel
                          webUsbSupported={webUsbSupported}
                          webSerialSupported={webSerialSupported}
                          usbApiMode={usbApiMode}
                          onChangeUsbApiMode={setUsbApiMode}
                          disabled={uploadBusy}
                          onScanAllUsb={() => {
                            if (hasMatchingCloudBin && latestCloudBin) {
                              void handleInlineFlashCompiledBin(
                                latestCloudBin.file,
                                latestCloudBin.flashOffset,
                                'all'
                              );
                            } else {
                              void handleUpload(false, 'otg', 'all');
                            }
                          }}
                          scanAllLabel={
                            hasMatchingCloudBin
                              ? 'Retry Flash (Show All USB)'
                              : 'Retry Upload (Show All USB)'
                          }
                        />
                        );
                      })()}
                    </div>
                  )}
                  {uploadSuccess && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                      <span>{uploadSuccess}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBottomPane('serial');
                          setOutputOpen(true);
                        }}
                        className="font-semibold text-[#075985] underline"
                      >
                        Open Live Serial Monitor →
                      </button>
                    </div>
                  )}
                  <div
                    ref={consoleBottomRef}
                    className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 font-mono text-[11px] sm:text-xs max-h-56 overflow-y-auto space-y-1"
                  >
                    {consoleLogs.map((l, idx) => (
                      <div
                        key={idx}
                        className={`whitespace-pre-wrap break-words ${
                          /ERROR:|fatal error:|\berror:|✕/i.test(l)
                            ? 'text-rose-700 font-semibold'
                            : /WARNING:|\bwarning:/i.test(l)
                              ? 'text-amber-700'
                              : l.includes('Done') ||
                                  l.includes('Ready') ||
                                  l.includes('Verified cleanly') ||
                                  l.includes('Passed') ||
                                  l.includes('✓') ||
                                  l.includes('Sketch uses')
                                ? 'text-emerald-700 font-medium'
                                : l.startsWith('---')
                                  ? 'text-[#075985] font-semibold pt-1'
                                  : 'text-[#1F2328]'
                        }`}
                      >
                        {l}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 sm:p-4 bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => (usbConnected ? void disconnectUsb() : void connectUsb())}
                        disabled={!usbSupported}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                          usbConnected
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-[#075985] hover:bg-[#0C4A6E] text-white disabled:opacity-50'
                        }`}
                      >
                        <Usb className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{usbConnected ? 'Disconnect USB' : 'Connect USB Board'}</span>
                      </button>

                      {usbConnected && (
                        <button
                          type="button"
                          onClick={() => void resetUsbBoard()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/30 rounded-lg whitespace-nowrap"
                          title="Pulse ESP32 EN reset pin"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reset (EN)</span>
                        </button>
                      )}

                      <select
                        aria-label="Serial baud rate"
                        value={usbBaud}
                        onChange={(e) => setUsbBaud(Number(e.target.value))}
                        disabled={usbConnected}
                        className="px-2 py-1.5 text-xs font-mono bg-[#F8FAFC] text-[#1F2328] border border-slate-300 rounded-lg"
                      >
                        <option value={9600}>9600 baud</option>
                        <option value={115200}>115200 baud</option>
                      </select>

                      <span className="text-[11px] text-slate-600">{usbStatus}</span>
                    </div>

                    <button
                      type="button"
                      onClick={clearSerialLogs}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-[#1F2328] bg-[#F1F5F9] hover:bg-slate-200 border border-slate-300 rounded-md"
                    >
                      Clear Logs
                    </button>
                  </div>

                  {!usbConnected && (
                    <UsbTroublePanel
                      compact
                      defaultOpen={/no device|error|blocked|driver|otg/i.test(usbStatus)}
                      webUsbSupported={webUsbSupported}
                      webSerialSupported={webSerialSupported}
                      usbApiMode={usbApiMode}
                      onChangeUsbApiMode={setUsbApiMode}
                      onScanAllUsb={() => void connectUsb({ filterMode: 'all' })}
                    />
                  )}

                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 h-36 overflow-y-auto font-mono text-xs space-y-0.5">
                    {serialLogs.length === 0 ? (
                      <p className="text-slate-500">
                        Click &quot;Connect USB Board&quot; to watch live Serial.println() messages here.
                      </p>
                    ) : (
                      serialLogs.slice(-60).map((entry) => (
                        <div key={entry.id} className="text-[#1F2328]">
                          <span className="text-slate-400 mr-2">{entry.time}</span>
                          <span
                            className={
                              entry.direction === 'tx'
                                ? 'text-[#075985] font-semibold'
                                : entry.direction === 'sys'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }
                          >
                            {entry.text}
                          </span>
                        </div>
                      ))
                    )}
                    <div ref={serialBottomRef} />
                  </div>

                  <form onSubmit={(e) => void handleSendSerial(e)} className="flex gap-2">
                    <input
                      type="text"
                      value={serialInput}
                      onChange={(e) => setSerialInput(e.target.value)}
                      placeholder={usbConnected ? 'Type serial command and press Enter...' : 'Connect USB first to send commands'}
                      disabled={!usbConnected}
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-[#F8FAFC] focus:bg-white text-[#1F2328] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!usbConnected || !serialInput.trim()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Slide-Over Sketches & Safe Templates Drawer (ArduinoDroid-style) */}
        {sketchesDrawerOpen && (
          <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Sketches and templates drawer">
            <div
              className="fixed inset-0 bg-slate-900/35"
              onClick={() => setSketchesDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-sm bg-white h-full border-r border-slate-200 shadow-2xl flex flex-col">
              <div className="px-4 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#1F2328]">
                    My Sketches ({sketches.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">Saved privately on your device</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleNewSketch();
                      setSketchesDrawerOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Sketch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSketchesDrawerOpen(false)}
                    aria-label="Close sketches drawer"
                    className="p-1.5 text-slate-500 hover:text-[#1F2328] rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        inoFileInputRef.current?.click();
                        setSketchesDrawerOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-[#F0F9FF] hover:text-[#075985] border border-slate-200 rounded-lg"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#075985]" />
                      <span>Open .ino</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDuplicateSketch();
                        setSketchesDrawerOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg"
                    >
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                      <span>Duplicate</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {sketches.map((sk) => {
                      const active = sk.id === activeSketch.id;
                      const editingName = renamingId === sk.id;
                      return (
                        <div
                          key={sk.id}
                          className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-1.5 transition-colors ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985]/40'
                              : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {editingName ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleCommitRename();
                              }}
                              className="flex-1 flex items-center gap-1 min-w-0"
                            >
                              <input
                                type="text"
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                onBlur={handleCommitRename}
                                autoFocus
                                className="w-full px-1.5 py-0.5 text-xs font-mono bg-white border border-[#075985] rounded"
                              />
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveId(sk.id);
                                setPyOverride(null);
                                setVerifyReport(null);
                                setSketchesDrawerOpen(false);
                              }}
                              className="flex-1 text-left min-w-0"
                            >
                              <span
                                className={`block text-xs font-mono font-semibold truncate ${
                                  active ? 'text-[#075985]' : 'text-[#1F2328]'
                                }`}
                              >
                                {sk.name}
                              </span>
                              <span className="block text-[10px] text-slate-500">
                                {sk.board.toUpperCase()}
                              </span>
                            </button>
                          )}

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartRename(sk)}
                              aria-label={`Rename ${sk.name}`}
                              className="p-1.5 text-slate-400 hover:text-[#075985] rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {sketches.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSketch(sk.id)}
                                aria-label={`Delete ${sk.name}`}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <div>
                    <p className="text-xs font-bold text-[#1F2328]">Safe Starter Templates</p>
                    <p className="text-[11px] text-slate-500">
                      Creates a new sketch with verified safe pins
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {SAFE_SNIPPETS.map((sn) => (
                      <button
                        key={sn.id}
                        type="button"
                        onClick={() => {
                          handleNewSketch(sn.code, sn.id);
                          setSketchesDrawerOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-[#F0F9FF] hover:text-[#075985] border border-slate-200 rounded-lg transition-colors"
                      >
                        + {sn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MORE VIEW 2: MICROPYTHON STUDIO */}
        {viewMode === 'mpython' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1F2328]">
                  MicroPython Output ({targetPyFile}) — {activeSketch.name}
                </h2>
                <p className="text-xs text-slate-600">
                  Live translation of your Arduino sketch, plus Stop / Reboot / Direct Upload controls.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Target Python file"
                  value={targetPyFile}
                  onChange={(e) => setTargetPyFile(e.target.value as 'main.py' | 'boot.py')}
                  className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                >
                  <option value="main.py">main.py</option>
                  <option value="boot.py">boot.py</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleReplControl('stop')}
                  disabled={uploadBusy || !usbSupported}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg disabled:opacity-50"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop (Ctrl+C)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleReplControl('reboot')}
                  disabled={uploadBusy || !usbSupported}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reboot</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpload(true, 'otg')}
                  disabled={uploadBusy || !usbSupported}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg disabled:opacity-50"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>{uploadBusy ? `Uploading ${uploadProgress}%` : `OTG Upload ${targetPyFile}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpload(true, 'ota')}
                  disabled={uploadBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/40 rounded-lg disabled:opacity-50"
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span>OTA Wi-Fi {targetPyFile}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('ide')}
                  className="px-3 py-1.5 text-xs font-semibold text-[#075985] hover:underline"
                >
                  ← Back to IDE
                </button>
              </div>
            </div>

            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <LightCodeEditor
                ariaLabel="MicroPython main.py output"
                value={effectivePython}
                onChange={(nextVal) => {
                  const inspected = inspectTextPayloadSecurity(nextVal);
                  if (!inspected.blockedReason) setPyOverride(inspected.cleanText);
                }}
                rows={16}
                accentTone="python"
              />
            </div>
          </div>
        )}

        {/* MORE VIEW 3: SAFE ESP32 .BIN FLASHER (USB OTG + WI-FI OTA) */}
        {viewMode === 'flasher' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1F2328]">Safe ESP32 .bin Flasher (OTG &amp; Wi-Fi OTA)</h2>
                <p className="text-xs text-slate-600">
                  Verifies magic bytes cleanly before flashing over USB OTG cable or local Wi-Fi `/update` OTA.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setFlashTransport('otg');
                      setFlashError('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md ${
                      flashTransport === 'otg'
                        ? 'bg-white text-[#1F2328] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Usb className="w-3.5 h-3.5 text-[#075985]" />
                    <span>USB OTG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlashTransport('ota');
                      setFlashError('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md ${
                      flashTransport === 'ota'
                        ? 'bg-white text-[#075985] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Wifi className="w-3.5 h-3.5 text-[#075985]" />
                    <span>Wi-Fi OTA (/update)</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode('ide')}
                  className="px-3 py-1.5 text-xs font-semibold text-[#075985] hover:underline"
                >
                  ← Back to IDE
                </button>
              </div>
            </div>

            <CloudCompilePanel
              sketchCode={activeSketch.code}
              sketchName={activeSketch.name}
              boardId={activeSketch.board}
              externalCompiledBins={compiledBins}
              externalLiveCompile={{
                state: cloudState,
                elapsedSec: cloudElapsedSec,
                steps: cloudSteps,
                logs: consoleLogs,
                runUrl: cloudRunUrl,
                error: uploadError,
              }}
              onBinRecordReady={(record) => {
                void registerCompiledBin(record, false);
              }}
              onCompiledBinReady={(file, offset, autoFlash) => {
                void handleCompiledBinReady(file, offset, autoFlash);
              }}
            />

            {flashTransport === 'otg' && (
              <MicropythonFirmwareGuide
                selectedOffset={defaultOffsetHex}
                onSelectOffset={setDefaultOffsetHex}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                {flashTransport === 'otg' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'MicroPython (0x1000)', hex: '0x1000' },
                        { label: 'Merged / S3 / C3 (0x0)', hex: '0x0' },
                        { label: 'App Only (0x10000)', hex: '0x10000' },
                        { label: 'Partitions (0x8000)', hex: '0x8000' },
                      ].map((o) => (
                        <button
                          key={o.hex}
                          type="button"
                          onClick={() => setDefaultOffsetHex(o.hex)}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg border ${
                            defaultOffsetHex === o.hex
                              ? 'bg-[#075985] text-white border-[#075985]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>

                    <label className="block text-xs font-semibold text-slate-700">
                      Speed
                      <select
                        value={flashBaud}
                        onChange={(e) => setFlashBaud(Number(e.target.value))}
                        className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      >
                        <option value={115200}>115200 baud (Safest for Phone OTG)</option>
                        <option value={460800}>460800 baud (Fast)</option>
                      </select>
                    </label>

                    <label className="flex items-start gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={eraseAll}
                        onChange={(e) => {
                          setEraseAll(e.target.checked);
                          setConfirmEraseArmed(false);
                        }}
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>Erase entire flash before writing (requires 2nd click confirmation)</span>
                    </label>

                    <UsbTroublePanel
                      compact
                      defaultOpen={Boolean(flashError)}
                      webUsbSupported={webUsbSupported}
                      webSerialSupported={webSerialSupported}
                      usbApiMode={usbApiMode}
                      onChangeUsbApiMode={setUsbApiMode}
                      disabled={flashBusy || flashFiles.length === 0}
                      onScanAllUsb={() => void handleStartBinFlash('all')}
                      scanAllLabel="Flash (Show All USB Devices)"
                    />
                  </>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      ESP32 Wi-Fi OTA Endpoint
                      <input
                        type="text"
                        value={otaHttpUrl}
                        onChange={(e) => setOtaHttpUrl(e.target.value)}
                        placeholder="http://192.168.4.1/update"
                        className="mt-1 w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        User (optional)
                        <input
                          type="text"
                          value={otaHttpUser}
                          onChange={(e) => setOtaHttpUser(e.target.value)}
                          placeholder="admin"
                          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">
                        Password (optional)
                        <input
                          type="password"
                          value={otaHttpPass}
                          onChange={(e) => setOtaHttpPass(e.target.value)}
                          placeholder="OTA pass"
                          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </label>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Accepts standard compiled ESP32 `.ino.bin` or `firmware.bin` images on local Wi-Fi `/update` servers (enable CORS header on board; credentials stay only in memory).
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1F2328]">Selected .bin Files ({flashFiles.length})</span>
                  <button
                    type="button"
                    onClick={() => binFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add .bin</span>
                  </button>
                  <input
                    ref={binFileInputRef}
                    type="file"
                    accept=".bin"
                    multiple
                    onChange={(e) => void handleAddBinFiles(e)}
                    className="hidden"
                  />
                </div>

                {flashFiles.length === 0 ? (
                  <div
                    onClick={() => binFileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-slate-50 cursor-pointer hover:border-[#075985]/60"
                  >
                    <Upload className="w-6 h-6 text-[#075985] mx-auto mb-2" />
                    <p className="text-xs font-semibold text-[#1F2328]">
                      Pick `.bin` firmware files — magic bytes checked automatically
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {flashFiles.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="min-w-0">
                          <span className="block font-mono font-semibold truncate">{f.file.name}</span>
                          {binSignatures[f.id] && (
                            <span className="block text-[10px] font-semibold text-emerald-700">
                              {binSignatures[f.id]}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="text"
                            aria-label={`Flash address for ${f.file.name}`}
                            value={f.addressHex}
                            onChange={(e) =>
                              setFlashFiles((prev) =>
                                prev.map((x) => (x.id === f.id ? { ...x, addressHex: e.target.value } : x))
                              )
                            }
                            className="w-20 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                          <button
                            type="button"
                            onClick={() => setFlashFiles((prev) => prev.filter((x) => x.id !== f.id))}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {flashError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
                    {flashError}
                  </div>
                )}
                {flashDoneChip && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                    Flashed {flashDoneChip} safely!
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleStartBinFlash()}
                  disabled={flashBusy || flashFiles.length === 0 || (flashTransport === 'otg' && !usbSupported)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white rounded-xl disabled:opacity-50 ${
                    confirmEraseArmed && flashTransport === 'otg'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-[#075985] hover:bg-[#0C4A6E]'
                  }`}
                >
                  {flashTransport === 'ota' ? <Wifi className="w-4 h-4" /> : <Flame className="w-4 h-4" />}
                  <span>
                    {flashBusy && flashProgress
                      ? `Flashing ${flashProgress.percent}%...`
                      : flashTransport === 'ota'
                        ? 'Upload Verified .bin via Wi-Fi OTA'
                        : confirmEraseArmed
                          ? 'Confirm Full Flash Erase & Write Now'
                          : 'Flash Verified .bin via USB OTG'}
                  </span>
                </button>

                {flashLogs.length > 0 && (
                  <div className="bg-[#F8FAFC] border border-slate-200 text-[#1F2328] rounded-xl p-3 text-xs font-mono max-h-40 overflow-y-auto space-y-1">
                    {flashLogs.map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Physical & Cyber Safety Shield Modal */}
      {safetyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="safety-shield-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                <div>
                  <h2 id="safety-shield-title" className="text-lg font-bold text-[#1F2328]">
                    St. Joseph Code — Physical &amp; Cyber Safety Shield
                  </h2>
                  <p className="text-xs text-slate-500">
                    Protects your hardware pins, your firmware files, and your privacy.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                aria-label="Close safety notice"
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'physical' as const, label: 'Physical & Electrical' },
                  { id: 'cyber' as const, label: 'Cyber & Privacy' },
                  { id: 'preflight' as const, label: 'Pre-Power Wiring Check' },
                ]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSafetyModalTab(tab.id)}
                  className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    safetyModalTab === tab.id
                      ? 'bg-[#075985] text-white'
                      : 'text-slate-700 hover:text-[#1F2328]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {safetyModalTab === 'physical' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">1. Board-Aware Pin Hazard Gate</p>
                  <p>
                    Blocks ESP32 SPI Flash pins (GPIO 6–11), ESP32-S3 PSRAM/Flash (26–32), ESP32-C3 Flash (11–17), Pico power pins (23/24/29), and ESP32 input-only OUTPUT mistakes (34–39) — even when defined via constants.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">2. 3.3V Logic &amp; External Motor Supply</p>
                  <p>
                    ESP32 and Pico pins are 3.3V only—use a resistor divider or level shifter for 5V sensors (like HC-SR04 Echo), and power motors/servos/relays from external 5V + Common GND + flyback diode.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">3. ESP32 Wi-Fi + ADC2 Conflict Guard</p>
                  <p>
                    Warns automatically if a sketch reads analog pins on ADC2 while Wi-Fi is active so sensor readings stay accurate without hardware confusion.
                  </p>
                </div>
              </div>
            )}

            {safetyModalTab === 'cyber' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">1. Zero Ads, Zero Trackers, 100% Local Execution</p>
                  <p>
                    No ad scripts, no cloud sketch storage, and no compile counters. Your code and backups stay on your own device, and Chrome prompts your permission before every USB port connection.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">2. Untrusted Code &amp; Serial Scrubbing</p>
                  <p>
                    Imported `.ino`/`.json` files are size-capped, checked against binary/null-byte spoofing, cleaned of hidden Unicode directional override characters, and all incoming USB serial logs strip ANSI terminal escape sequences.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="font-bold text-[#1F2328]">3. Firmware Binary Header &amp; Overlap Verification</p>
                  <p>
                    The `.bin` flasher verifies real ESP firmware magic bytes (`0xE9` / partition `0xAA50`), rejects disguised HTML/ZIP/PNG files, prevents overlapping flash offsets, and requires two clicks before erasing flash.
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    codeSecurity.riskLevel === 'safe'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold">
                      Live Scan of &quot;{activeSketch.name}&quot;:
                    </p>
                    {codeSecurity.hasSecrets && (
                      <button
                        type="button"
                        onClick={handleRedactActiveSecrets}
                        className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded"
                      >
                        Redact Exposed Secrets
                      </button>
                    )}
                  </div>
                  {codeSecurity.findings.length === 0 ? (
                    <p>Clean — no hardcoded Wi-Fi passwords, API tokens, or suspicious characters found.</p>
                  ) : (
                    <ul className="list-disc pl-4 space-y-1">
                      {codeSecurity.findings.map((f) => (
                        <li key={f.id}>
                          <strong>{f.title}:</strong> {f.detail}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {safetyModalTab === 'preflight' && (
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <p>
                  Quick 3-step physical check before plugging USB or turning on external power:
                </p>
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preflightUnplugged}
                    onChange={(e) => setPreflightUnplugged(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    <strong>Zero Shorts Check:</strong> 5V, 3.3V, and GND rails are wired without stray jumper whiskers touching adjacent pins.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preflightVoltageOk}
                    onChange={(e) => setPreflightVoltageOk(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    <strong>Logic Voltage Match ({currentBoard.logicVoltage}):</strong> No 5V sensor output goes directly into a 3.3V ESP32/Pico pin.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preflightGroundOk}
                    onChange={(e) => setPreflightGroundOk(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    <strong>Common Ground:</strong> External battery or 5V motor supply shares Common GND with the microcontroller board.
                  </span>
                </label>
                {preflightUnplugged && preflightVoltageOk && preflightGroundOk && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>All 3 pre-power wiring checks verified — safe to connect USB and upload!</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSafetyModalOpen(false)}
              className="w-full py-2.5 text-xs font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
            >
              Got It — Keep Coding Safely
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
