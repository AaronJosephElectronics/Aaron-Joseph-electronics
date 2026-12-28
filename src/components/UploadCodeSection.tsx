import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  Flame,
  FolderOpen,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  Square,
  Terminal,
  Trash2,
  Upload,
  Usb,
  Wifi,
} from 'lucide-react';
import { LightCodeEditor } from './LightCodeEditor';
import { MicropythonFirmwareGuide } from './MicropythonFirmwareGuide';
import { StandaloneAppInstallButton } from './StandaloneAppInstall';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useSerialHub } from '../context/SerialHubContext';
import { useToolFinder, useToolTabSync } from '../context/ToolFinderContext';
import {
  ARDUINO_PRESETS,
  convertArduinoToMicropython,
  DEFAULT_ST7735_PINS,
  St7735PinConfig,
} from '../utils/arduinoToMicropython';
import {
  IDE_BOARDS,
  IdeBoardId,
  SketchVerifyReport,
  verifyArduinoSketch,
} from '../utils/arduinoSketchChecker';
import { flashEsp32FirmwareBins, FlashFileEntry } from '../utils/espWebFlasher';
import { sendMicropythonControlCommand, uploadMicropythonMainPy } from '../utils/micropythonRepl';
import { sanitizeSerialText } from '../utils/sketchSecurityGuard';
import {
  uploadBinViaHttpOta,
  uploadMicropythonViaWebReplOta,
  validateOtaTargetUrl,
} from '../utils/wifiOtaUploader';
import { CloudCompilePanel } from './CloudCompilePanel';
import { UsbTroublePanel } from './UsbTroublePanel';

type UploadWorkspaceTab = 'ide' | 'converter' | 'flasher' | 'links';

const EXTERNAL_TOOL_LINKS = [
  {
    name: 'MicroPython ESP32 Firmware (.bin)',
    badge: '1-Time Setup',
    desc: 'Download the latest ESP32 GENERIC .bin firmware file here, then flash it onto your NodeMCU-32S in our ESP32 Web Flasher.',
    url: 'https://micropython.org/download/ESP32_GENERIC/',
    cta: 'Get MicroPython .bin',
  },
  {
    name: 'ArduinoDroid (Android App)',
    badge: 'Offline Android C++',
    desc: 'Compiles full ESP32 & Arduino C++ libraries directly on 64-bit Android phones over USB OTG.',
    url: 'https://play.google.com/store/apps/details?id=name.antonsmirnov.android.arduinodroid2',
    cta: 'Open Google Play',
  },
  {
    name: 'Arduino Cloud Editor',
    badge: 'Online Compiler',
    desc: 'Official browser IDE for editing and cloud-compiling Arduino & ESP32 sketches across devices.',
    url: 'https://app.arduino.cc/',
    cta: 'Open Arduino Cloud',
  },
  {
    name: 'Wokwi ESP32 & TFT Simulator',
    badge: 'Circuit Simulator',
    desc: 'Test ESP32, Uno, ST7735 TFT displays, and sensors virtually before wiring real hardware.',
    url: 'https://wokwi.com/esp32',
    cta: 'Open Wokwi ESP32',
  },
  {
    name: 'Arduino IDE (Desktop)',
    badge: 'Export .bin',
    desc: 'Use Sketch -> Export Compiled Binary on PC to flash .hex/.bin firmware cleanly via USB.',
    url: 'https://www.arduino.cc/en/software',
    cta: 'Download Arduino IDE',
  },
  {
    name: 'ESP32 Pinout Reference',
    badge: 'Wiring Guide',
    desc: 'Quick GPIO reference for NodeMCU-32S & ESP32 WROOM pins (SPI, UART2 TX17/RX16, I²C 21/22, and ADC1).',
    url: 'https://randomnerdtutorials.com/esp32-pinout-reference-gpios/',
    cta: 'View Pinout Guide',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UploadCodeSection: React.FC = () => {
  const { isPro, setMode } = useExperienceMode();
  const {
    usbConnected,
    disconnectUsb,
    usbSupported,
    webUsbSupported,
    webSerialSupported,
    usbApiMode,
    setUsbApiMode,
    addSystemLog,
  } = useSerialHub();
  const { jumpToSection } = useToolFinder();

  const [activeTab, setActiveTab] = useState<UploadWorkspaceTab>('ide');
  useToolTabSync('uploader', setActiveTab);

  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // If user switches to Beginner Mode while inside an advanced Pro upload tool, return to the clean Arduino IDE view.
  useEffect(() => {
    if (!isPro && activeTab !== 'ide') {
      setActiveTab('ide');
      setMoreMenuOpen(false);
    }
  }, [isPro, activeTab]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [moreMenuOpen]);

  // === Shared Sketch State ===
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ARDUINO_PRESETS[0].id);
  const [selectedBoardId, setSelectedBoardId] = useState<IdeBoardId>('esp32');
  const [sketchFilename, setSketchFilename] = useState<string>('blink_serial.ino');
  const [cppCode, setCppCode] = useState<string>(ARDUINO_PRESETS[0].code);
  const [tftPins, setTftPins] = useState<St7735PinConfig>(DEFAULT_ST7735_PINS);
  const [showPinConfig, setShowPinConfig] = useState<boolean>(false);
  const [copiedSketch, setCopiedSketch] = useState(false);
  const inoInputRef = useRef<HTMLInputElement | null>(null);

  // IDE Verify & Upload console state
  const [verifyReport, setVerifyReport] = useState<SketchVerifyReport | null>(null);
  const [ideLogs, setIdeLogs] = useState<string[]>([
    'Ready — click Verify to check your code, or Upload to send to ESP32 over USB.',
  ]);

  // MicroPython / REPL state (shared by IDE Upload and Pro Converter tab)
  const conversion = useMemo(
    () => convertArduinoToMicropython(cppCode, tftPins),
    [cppCode, tftPins]
  );
  const [pyOverride, setPyOverride] = useState<string | null>(null);
  const [targetPyFile, setTargetPyFile] = useState<'main.py' | 'boot.py'>('main.py');
  const effectivePython = pyOverride ?? conversion.pythonCode;
  const [copiedPy, setCopiedPy] = useState(false);

  const [uploadTransport, setUploadTransport] = useState<'otg' | 'ota'>('otg');
  const [otaWsUrl, setOtaWsUrl] = useState('ws://192.168.4.1:8266/');
  const [otaPassword, setOtaPassword] = useState('');
  const [otaReboot, setOtaReboot] = useState(true);
  const [replBusy, setReplBusy] = useState(false);
  const [replProgress, setReplProgress] = useState(0);
  const [replLogs, setReplLogs] = useState<string[]>([]);
  const [replError, setReplError] = useState<string>('');
  const [replSuccess, setReplSuccess] = useState<string>('');

  // === Pro Tab: ESP32 .bin Web Flasher (USB OTG + Wi-Fi OTA) ===
  const [flashTransport, setFlashTransport] = useState<'otg' | 'ota'>('otg');
  const [otaHttpUrl, setOtaHttpUrl] = useState('http://192.168.4.1/update');
  const [otaHttpUser, setOtaHttpUser] = useState('');
  const [otaHttpPass, setOtaHttpPass] = useState('');
  const [flashFiles, setFlashFiles] = useState<FlashFileEntry[]>([]);
  const [flashBaud, setFlashBaud] = useState<number>(115200);
  const [eraseAll, setEraseAll] = useState<boolean>(false);
  const [defaultOffsetHex, setDefaultOffsetHex] = useState<string>('0x1000');
  const [isDraggingBin, setIsDraggingBin] = useState<boolean>(false);
  const [flashBusy, setFlashBusy] = useState<boolean>(false);
  const [flashProgress, setFlashProgress] = useState<{
    fileIndex: number;
    totalFiles: number;
    percent: number;
    chipName?: string;
  } | null>(null);
  const [flashLogs, setFlashLogs] = useState<string[]>([]);
  const [flashError, setFlashError] = useState<string>('');
  const [flashDoneChip, setFlashDoneChip] = useState<string>('');
  const binInputRef = useRef<HTMLInputElement | null>(null);

  const selectedBoard = IDE_BOARDS.find((b) => b.id === selectedBoardId) ?? IDE_BOARDS[0];
  const lineCount = useMemo(() => cppCode.split(/\r?\n/).length, [cppCode]);

  const handleLoadPreset = (presetId: string) => {
    const preset = ARDUINO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setSketchFilename(`${preset.id.replace(/-/g, '_')}.ino`);
    setCppCode(preset.code);
    setPyOverride(null);
    setVerifyReport(null);
    setReplError('');
    setReplSuccess('');
    setIdeLogs([`Loaded "${preset.title}" (${preset.code.split(/\r?\n/).length} lines).`]);
  };

  const handleOpenInoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setSketchFilename(file.name);
    setCppCode(text);
    setPyOverride(null);
    setVerifyReport(null);
    setIdeLogs([`Opened file "${file.name}". Click Verify or Upload when ready.`]);
    e.target.value = '';
  };

  const handleDownloadIno = () => {
    const safeName = sketchFilename.endsWith('.ino') ? sketchFilename : `${sketchFilename}.ino`;
    const blob = new Blob([cppCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(cppCode);
      setCopiedSketch(true);
      window.setTimeout(() => setCopiedSketch(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(effectivePython);
      setCopiedPy(true);
      window.setTimeout(() => setCopiedPy(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadMainPy = () => {
    const blob = new Blob([effectivePython], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = targetPyFile;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const pushReplLog = (line: string) => {
    setReplLogs((prev) => [...prev.slice(-60), line]);
    setIdeLogs((prev) => [...prev.slice(-60), line]);
  };

  const handleVerifySketch = (): SketchVerifyReport => {
    const report = verifyArduinoSketch(cppCode, selectedBoardId);
    setVerifyReport(report);
    const lines: string[] = [
      `Verifying "${sketchFilename}" for ${selectedBoard.label}...`,
      ...report.diagnostics.map((d) =>
        d.level === 'error'
          ? `ERROR: ${d.message}`
          : d.level === 'warn'
            ? `WARNING: ${d.message}`
            : d.message
      ),
    ];
    setIdeLogs(lines);
    return report;
  };

  const handleUploadMicropython = async (
    runVerifyFirst = false,
    forcedMode?: 'otg' | 'ota',
    filterMode: 'serial-chips' | 'all' = 'serial-chips'
  ) => {
    const mode = forcedMode ?? uploadTransport;
    setReplError('');
    setReplSuccess('');
    setReplProgress(0);

    if (runVerifyFirst) {
      const report = handleVerifySketch();
      if (!report.passed) {
        setReplError('Fix the syntax errors listed below before uploading.');
        return;
      }

      if (!selectedBoard.directWebUpload) {
        setIdeLogs((prev) => [
          ...prev,
          `Note: ${selectedBoard.label} uses compiled C++ firmware — click "Download .ino" to flash with Arduino IDE or ArduinoDroid.`,
        ]);
        return;
      }
    }

    if (mode === 'ota') {
      const urlCheck = validateOtaTargetUrl(otaWsUrl, 'ws');
      if (!urlCheck.valid) {
        setReplError(urlCheck.reason || 'Enter a valid local Wi-Fi WebREPL address.');
        return;
      }

      setReplLogs([]);
      setReplBusy(true);
      setIdeLogs([`Starting Wi-Fi WebREPL OTA upload to ${urlCheck.normalizedUrl}...`]);

      try {
        await uploadMicropythonViaWebReplOta({
          wsUrl: urlCheck.normalizedUrl,
          password: otaPassword,
          filename: targetPyFile,
          code: effectivePython,
          softReboot: otaReboot,
          onLog: pushReplLog,
          onProgress: setReplProgress,
        });
        setReplSuccess(
          `Done uploading wirelessly via Wi-Fi OTA! ${targetPyFile} is now running on your ${selectedBoard.label}.`
        );
        addSystemLog(`Uploaded ${targetPyFile} via Wi-Fi OTA`, 'wifi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Wi-Fi OTA upload failed.';
        setReplProgress(0);
        setReplError(msg);
        pushReplLog(`Error: ${sanitizeSerialText(msg)}`);
      } finally {
        setReplBusy(false);
      }
      return;
    }

    if (!usbSupported) {
      setReplError(
        'Direct USB OTG upload requires Chrome or Edge on Desktop, or Chrome on Android with a USB OTG cable (or switch to OTA Wi-Fi).'
      );
      setIdeLogs((prev) => [
        ...prev,
        'Browser notice: Web Serial / WebUSB is not available in this browser. Use Wi-Fi OTA or download .ino.',
      ]);
      return;
    }

    setReplLogs([]);
    setReplBusy(true);
    setIdeLogs([`Preparing "${sketchFilename}" for ${selectedBoard.label} over USB OTG...`]);

    try {
      if (usbConnected) {
        pushReplLog('Pausing Serial Monitor so uploader can access USB port...');
        await disconnectUsb();
      }
      await uploadMicropythonMainPy({
        code: effectivePython,
        filename: targetPyFile,
        mode: usbApiMode,
        filterMode,
        onLog: pushReplLog,
        onProgress: setReplProgress,
      });
      setReplSuccess(`Done uploading over USB OTG! ${targetPyFile} is now running on your ${selectedBoard.label}.`);
      addSystemLog(`Uploaded ${targetPyFile} via USB OTG`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setReplProgress(0);
      setReplError(msg);
      pushReplLog(`Error: ${msg}`);
    } finally {
      setReplBusy(false);
    }
  };

  const handleReplControl = async (action: 'stop' | 'reboot') => {
    setReplError('');
    try {
      if (usbConnected) {
        await disconnectUsb();
      }
      const msg = await sendMicropythonControlCommand(action, usbApiMode);
      pushReplLog(msg);
      setReplSuccess(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Control command failed.';
      setReplError(msg);
    }
  };

  const processBinFileList = (picked: File[]) => {
    if (picked.length === 0) return;

    const validFiles = picked.filter((file) => file.name.toLowerCase().endsWith('.bin'));
    const skippedIno = picked.find((file) => file.name.toLowerCase().endsWith('.ino'));
    if (validFiles.length === 0) {
      setFlashError(
        skippedIno
          ? `"${skippedIno.name}" is an Arduino source file (.ino), not a compiled .bin firmware image. Download a MicroPython .bin above (1-time setup) or export a .bin from Arduino IDE (Sketch → Export Compiled Binary).`
          : 'Only compiled .bin firmware files can be flashed here.'
      );
      return;
    }

    setFlashError('');
    const guessedEntries: FlashFileEntry[] = validFiles.map((file, idx) => {
      const lower = file.name.toLowerCase();
      let addr = defaultOffsetHex;
      if (lower.includes('bootloader')) addr = '0x1000';
      else if (lower.includes('partition')) addr = '0x8000';
      else if (lower.includes('boot_app')) addr = '0xe000';
      else if (lower.includes('.ino.bin') || lower.includes('firmware') || lower.includes('app')) {
        addr = lower.includes('merged') ? '0x0' : picked.length > 1 ? '0x10000' : defaultOffsetHex;
      } else if (picked.length === 1 && lower.includes('esp32')) {
        addr = defaultOffsetHex;
      }
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        addressHex: addr,
      };
    });

    setFlashFiles((prev) => [...prev, ...guessedEntries]);
  };

  const handleAddBinFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    processBinFileList(picked);
    e.target.value = '';
  };

  const handleUpdateAddress = (id: string, addressHex: string) => {
    setFlashFiles((prev) => prev.map((f) => (f.id === id ? { ...f, addressHex } : f)));
  };

  const handleRemoveFile = (id: string) => {
    setFlashFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleStartFlash = async (filterMode: 'serial-chips' | 'all' = 'serial-chips') => {
    if (flashFiles.length === 0) return;

    if (flashTransport === 'ota') {
      const urlCheck = validateOtaTargetUrl(otaHttpUrl, 'http');
      if (!urlCheck.valid) {
        setFlashError(urlCheck.reason || 'Enter a valid local Wi-Fi OTA URL.');
        return;
      }

      const appEntry =
        flashFiles.find((f) => {
          const n = f.file.name.toLowerCase();
          return !n.includes('bootloader') && !n.includes('partition') && !n.includes('boot_app');
        }) ?? flashFiles[0];

      setFlashError('');
      setFlashDoneChip('');
      setFlashLogs([`Starting Wi-Fi HTTP OTA for "${appEntry.file.name}"...`]);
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
        addSystemLog(`Flashed ${appEntry.file.name} via Wi-Fi OTA`, 'wifi');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Wi-Fi OTA flash failed.';
        setFlashError(msg);
        setFlashLogs((prev) => [...prev.slice(-100), `Error: ${sanitizeSerialText(msg)}`]);
      } finally {
        setFlashBusy(false);
      }
      return;
    }

    setFlashError('');
    setFlashDoneChip('');
    setFlashLogs([]);
    setFlashProgress({ fileIndex: 0, totalFiles: flashFiles.length, percent: 0 });
    setFlashBusy(true);

    try {
      if (usbConnected) {
        setFlashLogs(['Closing active Serial Monitor link before flashing...']);
        await disconnectUsb();
      }

      const chipName = await flashEsp32FirmwareBins({
        files: flashFiles,
        baudRate: flashBaud,
        eraseAll,
        usbMode: usbApiMode,
        filterMode,
        onLog: (line) => setFlashLogs((prev) => [...prev.slice(-100), line]),
        onProgress: (info) => setFlashProgress(info),
      });
      setFlashDoneChip(chipName);
      addSystemLog(`Flashed ${flashFiles.length} .bin file(s) to ${chipName}`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Flashing failed.';
      setFlashError(msg);
      setFlashLogs((prev) => [...prev.slice(-100), `Error: ${msg}`]);
    } finally {
      setFlashBusy(false);
    }
  };

  const handleCompiledBinReady = async (file: File, flashOffset: string, autoFlash: boolean) => {
    const entry: FlashFileEntry = {
      id: `cloud-${Date.now()}`,
      file,
      addressHex: flashOffset,
    };
    setFlashTransport('otg');
    setDefaultOffsetHex(flashOffset);
    setFlashFiles([entry]);
    setFlashError('');
    setFlashDoneChip('');
    setFlashLogs([`Loaded cloud-compiled "${file.name}" at offset ${flashOffset}.`]);

    if (!autoFlash) return;

    setFlashProgress({ fileIndex: 0, totalFiles: 1, percent: 0 });
    setFlashBusy(true);
    try {
      if (usbConnected) {
        setFlashLogs((prev) => [...prev, 'Closing active Serial Monitor link before flashing...']);
        await disconnectUsb();
      }
      const chipName = await flashEsp32FirmwareBins({
        files: [entry],
        baudRate: flashBaud,
        eraseAll: false,
        usbMode: usbApiMode,
        onLog: (line) => setFlashLogs((prev) => [...prev.slice(-100), line]),
        onProgress: (info) => setFlashProgress(info),
      });
      setFlashDoneChip(chipName);
      addSystemLog(`Flashed cloud-compiled ${file.name} to ${chipName}`, 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Flashing failed.';
      setFlashError(msg);
      setFlashLogs((prev) => [...prev.slice(-100), `Error: ${msg}`]);
    } finally {
      setFlashBusy(false);
    }
  };

  const PRO_MORE_OPTIONS: Array<{ id: UploadWorkspaceTab; label: string; desc: string }> = [
    { id: 'ide', label: 'Arduino IDE Editor', desc: 'Simple toolbar, Verify & 1-click Upload' },
    { id: 'converter', label: 'MicroPython Studio (main.py)', desc: 'Full C++ → Python converter & REPL controls' },
    { id: 'flasher', label: 'ESP32 .bin Binary Flasher', desc: 'Multi-file bootloader/app esptool flasher' },
    { id: 'links', label: 'External Compilers & Setup', desc: 'ArduinoDroid, Arduino IDE, Cloud & Wokwi' },
  ];

  const activeTabMeta = PRO_MORE_OPTIONS.find((o) => o.id === activeTab) ?? PRO_MORE_OPTIONS[0];

  return (
    <section id="uploader" className="py-14 lg:py-16 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Header + Pro "More" Menu */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              Upload Your <strong className="font-bold">Code</strong>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
              {activeTab === 'ide'
                ? 'Pick your board, click Verify to check syntax, and Upload directly over USB — just like Arduino IDE & ArduinoDroid.'
                : activeTabMeta.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            <StandaloneAppInstallButton app="code" className="shrink-0" />
            {isPro ? (
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  aria-expanded={moreMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 max-w-full px-3.5 py-2 text-xs font-semibold text-[#1F2328] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <MoreHorizontal className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">More Tools</span>
                  <span className="hidden sm:inline">
                    More: {activeTab === 'ide' ? 'MicroPython / .bin / IDE' : activeTabMeta.label}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {moreMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 bg-black/40 z-40 sm:hidden"
                      onClick={() => setMoreMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div
                      role="menu"
                      className="fixed inset-x-3 bottom-3 z-50 max-h-[75vh] overflow-y-auto rounded-2xl sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 sm:max-h-[80vh] sm:rounded-xl bg-white border border-slate-200 shadow-xl p-2 sm:p-1.5 space-y-1"
                    >
                      <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 sm:hidden">
                        <span className="text-xs font-bold text-[#1F2328]">More Pro Tools</span>
                        <button
                          type="button"
                          onClick={() => setMoreMenuOpen(false)}
                          aria-label="Close More Tools menu"
                          className="p-1 text-slate-500 hover:text-slate-800 rounded text-xs font-semibold"
                        >
                          Done
                        </button>
                      </div>
                      {PRO_MORE_OPTIONS.map((opt) => {
                        const active = activeTab === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            onClick={() => {
                              setActiveTab(opt.id);
                              setMoreMenuOpen(false);
                            }}
                            className={`w-full text-left rounded-lg px-3 py-2.5 sm:py-2 transition-colors ${
                              active
                                ? 'bg-[#F0F9FF] text-[#075985] border border-[#075985]/30'
                                : 'hover:bg-slate-50 text-[#1F2328] border border-transparent'
                            }`}
                          >
                            <span className="block text-xs font-bold">{opt.label}</span>
                            <span className="block text-[11px] text-slate-500 mt-0.5">{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('pro');
                  setActiveTab('converter');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#075985] bg-[#F8FAFC] border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                title="Switch to Pro mode to access MicroPython converter and .bin firmware flasher"
              >
                <MoreHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>MicroPython &amp; .bin (Pro)</span>
              </button>
            )}
          </div>
        </div>

        {/* ===================== DEFAULT / BEGINNER VIEW: ARDUINO IDE STYLE ===================== */}
        {activeTab === 'ide' && (
          <div className="rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-xs">
            {/* Classic Clean Arduino IDE Top Toolbar */}
            <div className="bg-[#F1F5F9] border-b border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              {/* Left: Primary Actions (Verify, Upload, Examples, Open, Save) */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleVerifySketch}
                  disabled={replBusy}
                  title="Check code syntax and pin safety"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Verify</span>
                </button>

                <div className="inline-flex items-center p-0.5 bg-slate-200/80 rounded-lg border border-slate-300 shrink-0" role="group" aria-label="Upload mode">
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
                  onClick={() => void handleUploadMicropython(true)}
                  disabled={replBusy}
                  title={
                    !selectedBoard.directWebUpload
                      ? 'Verify sketch & prepare .ino download'
                      : uploadTransport === 'ota'
                        ? 'Verify & Upload code wirelessly over Wi-Fi OTA'
                        : 'Verify & Upload code to ESP32 over USB OTG'
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {replBusy ? (
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : uploadTransport === 'ota' ? (
                    <Wifi className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {replBusy
                      ? `Uploading ${replProgress}%`
                      : !selectedBoard.directWebUpload
                        ? 'Check & Download .ino'
                        : uploadTransport === 'ota'
                          ? 'Upload OTA'
                          : 'Upload OTG'}
                  </span>
                </button>

                <div className="hidden sm:block h-5 w-px bg-slate-300 mx-0.5" aria-hidden="true" />

                {/* Starter Sketch Picker Dropdown */}
                <select
                  aria-label="Choose starter sketch"
                  value={selectedPresetId}
                  onChange={(e) => handleLoadPreset(e.target.value)}
                  className="px-2.5 py-2 text-xs font-semibold text-[#1F2328] bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] max-w-[200px]"
                >
                  {ARDUINO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      Example: {p.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => inoInputRef.current?.click()}
                  title="Open an .ino file from your phone or computer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                  <span>Open .ino</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadIno}
                  title="Save sketch as .ino file"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Save .ino</span>
                </button>

                <input
                  ref={inoInputRef}
                  type="file"
                  accept=".ino,.cpp,.c,.h,.txt"
                  onChange={(e) => void handleOpenInoFile(e)}
                  className="hidden"
                />
              </div>

              {/* Right: Board Selector + Serial Monitor button */}
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <select
                  aria-label="Select target board"
                  value={selectedBoardId}
                  onChange={(e) => {
                    setSelectedBoardId(e.target.value as IdeBoardId);
                    setVerifyReport(null);
                  }}
                  className="min-w-0 max-w-full flex-1 sm:flex-initial px-2.5 py-2 text-xs font-semibold text-[#1F2328] bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985]"
                >
                  {IDE_BOARDS.map((b) => (
                    <option key={b.id} value={b.id}>
                      Board: {b.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => jumpToSection('hubs')}
                  title="Open Serial Monitor"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#075985] bg-white hover:bg-[#F0F9FF] border border-[#075985]/35 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Serial Monitor</span>
                </button>
              </div>
            </div>

            {/* Wi-Fi OTA Settings Strip */}
            {uploadTransport === 'ota' && (
              <div className="bg-[#F0F9FF] border-b border-sky-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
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
              </div>
            )}

            {/* Browser USB notice if unsupported */}
            {!usbSupported && uploadTransport === 'otg' && selectedBoard.directWebUpload && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Direct USB OTG upload needs <strong>Chrome or Edge</strong> (Desktop or Android OTG). Or switch to <strong>OTA Wi-Fi</strong> or click <strong>Save .ino</strong>.
                </span>
              </div>
            )}

            {/* Sketch Tab Bar (Light Mode) */}
            <div className="bg-[#F1F5F9] border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileCode2 className="w-3.5 h-3.5 text-[#075985] shrink-0" aria-hidden="true" />
                <span className="text-xs font-mono font-bold text-[#1F2328] truncate">
                  {sketchFilename}
                </span>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  ({lineCount} lines)
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleCopySketch()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-md whitespace-nowrap shrink-0"
              >
                {copiedSketch ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-500" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Clean Light ArduinoDroid Code Editor */}
            <LightCodeEditor
              ariaLabel="Arduino sketch editor"
              value={cppCode}
              onChange={(nextVal) => {
                setCppCode(nextVal);
                setPyOverride(null);
                if (verifyReport) setVerifyReport(null);
              }}
              rows={15}
            />

            {/* IDE Upload Progress Bar */}
            {(replBusy || replProgress > 0) && (
              <div className="w-full h-1.5 bg-slate-200">
                <div
                  className="h-full bg-[#075985] transition-all duration-200"
                  style={{ width: `${replProgress}%` }}
                />
              </div>
            )}

            {/* Classic ArduinoDroid Light Output Console */}
            <div className="bg-[#F8FAFC] border-t border-slate-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                  Output Console · {selectedBoard.shortNote}
                </span>

                {verifyReport && (
                  <span
                    className={`text-xs font-semibold ${
                      verifyReport.passed ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {verifyReport.summary}
                  </span>
                )}
              </div>

              {replError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2.5">
                  <p className="leading-relaxed">{replError}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('pro');
                        setFlashTransport('otg');
                        setDefaultOffsetHex(
                          selectedBoardId === 'esp32s3' || selectedBoardId === 'esp32c3'
                            ? '0x0'
                            : '0x1000'
                        );
                        setActiveTab('flasher');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#075985] hover:bg-[#0C4A6E] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Cloud Compile / .bin Flasher</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadIno}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-slate-50 border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#075985] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save .ino</span>
                    </button>
                  </div>
                  {/usb|webusb|web serial|device|port|chrome|otg|cable|driver|blocked/i.test(replError) && (
                    <UsbTroublePanel
                      webUsbSupported={webUsbSupported}
                      webSerialSupported={webSerialSupported}
                      usbApiMode={usbApiMode}
                      onChangeUsbApiMode={setUsbApiMode}
                      disabled={replBusy}
                      onScanAllUsb={() => void handleUploadMicropython(false, 'otg', 'all')}
                      scanAllLabel="Retry Upload (Show All USB)"
                    />
                  )}
                </div>
              )}

              {replSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                  <span>{replSuccess}</span>
                  <button
                    type="button"
                    onClick={() => jumpToSection('hubs')}
                    className="font-semibold text-[#075985] underline whitespace-nowrap"
                  >
                    Open Serial Monitor →
                  </button>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono text-xs max-h-32 overflow-y-auto space-y-1">
                {ideLogs.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith('ERROR:')
                        ? 'text-rose-700 font-semibold'
                        : line.startsWith('WARNING:')
                          ? 'text-amber-700'
                          : line.includes('Ready') || line.includes('cleanly') || line.includes('Done')
                            ? 'text-emerald-700 font-medium'
                            : 'text-[#1F2328]'
                    }
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===================== PRO MORE TOOL 1: MICROPYTHON & MAIN.PY CONVERTER ===================== */}
        {isPro && activeTab === 'converter' && (
          <div className="space-y-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  Starter Sketches (C++ → Self-Contained MicroPython)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPinConfig((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    <span>ST7735 TFT Pins</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => inoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#075985] bg-white hover:bg-sky-50 border border-[#075985]/30 rounded-lg"
                  >
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Load .ino File</span>
                  </button>
                  <input
                    ref={inoInputRef}
                    type="file"
                    accept=".ino,.cpp,.c,.h,.txt"
                    onChange={(e) => void handleOpenInoFile(e)}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ARDUINO_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleLoadPreset(preset.id)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#F0F9FF] border-[#075985]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#1F2328]">{preset.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{preset.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {showPinConfig && (
                <div className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  {(['sck', 'mosi', 'cs', 'dc', 'rst'] as const).map((pinKey) => (
                    <label key={pinKey} className="block">
                      <span className="font-semibold text-slate-700 uppercase">TFT {pinKey} GPIO</span>
                      <input
                        type="number"
                        min={0}
                        max={39}
                        value={tftPins[pinKey]}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setTftPins((prev) => ({ ...prev, [pinKey]: val }));
                          setPyOverride(null);
                        }}
                        className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-[#1F2328]"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#1F2328]">Arduino C++ ({sketchFilename})</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPyOverride(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#075985] bg-white hover:bg-sky-50 border border-[#075985]/30 rounded-md"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    <span>Re-sync Python</span>
                  </button>
                </div>
                <LightCodeEditor
                  ariaLabel="Arduino C++ source code"
                  value={cppCode}
                  onChange={(nextVal) => {
                    setCppCode(nextVal);
                    setPyOverride(null);
                  }}
                  rows={14}
                  showSymbolBar={false}
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#1F2328]">MicroPython Output</h3>
                    <select
                      aria-label="MicroPython target filename"
                      value={targetPyFile}
                      onChange={(e) => setTargetPyFile(e.target.value as 'main.py' | 'boot.py')}
                      className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                    >
                      <option value="main.py">main.py</option>
                      <option value="boot.py">boot.py</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyPython()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md"
                    >
                      {copiedPy ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedPy ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadMainPy}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>{targetPyFile}</span>
                    </button>
                  </div>
                </div>
                <LightCodeEditor
                  ariaLabel="Converted MicroPython code"
                  value={effectivePython}
                  onChange={(nextVal) => setPyOverride(nextVal)}
                  rows={14}
                  accentTone="python"
                  showSymbolBar={false}
                />
              </div>
            </div>

            {(conversion.convertedLibraries.length > 0 || conversion.warnings.length > 0) && (
              <div className="space-y-2.5">
                {conversion.convertedLibraries.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span className="font-semibold">Converted &amp; inlined:</span>
                    {conversion.convertedLibraries.map((lib) => (
                      <span
                        key={lib}
                        className="px-2 py-0.5 rounded bg-white border border-emerald-300 font-medium"
                      >
                        {lib}
                      </span>
                    ))}
                  </div>
                )}

                {conversion.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{w}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('flasher')}
                      className="shrink-0 font-semibold text-[#075985] underline"
                    >
                      Open .bin Flasher
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2328]">
                    Upload {targetPyFile} &amp; REPL Controls (USB OTG / Web Serial)
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Requires MicroPython firmware flashed once onto your ESP32.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleReplControl('stop')}
                    disabled={replBusy || !usbSupported}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop (Ctrl+C)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleReplControl('reboot')}
                    disabled={replBusy || !usbSupported}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reboot</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleUploadMicropython(false)}
                    disabled={replBusy || !usbSupported || !effectivePython.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>{replBusy ? `Uploading ${replProgress}%...` : `Upload ${targetPyFile}`}</span>
                  </button>
                </div>
              </div>

              {replLogs.length > 0 && (
                <div className="bg-white border border-slate-200 text-[#1F2328] rounded-lg p-3 text-xs font-mono max-h-36 overflow-y-auto space-y-0.5">
                  {replLogs.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== PRO MORE TOOL 2: ESP32 .BIN WEB FLASHER ===================== */}
        {isPro && activeTab === 'flasher' && (
          <div className="space-y-5">
            <CloudCompilePanel
              sketchCode={cppCode}
              sketchName={sketchFilename}
              boardId={selectedBoardId}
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
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">ESP32 .bin Flasher (OTG &amp; Wi-Fi OTA)</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Flashes firmware <code className="bg-white px-1 rounded border border-slate-200">.bin</code> files over USB OTG cable or wirelessly via ESP32 HTTP OTA (<code className="bg-white px-1 rounded border border-slate-200">/update</code>).
                  </p>
                </div>

                <div className="inline-flex w-full p-0.5 bg-slate-200/80 border border-slate-300 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setFlashTransport('otg');
                      setFlashError('');
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md ${
                      flashTransport === 'otg' ? 'bg-white text-[#1F2328] shadow-2xs' : 'text-slate-600'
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
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md ${
                      flashTransport === 'ota' ? 'bg-white text-[#075985] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Wifi className="w-3.5 h-3.5 text-[#075985]" />
                    <span>Wi-Fi OTA</span>
                  </button>
                </div>
              </div>

              {flashTransport === 'otg' ? (
                <>
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-slate-700">Default Offset Preset</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'MicroPython ESP32 (0x1000)', hex: '0x1000' },
                        { label: 'Merged / S3 / C3 (0x0)', hex: '0x0' },
                        { label: 'App Only (0x10000)', hex: '0x10000' },
                        { label: 'Partitions (0x8000)', hex: '0x8000' },
                      ].map((opt) => (
                        <button
                          key={opt.hex}
                          type="button"
                          onClick={() => setDefaultOffsetHex(opt.hex)}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                            defaultOffsetHex === opt.hex
                              ? 'bg-[#075985] text-white border-[#075985]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="flasher-baud" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Flash Speed (115200 safest for Android OTG)
                    </label>
                    <select
                      id="flasher-baud"
                      value={flashBaud}
                      onChange={(e) => setFlashBaud(Number(e.target.value))}
                      disabled={flashBusy}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1F2328]"
                    >
                      <option value={115200}>115200 baud (Best for Android OTG)</option>
                      <option value={460800}>460800 baud (Fast)</option>
                      <option value={921600}>921600 baud (Turbo PC)</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eraseAll}
                      onChange={(e) => setEraseAll(e.target.checked)}
                      disabled={flashBusy}
                      className="rounded border-slate-300 text-[#075985] focus:ring-[#075985]"
                    />
                    <span>Erase entire flash before writing</span>
                  </label>

                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                    <p className="font-semibold text-[#1F2328]">Bootloader Tip for ESP32:</p>
                    <p>
                      If logs pause at <code className="bg-white px-1 rounded border border-slate-200">Connecting...</code>, hold the <strong>BOOT</strong> button for 2 seconds until flashing begins.
                    </p>
                  </div>

                  <UsbTroublePanel
                    compact
                    defaultOpen={Boolean(flashError)}
                    webUsbSupported={webUsbSupported}
                    webSerialSupported={webSerialSupported}
                    usbApiMode={usbApiMode}
                    onChangeUsbApiMode={setUsbApiMode}
                    disabled={flashBusy || flashFiles.length === 0}
                    onScanAllUsb={() => void handleStartFlash('all')}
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
                      className="mt-1 w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-[#1F2328]"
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
                        className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-[#1F2328]"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Password (optional)
                      <input
                        type="password"
                        value={otaHttpPass}
                        onChange={(e) => setOtaHttpPass(e.target.value)}
                        placeholder="OTA pass"
                        className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-[#1F2328]"
                      />
                    </label>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Pushes a verified app `.bin` straight to an ESP32 `WebServer` / `ElegantOTA` `/update` endpoint over your local router Wi-Fi (enable CORS header on board; credentials are never stored).
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2328]">Firmware Binary Files (.bin)</h4>
                  <p className="text-xs text-slate-500">Drop or pick 1 merged .bin or multiple bootloader + partitions + app files</p>
                </div>

                <button
                  type="button"
                  onClick={() => binInputRef.current?.click()}
                  disabled={flashBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Choose .bin File(s)</span>
                </button>
                <input
                  ref={binInputRef}
                  type="file"
                  accept=".bin,application/octet-stream"
                  multiple
                  onChange={handleAddBinFiles}
                  className="hidden"
                />
              </div>

              {flashFiles.length === 0 ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingBin(true);
                  }}
                  onDragLeave={() => setIsDraggingBin(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingBin(false);
                    processBinFileList(Array.from(e.dataTransfer.files));
                  }}
                  onClick={() => binInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center space-y-2 cursor-pointer transition-colors ${
                    isDraggingBin
                      ? 'border-[#075985] bg-[#F0F9FF]'
                      : 'border-slate-300 bg-slate-50 hover:border-[#075985]/60'
                  }`}
                >
                  <Upload className="w-6 h-6 text-[#075985] mx-auto" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1F2328]">
                    Drop .bin file(s) here or click to browse
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Offsets auto-detect bootloader (`0x1000`), partitions (`0x8000`), app (`0x10000`), or merged (`0x0`).
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {flashFiles.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1F2328] truncate">{item.file.name}</p>
                        <p className="text-[11px] text-slate-500">{formatBytes(item.file.size)}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-[11px] text-slate-600 font-semibold">
                          Offset:
                          <input
                            type="text"
                            value={item.addressHex}
                            onChange={(e) => handleUpdateAddress(item.id, e.target.value)}
                            disabled={flashBusy}
                            className="ml-1.5 w-24 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-[#1F2328]"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(item.id)}
                          disabled={flashBusy}
                          aria-label={`Remove ${item.file.name}`}
                          className="p-1.5 text-slate-500 hover:text-rose-600 disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {flashTransport === 'otg' && !usbSupported && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  Direct USB OTG flashing requires Chrome or Edge on Desktop or Android USB OTG (or switch to Wi-Fi OTA).
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleStartFlash()}
                disabled={flashBusy || flashFiles.length === 0 || (flashTransport === 'otg' && !usbSupported)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-xl transition-colors"
              >
                {flashTransport === 'ota' ? (
                  <Wifi className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Flame className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {flashBusy && flashProgress
                    ? `Flashing File ${flashProgress.fileIndex + 1}/${flashProgress.totalFiles} — ${flashProgress.percent}%`
                    : flashTransport === 'ota'
                      ? 'Upload Verified .bin via Wi-Fi OTA'
                      : 'Flash Firmware to ESP32 (USB OTG)'}
                </span>
              </button>

              {flashProgress && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>{flashProgress.chipName ? `Target: ${flashProgress.chipName}` : 'Preparing...'}</span>
                    <span>{flashProgress.percent}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#075985] transition-all duration-150"
                      style={{ width: `${flashProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {flashError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
                  {flashError}
                </div>
              )}

              {flashDoneChip && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                  Flashed {flashDoneChip} successfully!
                </div>
              )}

              {flashLogs.length > 0 && (
                <div className="bg-[#F8FAFC] border border-slate-200 text-[#1F2328] rounded-xl p-3.5 text-xs font-mono max-h-48 overflow-y-auto space-y-1">
                  {flashLogs.map((line, i) => (
                    <div key={i} className="break-words">
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          </div>
        )}

        {/* ===================== PRO MORE TOOL 3: EXTERNAL COMPILERS & SETUP ===================== */}
        {isPro && activeTab === 'links' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EXTERNAL_TOOL_LINKS.map((tool) => (
              <div
                key={tool.name}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-[#075985]">
                    {tool.badge}
                  </span>
                  <h3 className="text-base font-bold text-[#1F2328]">{tool.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{tool.desc}</p>
                </div>

                <a
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors"
                >
                  <span>{tool.cta}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
