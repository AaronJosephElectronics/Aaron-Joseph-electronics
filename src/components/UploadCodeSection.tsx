import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  Flame,
  FolderOpen,
  Play,
  Plus,
  RefreshCw,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSerialHub } from '../context/SerialHubContext';
import {
  ARDUINO_PRESETS,
  convertArduinoToMicropython,
  DEFAULT_ST7735_PINS,
  St7735PinConfig,
} from '../utils/arduinoToMicropython';
import { flashEsp32FirmwareBins, FlashFileEntry } from '../utils/espWebFlasher';
import { sendMicropythonControlCommand, uploadMicropythonMainPy } from '../utils/micropythonRepl';

type StudioTab = 'converter' | 'flasher' | 'links';

const EXTERNAL_TOOL_LINKS = [
  {
    name: 'MicroPython ESP32 Firmware (.bin)',
    badge: '1-Time Setup',
    desc: 'Download the latest ESP32 GENERIC .bin firmware file here, then flash it onto your NodeMCU-32S in our ESP32 Web Flasher tab.',
    url: 'https://micropython.org/download/ESP32_GENERIC/',
    cta: 'Get MicroPython .bin',
  },
  {
    name: 'ArduinoDroid (Android App)',
    badge: 'Offline Android C++',
    desc: 'Compiles full ESP32 C++ libraries (like TFT_eSPI & BLE) directly on 64-bit Android phones. Force-stop it before using Chrome USB OTG.',
    url: 'https://play.google.com/store/apps/details?id=name.antonsmirnov.android.arduinodroid2',
    cta: 'Open Google Play',
  },
  {
    name: 'Arduino Cloud Editor',
    badge: 'Online Compiler',
    desc: 'Official browser IDE for editing and cloud-compiling Arduino & ESP32 sketches cleanly across devices.',
    url: 'https://app.arduino.cc/',
    cta: 'Open Arduino Cloud',
  },
  {
    name: 'Wokwi ESP32 & TFT Simulator',
    badge: 'Circuit Simulator',
    desc: 'Test ESP32, ST7735 TFT displays, and dual-board UART wiring virtually right in your browser before wiring real hardware.',
    url: 'https://wokwi.com/esp32',
    cta: 'Open Wokwi ESP32',
  },
  {
    name: 'Arduino IDE (Desktop)',
    badge: 'Export .bin',
    desc: 'Use Sketch -> Export Compiled Binary on PC to create .bin files you can upload anytime from your phone using our Web Flasher.',
    url: 'https://www.arduino.cc/en/software',
    cta: 'Download Arduino IDE',
  },
  {
    name: 'ESP32 Pinout Reference',
    badge: 'Wiring Guide',
    desc: 'Quick GPIO reference for NodeMCU-32S & ESP32 WROOM pins (SPI TFT, UART2 TX17/RX16, I2C 21/22, and ADC1 safe inputs).',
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
  const { usbConnected, disconnectUsb, usbSupported, usbApiMode, addSystemLog } = useSerialHub();

  const [activeTab, setActiveTab] = useState<StudioTab>('converter');

  // === Tab 1: C++ -> MicroPython Studio + OTG Uploader ===
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ARDUINO_PRESETS[0].id);
  const [cppCode, setCppCode] = useState<string>(ARDUINO_PRESETS[0].code);
  const [tftPins, setTftPins] = useState<St7735PinConfig>(DEFAULT_ST7735_PINS);
  const [showPinConfig, setShowPinConfig] = useState<boolean>(false);

  const conversion = useMemo(
    () => convertArduinoToMicropython(cppCode, tftPins),
    [cppCode, tftPins]
  );

  const [pyOverride, setPyOverride] = useState<string | null>(null);
  const effectivePython = pyOverride ?? conversion.pythonCode;
  const [copiedPy, setCopiedPy] = useState(false);

  const [replBusy, setReplBusy] = useState(false);
  const [replProgress, setReplProgress] = useState(0);
  const [replLogs, setReplLogs] = useState<string[]>([]);
  const [replError, setReplError] = useState<string>('');
  const [replSuccess, setReplSuccess] = useState<string>('');
  const inoInputRef = useRef<HTMLInputElement | null>(null);

  // === Tab 2: ESP32 .bin Web Flasher (esptool-js) ===
  const [flashFiles, setFlashFiles] = useState<FlashFileEntry[]>([]);
  const [flashBaud, setFlashBaud] = useState<number>(115200);
  const [eraseAll, setEraseAll] = useState<boolean>(false);
  const [defaultOffsetHex, setDefaultOffsetHex] = useState<string>('0x1000');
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

  const handleLoadPreset = (presetId: string) => {
    const preset = ARDUINO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setCppCode(preset.code);
    setPyOverride(null);
  };

  const handleOpenInoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCppCode(text);
    setPyOverride(null);
    e.target.value = '';
  };

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(effectivePython);
      setCopiedPy(true);
      setTimeout(() => setCopiedPy(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadMainPy = () => {
    const blob = new Blob([effectivePython], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'main.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const pushReplLog = (line: string) => {
    setReplLogs((prev) => [...prev.slice(-60), line]);
  };

  const handleUploadMicropython = async () => {
    setReplError('');
    setReplSuccess('');
    setReplLogs([]);
    setReplProgress(0);
    setReplBusy(true);

    try {
      if (usbConnected) {
        pushReplLog('Closing active Serial Monitor port so uploader can claim USB...');
        await disconnectUsb();
      }
      await uploadMicropythonMainPy({
        code: effectivePython,
        filename: 'main.py',
        mode: usbApiMode === 'webusb' ? 'webusb' : 'auto',
        onLog: pushReplLog,
        onProgress: setReplProgress,
      });
      setReplSuccess('Uploaded main.py cleanly and started on ESP32!');
      addSystemLog('Uploaded main.py via OTG MicroPython REPL', 'usb');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MicroPython upload failed.';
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
      const msg = await sendMicropythonControlCommand(
        action,
        usbApiMode === 'webusb' ? 'webusb' : 'auto'
      );
      pushReplLog(msg);
      setReplSuccess(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Control command failed.';
      setReplError(msg);
    }
  };

  const handleAddBinFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;

    const guessedEntries: FlashFileEntry[] = picked.map((file, idx) => {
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
    e.target.value = '';
  };

  const handleUpdateAddress = (id: string, addressHex: string) => {
    setFlashFiles((prev) => prev.map((f) => (f.id === id ? { ...f, addressHex } : f)));
  };

  const handleRemoveFile = (id: string) => {
    setFlashFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleStartFlash = async () => {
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
        usbMode: usbApiMode === 'webusb' ? 'webusb' : 'auto',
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

  return (
    <section id="uploader" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              Upload Your Code &amp; <strong className="font-bold">ESP32 Flasher</strong>
            </h2>
            <p className="text-base text-slate-600 mt-2 max-w-2xl">
              Convert Arduino C++ sketches into self-contained MicroPython (with inline ST7735 TFT &amp; dual-ESP32 Serial2 UART drivers) and upload straight over phone OTG—or flash any compiled <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">.bin</code> firmware.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://micropython.org/download/ESP32_GENERIC/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/30 rounded-lg transition-colors"
            >
              <span>Download MicroPython .bin</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="bg-slate-100 p-1.5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('converter')}
            className={`flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'converter'
                ? 'bg-white text-[#075985] border border-slate-200'
                : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
            <span>C++ → MicroPython &amp; OTG Upload</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flasher')}
            className={`flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'flasher'
                ? 'bg-white text-[#075985] border border-slate-200'
                : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            <Flame className="w-4 h-4" aria-hidden="true" />
            <span>ESP32 .bin Web Flasher</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('links')}
            className={`flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'links'
                ? 'bg-white text-[#075985] border border-slate-200'
                : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>External Compilers &amp; Tools</span>
          </button>
        </div>

        {/* ===================== TAB 1: C++ -> MICROPYTHON & OTG UPLOAD ===================== */}
        {activeTab === 'converter' && (
          <div className="space-y-6">
            {/* Presets Bar */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">Starter Sketches (Click to Load &amp; Convert)</p>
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

            {/* Side-by-side Editors */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left: Arduino C++ */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#1F2328]">1. Arduino C++ (.ino)</h3>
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

                <textarea
                  aria-label="Arduino C++ source code"
                  value={cppCode}
                  onChange={(e) => {
                    setCppCode(e.target.value);
                    setPyOverride(null);
                  }}
                  rows={15}
                  spellCheck={false}
                  className="w-full p-4 bg-[#1F2328] text-slate-100 text-xs font-mono leading-relaxed focus:outline-none resize-y"
                />
              </div>

              {/* Right: Converted MicroPython */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#1F2328]">2. MicroPython (main.py)</h3>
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
                      <span>main.py</span>
                    </button>
                  </div>
                </div>

                <textarea
                  aria-label="Converted MicroPython main.py code"
                  value={effectivePython}
                  onChange={(e) => setPyOverride(e.target.value)}
                  rows={15}
                  spellCheck={false}
                  className="w-full p-4 bg-[#161B22] text-emerald-200 text-xs font-mono leading-relaxed focus:outline-none resize-y"
                />
              </div>
            </div>

            {/* Libraries converted + Honest warnings */}
            {(conversion.convertedLibraries.length > 0 || conversion.warnings.length > 0) && (
              <div className="space-y-2.5">
                {conversion.convertedLibraries.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span className="font-semibold">Converted &amp; inlined cleanly into main.py:</span>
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
                      Open Web Flasher
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload & Run Controls */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2328]">
                    3. Upload &amp; Run straight on ESP32 via USB OTG
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Requires MicroPython firmware on your ESP32 (flash once in the <strong>ESP32 .bin Web Flasher</strong> tab). Writes <code className="bg-white px-1 rounded border border-slate-200">main.py</code> in ~1 second and auto-runs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleReplControl('stop')}
                    disabled={replBusy || !usbSupported}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop (Ctrl+C)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleReplControl('reboot')}
                    disabled={replBusy || !usbSupported}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reboot</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleUploadMicropython()}
                    disabled={replBusy || !usbSupported || !effectivePython.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>{replBusy ? `Uploading ${replProgress}%...` : 'Upload & Run on ESP32'}</span>
                  </button>
                </div>
              </div>

              {(replBusy || replProgress > 0) && (
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#075985] transition-all duration-200"
                    style={{ width: `${replProgress}%` }}
                  />
                </div>
              )}

              {replError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5">
                  <p className="font-semibold">{replError}</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('flasher')}
                      className="text-[#075985] font-semibold underline"
                    >
                      Go to ESP32 .bin Web Flasher →
                    </button>
                    <a
                      href="https://micropython.org/download/ESP32_GENERIC/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#075985] font-semibold underline"
                    >
                      Download MicroPython .bin →
                    </a>
                  </div>
                </div>
              )}

              {replSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                  {replSuccess}
                </div>
              )}

              {replLogs.length > 0 && (
                <div className="bg-[#1F2328] text-slate-200 rounded-lg p-3 text-xs font-mono max-h-36 overflow-y-auto space-y-0.5">
                  {replLogs.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== TAB 2: ESP32 .BIN WEB FLASHER ===================== */}
        {activeTab === 'flasher' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left controls */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h3 className="text-lg font-bold text-[#1F2328]">ESP32 .bin Firmware Flasher</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Flashes MicroPython firmware or any compiled Arduino/PlatformIO <code className="bg-white px-1 rounded border border-slate-200">.bin</code> directly to NodeMCU-32S or ESP32 over Chrome USB OTG or Desktop Web Serial.
                </p>
              </div>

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
                          ? 'bg-[#1F2328] text-white border-[#1F2328]'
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
                  Flash Speed (115200 is safest for phone OTG)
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
                <span>Erase entire flash before writing (recommended for fresh MicroPython)</span>
              </label>

              <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                <p className="font-semibold text-[#1F2328]">Bootloader Tip for NodeMCU-32S / ESP32:</p>
                <p>
                  If logs pause at <code className="bg-white px-1 rounded border border-slate-200">Connecting...</code>, hold the <strong>BOOT</strong> button on your ESP32 for 2 seconds until upload starts.
                </p>
              </div>
            </div>

            {/* Right file list & flash terminal */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2328]">Firmware Binary Files (.bin)</h4>
                  <p className="text-xs text-slate-500">Pick 1 merged/MicroPython .bin or multiple bootloader + partitions + app .bin files</p>
                </div>

                <button
                  type="button"
                  onClick={() => binInputRef.current?.click()}
                  disabled={flashBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] disabled:opacity-50 rounded-lg transition-colors"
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
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center space-y-2 bg-slate-50">
                  <Upload className="w-6 h-6 text-[#075985] mx-auto" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1F2328]">No .bin file selected yet</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Need MicroPython firmware? Download <code className="bg-white px-1 rounded border border-slate-200">ESP32_GENERIC-*.bin</code> from MicroPython.org and pick it here at offset <code className="bg-white px-1 rounded border border-slate-200">0x1000</code>.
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

              <button
                type="button"
                onClick={() => void handleStartFlash()}
                disabled={flashBusy || flashFiles.length === 0 || !usbSupported}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-xl transition-colors"
              >
                <Flame className="w-4 h-4" aria-hidden="true" />
                <span>
                  {flashBusy && flashProgress
                    ? `Flashing File ${flashProgress.fileIndex + 1}/${flashProgress.totalFiles} — ${flashProgress.percent}%`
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
                  Flashed {flashDoneChip} successfully! If you flashed MicroPython, switch to the C++ → MicroPython tab to upload and run code in 1 second.
                </div>
              )}

              {flashLogs.length > 0 && (
                <div className="bg-[#1F2328] text-slate-100 rounded-xl p-3.5 text-xs font-mono max-h-48 overflow-y-auto space-y-1">
                  {flashLogs.map((line, i) => (
                    <div key={i} className="break-words">
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== TAB 3: SUITABLE EXTERNAL COMPILERS & TOOLS ===================== */}
        {activeTab === 'links' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EXTERNAL_TOOL_LINKS.map((tool) => (
              <div
                key={tool.name}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-semibold text-[#075985] bg-white px-2.5 py-0.5 rounded border border-slate-200">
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
