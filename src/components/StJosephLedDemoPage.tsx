import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bluetooth,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  Flame,
  Layers,
  Lightbulb,
  Loader2,
  Palette,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Usb,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  buildAiPatternPrompt,
  BUILTIN_EFFECTS,
  ColorOrder,
  DEFAULT_MAKER_PRESETS,
  EffectId,
  estimatePowerDraw,
  evaluateVirtualStripColors,
  EXAMPLE_CUSTOM_CODE,
  extractColorsFromPreset,
  FlashMethod,
  INITIAL_CUSTOM_COLORS,
  LED_BOARDS,
  LED_STRIPS,
  LedBoardId,
  LedStripId,
  MAKER_PIXEL_SLOTS,
  MakerMode,
  MakerPreset,
  normalizeHex,
  parseCustomLedPatternCode,
  PRECOMPILED_FIRMWARE,
  PRESET_SWATCHES,
  SegmentMotion,
} from '../utils/stJosephLedData';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';

type DemoTab = 'setup' | 'upload' | 'control' | 'maker';

const STORAGE_CONFIG_KEY = 'aje_st_joseph_led_config_v1';
const STORAGE_PRESETS_KEY = 'aje_st_joseph_led_presets_v1';
const STORAGE_COLORS_KEY = 'aje_st_joseph_led_colors_v1';

interface HardwarePhotoProps {
  src: string;
  alt: string;
  fallbackTitle: string;
}

const HardwarePhoto: React.FC<HardwarePhotoProps> = ({ src, alt, fallbackTitle }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="w-20 sm:w-full h-16 rounded-lg bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-1.5 text-center shrink-0">
        <Cpu className="w-4 h-4 text-[#075985]" aria-hidden="true" />
        <span className="text-[11px] font-semibold text-slate-700 leading-tight mt-0.5 truncate max-w-full">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <div className="w-20 sm:w-full h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
};

interface SavedConfigState {
  boardId: LedBoardId;
  stripId: LedStripId;
  pixelCount: number;
  dataPin: string;
  clockPin: string;
  colorOrder: ColorOrder;
  currentCapMa: number;
}

const INITIAL_CONFIG: SavedConfigState = {
  boardId: 'esp32-wroom',
  stripId: 'ws2812b',
  pixelCount: 60,
  dataPin: 'GPIO 16',
  clockPin: 'GPIO 18',
  colorOrder: 'GRB',
  currentCapMa: 2500,
};

export const StJosephLedDemoPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DemoTab>('setup');

  // Persisted hardware setup
  const [config, setConfig] = useState<SavedConfigState>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedConfigState>;
        if (parsed.boardId && parsed.stripId) {
          return { ...INITIAL_CONFIG, ...parsed };
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_CONFIG;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const selectedBoard = useMemo(
    () => LED_BOARDS.find((b) => b.id === config.boardId) || LED_BOARDS[0],
    [config.boardId]
  );

  const selectedStrip = useMemo(
    () => LED_STRIPS.find((s) => s.id === config.stripId) || LED_STRIPS[0],
    [config.stripId]
  );

  const isStrapPinWarning = selectedBoard.strapWarningPins.includes(config.dataPin);

  // Synced Custom Colours Section
  const [customColors, setCustomColors] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_COLORS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_CUSTOM_COLORS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_COLORS_KEY, JSON.stringify(customColors));
    } catch {
      // ignore storage errors
    }
  }, [customColors]);

  const addColorsToPalette = (colors: string[]) => {
    setCustomColors((prev) => {
      const next = [...prev];
      colors.forEach((raw) => {
        const hex = normalizeHex(raw);
        if (
          hex &&
          hex !== '#1E293B' &&
          hex !== '#0F172A' &&
          hex !== '#000000' &&
          !next.includes(hex)
        ) {
          next.unshift(hex);
        }
      });
      return next.slice(0, 18);
    });
  };

  const removeColorFromPalette = (hex: string) => {
    setCustomColors((prev) => prev.filter((c) => c !== hex));
  };

  // Test mode state
  const [isTesting, setIsTesting] = useState(false);
  const [testStage, setTestStage] = useState(0);
  const [testVerified, setTestVerified] = useState(false);

  // Firmware upload / OTA state
  const [flashMethod, setFlashMethod] = useState<FlashMethod>('usb');
  const [flashing, setFlashing] = useState(false);
  const [flashProgress, setFlashProgress] = useState(0);
  const [flashStepText, setFlashStepText] = useState('Ready to write universal engine + strip settings.');
  const [firmwareReady, setFirmwareReady] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  // Bluetooth live control state
  const [bleStatus, setBleStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [powerOn, setPowerOn] = useState(true);
  const [brightness, setBrightness] = useState(65);
  const [speed, setSpeed] = useState(55);
  const [solidColor, setSolidColor] = useState('#0EA5E9');
  const [whiteChannel, setWhiteChannel] = useState(20);
  const [controlSource, setControlSource] = useState<'effect' | 'custom'>('effect');
  const [effectId, setEffectId] = useState<EffectId>('rainbow');
  const [newCustomSwatch, setNewCustomSwatch] = useState('#8B5CF6');

  // Saved custom Maker presets
  const [savedPresets, setSavedPresets] = useState<MakerPreset[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_PRESETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MakerPreset[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_MAKER_PRESETS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(savedPresets));
    } catch {
      // ignore storage errors
    }
  }, [savedPresets]);

  const [activePresetId, setActivePresetId] = useState<string>(DEFAULT_MAKER_PRESETS[0].id);

  // Maker workspace draft state
  const [makerName, setMakerName] = useState('My Custom Glow');
  const [makerMode, setMakerMode] = useState<MakerMode>('frames');
  const [makerFrames, setMakerFrames] = useState<string[][]>(() => [
    Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i % 4 === 0 ? '#F59E0B' : '#0EA5E9')),
    Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i % 4 === 2 ? '#F59E0B' : '#0EA5E9')),
  ]);
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const [frameDurationMs, setFrameDurationMs] = useState(380);
  const [paintColor, setPaintColor] = useState('#F59E0B');

  const [makerSegments, setMakerSegments] = useState([
    { id: 'seg-1', label: 'Sky Blue', color: '#0EA5E9', weight: 2 },
    { id: 'seg-2', label: 'Warm Amber', color: '#F59E0B', weight: 1 },
    { id: 'seg-3', label: 'Emerald', color: '#10B981', weight: 2 },
  ]);
  const [segmentMotion, setSegmentMotion] = useState<SegmentMotion>('right');
  const [segmentSpeed, setSegmentSpeed] = useState(55);

  const [gradientStops, setGradientStops] = useState<string[]>(['#075985', '#38BDF8', '#F59E0B']);
  const [gradientSpeed, setGradientSpeed] = useState(45);
  const [gradientShimmer, setGradientShimmer] = useState(25);

  // Custom AI Code Importer state
  const [aiIdea, setAiIdea] = useState('Slow warm orange campfire embers with gold sparkles');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [customCodeText, setCustomCodeText] = useState(EXAMPLE_CUSTOM_CODE);
  const [codeParseFeedback, setCodeParseFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [loadedCodePreset, setLoadedCodePreset] = useState<MakerPreset | null>(() => {
    const res = parseCustomLedPatternCode(EXAMPLE_CUSTOM_CODE);
    return res.ok ? res.preset : null;
  });

  const [makerSavedNotice, setMakerSavedNotice] = useState<string | null>(null);

  // Strip animation tick
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 90);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isTesting) return;
    const id = window.setInterval(() => {
      setTestStage((prev) => (prev + 1) % 4);
    }, 1900);
    return () => window.clearInterval(id);
  }, [isTesting]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearInterval(flashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!selectedBoard.supportsBle) {
      setBleStatus('disconnected');
    }
    if (!selectedBoard.supportsOta && flashMethod !== 'usb') {
      setFlashMethod('usb');
    }
  }, [selectedBoard, flashMethod]);

  const handleSelectBoard = (boardId: LedBoardId) => {
    const next = LED_BOARDS.find((b) => b.id === boardId);
    if (!next) return;
    setConfig((prev) => ({
      ...prev,
      boardId,
      dataPin: next.defaultDataPin,
      clockPin: next.defaultClockPin,
    }));
    setFirmwareReady(false);
    setTestVerified(false);
  };

  const handleSelectStrip = (stripId: LedStripId) => {
    const next = LED_STRIPS.find((s) => s.id === stripId);
    if (!next) return;
    setConfig((prev) => ({
      ...prev,
      stripId,
      colorOrder: next.defaultOrder,
    }));
    setTestVerified(false);
  };

  const handlePixelInputChange = (rawValue: number) => {
    const clamped = Math.max(5, Math.min(300, Math.round(Number.isNaN(rawValue) ? 5 : rawValue)));
    setConfig((prev) => ({ ...prev, pixelCount: clamped }));
  };

  const powerEstimate = useMemo(
    () =>
      estimatePowerDraw(
        config.pixelCount,
        selectedStrip,
        isTesting ? 10 : brightness,
        config.currentCapMa
      ),
    [config.pixelCount, selectedStrip, isTesting, brightness, config.currentCapMa]
  );

  const makerDraft: MakerPreset = useMemo(() => {
    if (makerMode === 'code' && loadedCodePreset) {
      return loadedCodePreset;
    }
    return {
      id: 'maker-draft',
      name: makerName.trim() || 'Custom Pattern',
      mode: makerMode === 'code' ? 'gradient' : makerMode,
      frames: makerFrames,
      frameDurationMs,
      segments: makerSegments,
      segmentMotion,
      segmentSpeed,
      gradientStops,
      gradientSpeed,
      gradientShimmer,
    };
  }, [
    makerMode,
    loadedCodePreset,
    makerName,
    makerFrames,
    frameDurationMs,
    makerSegments,
    segmentMotion,
    segmentSpeed,
    gradientStops,
    gradientSpeed,
    gradientShimmer,
  ]);

  const activePreset = useMemo(
    () => savedPresets.find((p) => p.id === activePresetId) || savedPresets[0],
    [savedPresets, activePresetId]
  );

  const virtualColors = useMemo(
    () =>
      evaluateVirtualStripColors({
        displayCount: 24,
        powerOn,
        isTesting,
        testStage,
        tick,
        source: controlSource,
        effectId,
        solidColor,
        whiteChannel: selectedStrip.channels === 'RGBW' ? whiteChannel : 0,
        speed,
        customPreset: activePreset,
        makerDraft,
        activeTab,
      }),
    [
      powerOn,
      isTesting,
      testStage,
      tick,
      controlSource,
      effectId,
      solidColor,
      whiteChannel,
      selectedStrip.channels,
      speed,
      activePreset,
      makerDraft,
      activeTab,
    ]
  );

  const testLabels = [
    'Step 1/4: Red (10% safe test)',
    'Step 2/4: Green (verify GRB/RGB)',
    'Step 3/4: Blue (verify RGB)',
    `Step 4/4: Pixel 1 & Pixel ${config.pixelCount}`,
  ];

  const handleToggleTest = () => {
    setIsTesting((prev) => {
      if (!prev) {
        setTestStage(0);
        setPowerOn(true);
      }
      return !prev;
    });
  };

  const handleStartUpload = () => {
    if (flashing) return;
    if (flashMethod !== 'usb' && !selectedBoard.supportsOta) return;

    if (flashTimerRef.current) window.clearInterval(flashTimerRef.current);
    setIsTesting(false);
    setFlashing(true);
    setFlashProgress(5);
    setFirmwareReady(false);

    const steps =
      flashMethod === 'usb'
        ? [
            { at: 20, label: 'Writing strip settings (pixels, GPIO, order, mA cap)...' },
            { at: 55, label: `Flashing ${PRECOMPILED_FIRMWARE.filename} over USB...` },
            { at: 85, label: 'Verifying flash checksum...' },
            { at: 100, label: 'Upload complete. Board booted cleanly!' },
          ]
        : flashMethod === 'ble-ota'
          ? [
              { at: 25, label: 'Opening BLE OTA chunk stream...' },
              { at: 65, label: 'Streaming pre-compiled .bin blocks over BLE...' },
              { at: 90, label: 'Saving settings partition...' },
              { at: 100, label: 'BLE OTA complete. Ready!' },
            ]
          : [
              { at: 25, label: 'Connecting to local ESP32 Wi-Fi OTA...' },
              { at: 70, label: 'Uploading fast Wi-Fi OTA binary...' },
              { at: 92, label: 'Committing flash & config...' },
              { at: 100, label: 'Wi-Fi OTA complete!' },
            ];

    let pct = 5;
    flashTimerRef.current = window.setInterval(() => {
      pct = Math.min(100, pct + (flashMethod === 'wifi-ota' ? 12 : 8));
      setFlashProgress(pct);
      const step = steps.find((s) => pct <= s.at) || steps[steps.length - 1];
      setFlashStepText(step.label);

      if (pct >= 100) {
        if (flashTimerRef.current) window.clearInterval(flashTimerRef.current);
        setFlashing(false);
        setFirmwareReady(true);
        if (selectedBoard.supportsBle) {
          setBleStatus('connected');
        }
      }
    }, 170);
  };

  const handleToggleBle = () => {
    if (!selectedBoard.supportsBle) return;
    if (bleStatus === 'connected') {
      setBleStatus('disconnected');
      return;
    }
    setBleStatus('connecting');
    window.setTimeout(() => {
      setBleStatus('connected');
    }, 500);
  };

  // Maker handlers + auto color harvesting
  const handlePickPaintColor = (hex: string) => {
    setPaintColor(hex);
    addColorsToPalette([hex]);
  };

  const handlePaintPixel = (pixelIdx: number) => {
    addColorsToPalette([paintColor]);
    setMakerFrames((prev) =>
      prev.map((frame, fIdx) =>
        fIdx === activeFrameIndex
          ? frame.map((col, idx) => (idx === pixelIdx ? paintColor : col))
          : frame
      )
    );
  };

  const handleAddFrame = () => {
    if (makerFrames.length >= 8) return;
    const base = makerFrames[activeFrameIndex] || makerFrames[0];
    setMakerFrames((prev) => [...prev, [...base]]);
    setActiveFrameIndex(makerFrames.length);
  };

  const handleDeleteFrame = (idx: number) => {
    if (makerFrames.length <= 1) return;
    setMakerFrames((prev) => prev.filter((_, i) => i !== idx));
    setActiveFrameIndex((prevIdx) => Math.max(0, Math.min(prevIdx, makerFrames.length - 2)));
  };

  const handleFillFrame = (color: string) => {
    addColorsToPalette([color]);
    setMakerFrames((prev) =>
      prev.map((frame, fIdx) => (fIdx === activeFrameIndex ? frame.map(() => color) : frame))
    );
  };

  const handleApplyCustomCode = () => {
    const res = parseCustomLedPatternCode(customCodeText);
    if (!res.ok) {
      setCodeParseFeedback({ tone: 'err', text: res.error });
      return;
    }
    setLoadedCodePreset(res.preset);
    setMakerName(res.preset.name);
    addColorsToPalette(res.extractedColors);
    setPowerOn(true);
    setIsTesting(false);
    setCodeParseFeedback({
      tone: 'ok',
      text: `Loaded "${res.preset.name}" (${res.preset.mode}) and added ${res.extractedColors.length} colors to Custom Colours.`,
    });
  };

  const handleCopyAiPrompt = async () => {
    const prompt = buildAiPatternPrompt(aiIdea, config.pixelCount);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleSaveMakerPreset = () => {
    if (makerMode === 'code') {
      const res = parseCustomLedPatternCode(customCodeText);
      if (!res.ok) {
        setCodeParseFeedback({ tone: 'err', text: res.error });
        return;
      }
      const presetToSave: MakerPreset = {
        ...res.preset,
        id: `custom-${Date.now()}`,
        name: makerName.trim() || res.preset.name,
      };
      addColorsToPalette(res.extractedColors);
      setSavedPresets((prev) => [presetToSave, ...prev.slice(0, 11)]);
      setActivePresetId(presetToSave.id);
      setControlSource('custom');
      setPowerOn(true);
      setIsTesting(false);
      setMakerSavedNotice(
        `Saved "${presetToSave.name}" & synced ${res.extractedColors.length} colors to Custom Colours.`
      );
      window.setTimeout(() => setMakerSavedNotice(null), 3200);
      return;
    }

    const cleanName = makerName.trim() || `Custom Pattern ${savedPresets.length + 1}`;
    const nextPreset: MakerPreset = {
      ...makerDraft,
      id: `custom-${Date.now()}`,
      name: cleanName,
    };
    const usedColors = extractColorsFromPreset(nextPreset);
    addColorsToPalette(usedColors);
    setSavedPresets((prev) => [nextPreset, ...prev.slice(0, 11)]);
    setActivePresetId(nextPreset.id);
    setControlSource('custom');
    setPowerOn(true);
    setIsTesting(false);
    setMakerSavedNotice(
      `Saved "${cleanName}" and added ${usedColors.length} pattern colors to Custom Colours.`
    );
    window.setTimeout(() => setMakerSavedNotice(null), 3200);
  };

  const handleLoadPresetToMaker = (preset: MakerPreset) => {
    setMakerName(preset.name);
    setMakerMode(preset.mode);
    setMakerFrames(preset.frames.map((f) => [...f]));
    setActiveFrameIndex(0);
    setFrameDurationMs(preset.frameDurationMs);
    setMakerSegments(preset.segments.map((s) => ({ ...s })));
    setSegmentMotion(preset.segmentMotion);
    setSegmentSpeed(preset.segmentSpeed);
    setGradientStops([...preset.gradientStops]);
    setGradientSpeed(preset.gradientSpeed);
    setGradientShimmer(preset.gradientShimmer);
    addColorsToPalette(extractColorsFromPreset(preset));
  };

  const handleDeletePreset = (id: string) => {
    if (savedPresets.length <= 1) return;
    setSavedPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePresetId === id && next.length > 0) {
        setActivePresetId(next[0].id);
      }
      return next;
    });
  };

  const handleExportPresetsJson = () => {
    const blob = new Blob(
      [JSON.stringify({ app: 'St joseph LED', customColors, presets: savedPresets }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'st-joseph-led-presets.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeModeLabel = isTesting
    ? testLabels[testStage]
    : !powerOn
      ? 'Strip Off'
      : activeTab === 'maker'
        ? `Maker · ${
            makerMode === 'frames'
              ? 'Paint Pixels'
              : makerMode === 'segments'
                ? 'Color Blocks'
                : makerMode === 'gradient'
                  ? 'Color Wave'
                  : 'AI Custom Code'
          }`
        : controlSource === 'custom' && activePreset
          ? `Preset · ${activePreset.name}`
          : `${BUILTIN_EFFECTS.find((e) => e.id === effectId)?.name || 'Solid'}`;

  return (
    <section className="py-5 sm:py-7 bg-[#F4F5F6] min-h-[calc(100vh-4rem)] pb-20 lg:pb-8">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-5 space-y-4">
        {/* Compact Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3.5 max-w-2xl">
            <StandaloneAppIcon app="led" size="sm" />
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-[#075985]">
                Standalone App · Aaron Joseph Electronics
              </p>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#1F2328] tracking-normal">
                St. Joseph LED
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                Medium hardware photo picker, pre-flash wiring test, 5V power guard, zero-compiler USB/OTA upload, direct Bluetooth control, synced Custom Colours, and AI Custom Code Maker.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StandaloneAppInstallButton app="led" isActiveRoute />
            {selectedBoard.supportsBle ? (
              <button
                type="button"
                onClick={handleToggleBle}
                disabled={bleStatus === 'connecting'}
                className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  bleStatus === 'connected'
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-[#075985] text-white hover:bg-[#0C4A6E]'
                }`}
              >
                {bleStatus === 'connecting' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Bluetooth className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {bleStatus === 'connected'
                    ? 'BLE Connected'
                    : bleStatus === 'connecting'
                      ? 'Pairing...'
                      : 'Connect BLE'}
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg whitespace-nowrap">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{selectedBoard.name}: USB Only</span>
              </span>
            )}
          </div>
        </div>

        {/* Compact 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Sticky Live Strip & Safety Reference */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
            <div className="bg-[#0F172A] text-white rounded-xl p-4 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-sky-300">Live Virtual Strip</p>
                  <h2 className="text-sm font-bold text-white truncate">{activeModeLabel}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTesting(false);
                    setPowerOn((prev) => !prev);
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    powerOn || isTesting
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{powerOn || isTesting ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  {virtualColors.map((hex, idx) => {
                    const effectiveBrightness = isTesting
                      ? 0.55
                      : powerOn
                        ? Math.max(0.2, brightness / 100)
                        : 0.15;
                    const isLit = (powerOn || isTesting) && hex !== '#1E293B';
                    return (
                      <div
                        key={idx}
                        className="flex-1 h-6 rounded border border-white/10 transition-colors duration-100"
                        style={{
                          backgroundColor: hex,
                          opacity: effectiveBrightness,
                          boxShadow: isLit ? `0 0 8px ${hex}88` : 'none',
                        }}
                        title={`Pixel ${idx + 1}`}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>{config.dataPin}</span>
                  <span>
                    {selectedStrip.name} · {config.colorOrder} · {config.pixelCount} LEDs
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Board</p>
                  <p className="text-xs font-semibold text-white truncate">{selectedBoard.name}</p>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Current</p>
                  <p className="text-xs font-semibold text-sky-300 tabular-nums">
                    {powerEstimate.typicalAmps}A @ {powerEstimate.voltageLabel}
                  </p>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Peak White</p>
                  <p className="text-xs font-semibold text-amber-300 tabular-nums">
                    {powerEstimate.fullWhiteAmps}A max
                  </p>
                </div>
              </div>
            </div>

            {/* External 5V Power Supply & GND Wiring Reminder */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-slate-600 leading-relaxed space-y-0.5">
                <p className="font-bold text-[#1F2328]">
                  Use External {selectedStrip.voltage} ({powerEstimate.recommendedSupplyAmps}A+) Supply
                </p>
                <p>
                  Your phone USB port (~0.5A) often cannot power a strip safely. Wire external{' '}
                  <strong>+{selectedStrip.voltage}</strong> &amp; <strong>GND</strong> to the strip, link{' '}
                  <strong>strip GND ↔ board GND</strong>, and use a 330Ω resistor on {config.dataPin}.
                </p>
              </div>
            </div>
          </aside>

          {/* Right Main Interactive Column */}
          <div className="lg:col-span-7 space-y-4">
            {/* Desktop Top 4-Tab Bar */}
            <nav
              aria-label="St joseph LED sections"
              className="hidden lg:grid grid-cols-4 gap-1.5 p-1 bg-white border border-slate-200 rounded-xl"
            >
              {(
                [
                  { id: 'setup', label: 'Setup & Test', icon: <Cpu className="w-3.5 h-3.5" /> },
                  { id: 'upload', label: 'Upload & OTA', icon: <Upload className="w-3.5 h-3.5" /> },
                  { id: 'control', label: 'Control', icon: <Sliders className="w-3.5 h-3.5" /> },
                  { id: 'maker', label: 'Maker', icon: <Palette className="w-3.5 h-3.5" /> },
                ] as const
              ).map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#075985] text-white shadow-sm ring-1 ring-[#075985]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#1F2328]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: SETUP & TEST */}
            {activeTab === 'setup' && (
              <div className="space-y-4">
                {/* 1. Board Picker with Medium Photos */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#1F2328]">1. Choose Board (Real Photos)</h2>
                    <p className="text-[11px] text-slate-500">
                      ESP32 boards support direct Bluetooth control &amp; wireless OTA
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {LED_BOARDS.map((board) => {
                      const active = board.id === config.boardId;
                      return (
                        <button
                          key={board.id}
                          type="button"
                          onClick={() => handleSelectBoard(board.id)}
                          aria-pressed={active}
                          className={`text-left p-2.5 rounded-lg border transition-colors flex sm:flex-col items-center sm:items-stretch gap-2.5 ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                              : 'bg-[#F4F5F6] border-slate-200 hover:bg-white hover:border-slate-300'
                          }`}
                        >
                          <HardwarePhoto
                            src={board.imageUrl}
                            alt={`${board.name} board`}
                            fallbackTitle={board.name}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-[#1F2328] truncate">{board.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {board.supportsBle ? 'BLE + OTA + USB' : 'USB Only'}
                            </p>
                            <p className="text-[11px] text-slate-600 leading-tight line-clamp-2">
                              {board.summary}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. LED Strip Picker with Medium Photos */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#1F2328]">2. Choose LED Strip (Real Photos)</h2>
                    <p className="text-[11px] text-slate-500">
                      Auto-sets voltage, color order, and clock wire
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {LED_STRIPS.map((strip) => {
                      const active = strip.id === config.stripId;
                      return (
                        <button
                          key={strip.id}
                          type="button"
                          onClick={() => handleSelectStrip(strip.id)}
                          aria-pressed={active}
                          className={`text-left p-2.5 rounded-lg border transition-colors flex sm:flex-col items-center sm:items-stretch gap-2.5 ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                              : 'bg-[#F4F5F6] border-slate-200 hover:bg-white hover:border-slate-300'
                          }`}
                        >
                          <HardwarePhoto
                            src={strip.imageUrl}
                            alt={`${strip.name} LED strip`}
                            fallbackTitle={strip.name}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-[#1F2328] truncate">{strip.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {strip.voltage} · {strip.channels} · {strip.defaultOrder}
                            </p>
                            <p className="text-[11px] text-slate-600 leading-tight line-clamp-2">
                              {strip.summary}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Pixel Count + Exact Input + Pin Guard + Test & Upload */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
                  <h2 className="text-sm font-bold text-[#1F2328]">3. Pixels, Safe Pin &amp; Wiring Test</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="pixel-number-input" className="text-xs font-semibold text-slate-700">
                          Number of Pixels
                        </label>
                        <input
                          id="pixel-number-input"
                          type="number"
                          min={5}
                          max={300}
                          value={config.pixelCount}
                          onChange={(e) => handlePixelInputChange(Number(e.target.value))}
                          className="w-20 h-9 px-2.5 text-xs font-bold text-right text-[#075985] bg-[#F4F5F6] border border-slate-300 rounded-lg tabular-nums"
                        />
                      </div>
                      <input
                        aria-label="Pixel count slider"
                        type="range"
                        min={5}
                        max={300}
                        value={config.pixelCount}
                        onChange={(e) => handlePixelInputChange(Number(e.target.value))}
                        className="w-full accent-[#075985]"
                      />
                      <div className="flex items-center gap-1.5">
                        {[16, 30, 60, 144].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => handlePixelInputChange(num)}
                            className={`flex-1 h-8 text-[11px] font-semibold rounded-md border tabular-nums ${
                              config.pixelCount === num
                                ? 'bg-[#075985] text-white border-[#075985]'
                                : 'bg-[#F4F5F6] text-slate-700 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 content-start">
                      <div>
                        <label htmlFor="data-pin-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Data Pin
                        </label>
                        <select
                          id="data-pin-select"
                          value={config.dataPin}
                          onChange={(e) => setConfig((prev) => ({ ...prev, dataPin: e.target.value }))}
                          className="w-full h-9 px-2.5 text-xs bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                        >
                          {selectedBoard.pinOptions.map((pin) => (
                            <option key={pin} value={pin}>
                              {pin}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="color-order-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Color Order
                        </label>
                        <select
                          id="color-order-select"
                          value={config.colorOrder}
                          onChange={(e) =>
                            setConfig((prev) => ({ ...prev, colorOrder: e.target.value as ColorOrder }))
                          }
                          className="w-full h-9 px-2.5 text-xs bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                        >
                          <option value="GRB">GRB (WS2812B)</option>
                          <option value="RGB">RGB (WS2811)</option>
                          <option value="RGBW">RGBW (SK6812)</option>
                          <option value="BRG">BRG (APA102)</option>
                        </select>
                      </div>

                      {selectedStrip.clockRequired && (
                        <div className="col-span-2">
                          <label htmlFor="clock-pin-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Clock Pin ({selectedStrip.name})
                          </label>
                          <select
                            id="clock-pin-select"
                            value={config.clockPin}
                            onChange={(e) => setConfig((prev) => ({ ...prev, clockPin: e.target.value }))}
                            className="w-full h-9 px-2.5 text-xs bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                          >
                            {selectedBoard.pinOptions.map((pin) => (
                              <option key={pin} value={pin}>
                                {pin}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="col-span-2">
                        {isStrapPinWarning ? (
                          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                            Note: {config.dataPin} is also a boot/LED pin—prefer GPIO 16 or GPIO 4 if lights glitch on startup.
                          </p>
                        ) : (
                          <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1.5">
                            {config.dataPin} is safe for strip data output (boot-safe).
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Test Mode + Upload Row */}
                  <div className="pt-2 border-t border-slate-200 space-y-2.5">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={handleToggleTest}
                        className={`min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          isTesting
                            ? 'bg-amber-600 text-white hover:bg-amber-700'
                            : 'bg-[#1F2328] text-white hover:bg-slate-800'
                        }`}
                      >
                        {isTesting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isTesting ? 'Stop Test Mode' : 'Run Test Mode (10% Safe)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsTesting(false);
                          setActiveTab('upload');
                        }}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Upload Code</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {isTesting && (
                      <div className="bg-[#F4F5F6] border border-slate-200 rounded-lg p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1F2328]">{testLabels[testStage]}</span>
                          <div className="flex items-center gap-1">
                            {['Red', 'Green', 'Blue', 'Ends'].map((lbl, idx) => (
                              <button
                                key={lbl}
                                type="button"
                                onClick={() => setTestStage(idx)}
                                className={`h-7 px-2 text-[11px] font-semibold rounded ${
                                  testStage === idx
                                    ? 'bg-[#075985] text-white'
                                    : 'bg-white text-slate-600 border border-slate-200'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] text-slate-600">
                            Wrong Red/Green? Swap Color Order above.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setTestVerified(true);
                              setIsTesting(false);
                              setActiveTab('upload');
                            }}
                            className="h-8 inline-flex items-center gap-1 px-3 text-[11px] font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Test Passed · Go to Upload</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {testVerified && !isTesting && (
                      <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Wiring &amp; count verified. Ready to flash pre-compiled firmware!</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: UPLOAD & OTA */}
            {activeTab === 'upload' && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#075985]">Pre-Compiled Binary · No Compiler Needed</p>
                  <h2 className="text-base font-bold text-[#1F2328]">Upload Ready Firmware &amp; Settings</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{PRECOMPILED_FIRMWARE.description}</p>
                </div>

                <div className="bg-[#F4F5F6] border border-slate-200 rounded-lg p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#1F2328] flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                      {PRECOMPILED_FIRMWARE.filename}
                    </span>
                    <span className="text-slate-600 tabular-nums">{PRECOMPILED_FIRMWARE.sizeKb} KB</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="bg-white border border-slate-200 rounded p-2">
                      <span className="text-slate-500 block">Board</span>
                      <span className="font-semibold text-[#1F2328]">{selectedBoard.name}</span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded p-2">
                      <span className="text-slate-500 block">Strip</span>
                      <span className="font-semibold text-[#1F2328]">
                        {selectedStrip.name} ({config.colorOrder})
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded p-2">
                      <span className="text-slate-500 block">Pixels &amp; Pin</span>
                      <span className="font-semibold text-[#1F2328] tabular-nums">
                        {config.pixelCount} · {config.dataPin}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded p-2">
                      <span className="text-slate-500 block">Safe Cap</span>
                      <span className="font-semibold text-[#1F2328] tabular-nums">{config.currentCapMa} mA</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFlashMethod('usb')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      flashMethod === 'usb'
                        ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                        : 'bg-[#F4F5F6] border-slate-200 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1F2328] flex items-center gap-1.5">
                      <Usb className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                      <span>USB First Flash</span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">Phone OTG or PC cable</p>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedBoard.supportsOta}
                    onClick={() => setFlashMethod('ble-ota')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      !selectedBoard.supportsOta
                        ? 'bg-slate-100 border-slate-200 opacity-55 cursor-not-allowed'
                        : flashMethod === 'ble-ota'
                          ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                          : 'bg-[#F4F5F6] border-slate-200 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1F2328] flex items-center gap-1.5">
                      <Bluetooth className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                      <span>Bluetooth BLE OTA</span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {selectedBoard.supportsOta ? 'Wireless, no Wi-Fi needed' : 'ESP32 required'}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedBoard.supportsOta}
                    onClick={() => setFlashMethod('wifi-ota')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      !selectedBoard.supportsOta
                        ? 'bg-slate-100 border-slate-200 opacity-55 cursor-not-allowed'
                        : flashMethod === 'wifi-ota'
                          ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                          : 'bg-[#F4F5F6] border-slate-200 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1F2328] flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                      <span>Wi-Fi OTA (Fast)</span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {selectedBoard.supportsOta ? '15s local update' : 'ESP32 required'}
                    </p>
                  </button>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between text-xs text-slate-700">
                    <span>{flashStepText}</span>
                    <span className="tabular-nums font-bold">{flashProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 rounded-full ${
                        firmwareReady ? 'bg-emerald-600' : 'bg-[#075985]'
                      }`}
                      style={{ width: `${flashProgress}%` }}
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleStartUpload}
                      disabled={flashing}
                      className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {flashing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                      <span>{flashing ? 'Uploading...' : firmwareReady ? 'Re-Upload Firmware' : 'Upload to Board'}</span>
                    </button>

                    {firmwareReady && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('control')}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                      >
                        <Bluetooth className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Bluetooth Control</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CONTROL (BLUETOOTH REMOTE + CUSTOM COLOURS SECTION) */}
            {activeTab === 'control' && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#1F2328]">Bluetooth Control &amp; Custom Colours</h2>
                    <p className="text-[11px] text-slate-500">
                      {selectedBoard.supportsBle
                        ? bleStatus === 'connected'
                          ? `Connected directly to ${selectedBoard.name} via BLE`
                          : 'Works without Wi-Fi; tap Connect BLE above when pairing real hardware'
                        : `${selectedBoard.name} uses USB wired mode only`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsTesting(false);
                      setPowerOn((prev) => !prev);
                    }}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg ${
                      powerOn ? 'bg-[#075985] text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{powerOn ? 'Power ON' : 'Power OFF'}</span>
                  </button>
                </div>

                {/* Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Brightness</span>
                      <span className="tabular-nums text-[#075985]">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-[#075985]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Speed</span>
                      <span className="tabular-nums text-[#075985]">{speed}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="w-full accent-[#075985]"
                    />
                  </div>
                  <div className="sm:col-span-2 bg-[#F4F5F6] border border-slate-200 rounded-lg p-2.5 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">5V Supply Current Cap</span>
                      <span className="font-bold text-[#075985] tabular-nums">
                        {config.currentCapMa} mA max{powerEstimate.isCapped ? ' · Limited' : ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={5000}
                      step={100}
                      value={config.currentCapMa}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, currentCapMa: Number(e.target.value) }))
                      }
                      className="w-full accent-[#075985]"
                    />
                  </div>
                </div>

                {/* Standard Swatches + Synced Custom Colours Section */}
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#1F2328]">Standard Colors</h3>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <span>Wheel</span>
                      <input
                        type="color"
                        value={solidColor}
                        onChange={(e) => {
                          setSolidColor(e.target.value);
                          setControlSource('effect');
                          if (effectId === 'rainbow') setEffectId('solid');
                        }}
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-8 gap-1.5">
                    {PRESET_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => {
                          setSolidColor(swatch);
                          setControlSource('effect');
                          if (effectId === 'rainbow') setEffectId('solid');
                        }}
                        aria-label={`Select standard color ${swatch}`}
                        className={`h-8 rounded-md border ${
                          solidColor.toUpperCase() === swatch && controlSource === 'effect'
                            ? 'ring-2 ring-[#075985] ring-offset-1 border-slate-900'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>

                  {/* Dedicated Custom Colours Section (automatically synced from patterns!) */}
                  <div className="bg-[#F4F5F6] border border-slate-200 rounded-lg p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-[#1F2328]">
                          Custom Colours ({customColors.length})
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Colors used in Maker patterns &amp; AI Custom Code appear here automatically
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={newCustomSwatch}
                          onChange={(e) => setNewCustomSwatch(e.target.value)}
                          aria-label="Pick new custom color"
                          className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => addColorsToPalette([newCustomSwatch])}
                          className="h-7 px-2.5 text-[11px] font-semibold bg-white border border-slate-300 rounded-md hover:bg-slate-100 text-[#1F2328]"
                        >
                          + Add Color
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {customColors.map((hex) => (
                        <div key={hex} className="relative group">
                          <button
                            type="button"
                            onClick={() => {
                              setSolidColor(hex);
                              setControlSource('effect');
                              setEffectId('solid');
                              setPowerOn(true);
                            }}
                            aria-label={`Apply custom color ${hex}`}
                            className={`h-8 w-10 rounded-md border ${
                              solidColor.toUpperCase() === hex
                                ? 'ring-2 ring-[#075985] ring-offset-1 border-slate-900'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                          {customColors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeColorFromPalette(hex)}
                              aria-label={`Remove ${hex} from Custom Colours`}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-900 text-white flex sm:hidden sm:group-hover:flex items-center justify-center"
                            >
                              <X className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedStrip.channels === 'RGBW' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>White Channel ({selectedStrip.name})</span>
                        <span className="tabular-nums text-[#075985]">{whiteChannel}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={whiteChannel}
                        onChange={(e) => setWhiteChannel(Number(e.target.value))}
                        className="w-full accent-[#075985]"
                      />
                    </div>
                  )}
                </div>

                {/* Built-in Effects */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-[#1F2328]">Built-In Effects</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BUILTIN_EFFECTS.map((eff) => {
                      const active = controlSource === 'effect' && effectId === eff.id;
                      return (
                        <button
                          key={eff.id}
                          type="button"
                          onClick={() => {
                            setControlSource('effect');
                            setEffectId(eff.id);
                            setPowerOn(true);
                          }}
                          className={`p-2.5 text-left rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                              : 'bg-[#F4F5F6] border-slate-200 hover:bg-white'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#1F2328]">{eff.name}</p>
                          <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{eff.caption}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Saved Custom Patterns + Delete & JSON Backup */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#1F2328]">Saved Custom Patterns</h3>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleExportPresetsJson}
                        className="text-xs font-semibold text-slate-600 hover:text-[#075985] inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Export JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('maker')}
                        className="text-xs font-semibold text-[#075985] hover:underline"
                      >
                        + Open Maker
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedPresets.map((preset) => {
                      const active = controlSource === 'custom' && activePresetId === preset.id;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => {
                            setActivePresetId(preset.id);
                            setControlSource('custom');
                            setPowerOn(true);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActivePresetId(preset.id);
                              setControlSource('custom');
                              setPowerOn(true);
                            }
                          }}
                          className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985] ring-1 ring-[#075985]'
                              : 'bg-[#F4F5F6] border-slate-200 hover:bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1F2328] truncate">{preset.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {preset.mode === 'frames'
                                ? `${preset.frames.length} Frames`
                                : preset.mode === 'segments'
                                  ? `${preset.segments.length} Blocks · ${preset.segmentMotion}`
                                  : `${preset.gradientStops.length}-Stop Wave`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoadPresetToMaker(preset);
                                setActiveTab('maker');
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-[#075985] hover:underline"
                            >
                              Edit
                            </button>
                            {savedPresets.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeletePreset(preset.id);
                                }}
                                aria-label={`Delete ${preset.name}`}
                                className="p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SIMPLER MAKER + CUSTOM CODE + AI PROMPT */}
            {activeTab === 'maker' && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                {/* Step 1: Your Pattern Colors (synced with Custom Colours) */}
                <div className="bg-[#F4F5F6] border border-slate-200 rounded-lg p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1F2328]">
                      Step 1 · Pick or Add Colors (Saved to Custom Colours)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={paintColor === '#1E293B' ? '#0EA5E9' : paintColor}
                        onChange={(e) => handlePickPaintColor(e.target.value)}
                        aria-label="Pick custom brush color"
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-600">Brush:</span>
                      <span
                        className="w-5 h-5 rounded border border-slate-400 inline-block"
                        style={{ backgroundColor: paintColor }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {customColors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handlePickPaintColor(c)}
                        aria-label={`Use color ${c}`}
                        className={`w-7 h-7 rounded-md border ${
                          paintColor.toUpperCase() === c
                            ? 'ring-2 ring-[#075985] border-slate-900'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => setPaintColor('#1E293B')}
                      className={`h-7 px-2 text-[11px] font-semibold rounded-md border ${
                        paintColor === '#1E293B'
                          ? 'bg-slate-800 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      LED Off
                    </button>
                  </div>
                </div>

                {/* Step 2: Style Switcher (4 Simple Modes including AI Custom Code) */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#1F2328] block">
                    Step 2 · Choose Pattern Style
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#F4F5F6] border border-slate-200 rounded-lg">
                    {(
                      [
                        { id: 'frames', label: 'Paint Pixels', icon: <Lightbulb className="w-3.5 h-3.5" /> },
                        { id: 'segments', label: 'Color Blocks', icon: <Layers className="w-3.5 h-3.5" /> },
                        { id: 'gradient', label: 'Color Wave', icon: <Sparkles className="w-3.5 h-3.5" /> },
                        { id: 'code', label: 'Custom Code', icon: <Code2 className="w-3.5 h-3.5" /> },
                      ] as const
                    ).map((modeBtn) => {
                      const active = makerMode === modeBtn.id;
                      return (
                        <button
                          key={modeBtn.id}
                          type="button"
                          onClick={() => setMakerMode(modeBtn.id)}
                          className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#075985] text-white shadow-sm'
                              : 'text-slate-600 hover:bg-white hover:text-[#1F2328]'
                          }`}
                        >
                          {modeBtn.icon}
                          <span>{modeBtn.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* SUB-MODE A: PAINT PIXELS */}
                  {makerMode === 'frames' && (
                    <div className="space-y-3">
                      <div className="bg-[#0F172A] rounded-lg p-3 space-y-2">
                        <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
                          {(makerFrames[activeFrameIndex] || makerFrames[0]).map((pxColor, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handlePaintPixel(idx)}
                              aria-label={`Paint pixel ${idx + 1}`}
                              className="h-8 rounded border border-white/15 hover:scale-105 transition-transform"
                              style={{ backgroundColor: pxColor }}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                          <span>Tap pixels to paint Frame {activeFrameIndex + 1}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleFillFrame(paintColor)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white"
                            >
                              Fill All
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFillFrame('#1E293B')}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white"
                            >
                              <RotateCcw className="w-3 h-3 inline mr-1" aria-hidden="true" />
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {makerFrames.map((_, idx) => (
                            <div
                              key={idx}
                              className={`inline-flex items-center rounded-lg border overflow-hidden ${
                                activeFrameIndex === idx
                                  ? 'border-[#075985] bg-[#F0F9FF]'
                                  : 'border-slate-200 bg-[#F4F5F6]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setActiveFrameIndex(idx)}
                                className="h-8 px-2.5 text-xs font-semibold text-[#1F2328]"
                              >
                                F{idx + 1}
                              </button>
                              {makerFrames.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFrame(idx)}
                                  aria-label={`Delete frame ${idx + 1}`}
                                  className="h-8 px-1.5 text-slate-500 hover:text-red-600"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleAddFrame}
                          disabled={makerFrames.length >= 8}
                          className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 disabled:opacity-50 rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Frame</span>
                        </button>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>Step Speed</span>
                          <span className="tabular-nums text-[#075985]">{frameDurationMs} ms</span>
                        </div>
                        <input
                          type="range"
                          min={100}
                          max={1200}
                          step={40}
                          value={frameDurationMs}
                          onChange={(e) => setFrameDurationMs(Number(e.target.value))}
                          className="w-full accent-[#075985]"
                        />
                      </div>
                    </div>
                  )}

                  {/* SUB-MODE B: COLOR BLOCKS */}
                  {makerMode === 'segments' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Color Zones ({makerSegments.length}/4)</span>
                        {makerSegments.length < 4 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextColor = '#38BDF8';
                              addColorsToPalette([nextColor]);
                              setMakerSegments((prev) => [
                                ...prev,
                                { id: `seg-${Date.now()}`, label: `Zone ${prev.length + 1}`, color: nextColor, weight: 1 },
                              ]);
                            }}
                            className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-[#075985] bg-[#F0F9FF] rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add Block</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        {makerSegments.map((seg, idx) => (
                          <div
                            key={seg.id}
                            className="flex items-center gap-2.5 p-2 bg-[#F4F5F6] border border-slate-200 rounded-lg"
                          >
                            <input
                              type="color"
                              value={seg.color}
                              onChange={(e) => {
                                const val = e.target.value;
                                addColorsToPalette([val]);
                                setMakerSegments((prev) =>
                                  prev.map((s) => (s.id === seg.id ? { ...s, color: val } : s))
                                );
                              }}
                              className="w-8 h-8 rounded border border-slate-300 cursor-pointer shrink-0"
                            />
                            <span className="text-xs font-semibold text-[#1F2328] flex-1">Zone {idx + 1}</span>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3].map((w) => (
                                <button
                                  key={w}
                                  type="button"
                                  onClick={() =>
                                    setMakerSegments((prev) =>
                                      prev.map((s) => (s.id === seg.id ? { ...s, weight: w } : s))
                                    )
                                  }
                                  className={`h-7 px-2 text-[11px] font-semibold rounded border ${
                                    seg.weight === w
                                      ? 'bg-[#075985] text-white border-[#075985]'
                                      : 'bg-white text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {w}x
                                </button>
                              ))}
                              {makerSegments.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMakerSegments((prev) => prev.filter((s) => s.id !== seg.id))
                                  }
                                  className="p-1 text-slate-400 hover:text-red-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: 'static', label: 'Hold' },
                            { id: 'right', label: 'Right' },
                            { id: 'left', label: 'Left' },
                            { id: 'bounce', label: 'Bounce' },
                          ] as const
                        ).map((dir) => (
                          <button
                            key={dir.id}
                            type="button"
                            onClick={() => setSegmentMotion(dir.id)}
                            className={`h-9 text-xs font-semibold rounded-lg border ${
                              segmentMotion === dir.id
                                ? 'bg-[#075985] text-white border-[#075985]'
                                : 'bg-[#F4F5F6] text-slate-700 border-slate-200'
                            }`}
                          >
                            {dir.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>Move Speed</span>
                          <span className="tabular-nums text-[#075985]">{segmentSpeed}%</span>
                        </div>
                        <input
                          type="range"
                          min={15}
                          max={100}
                          value={segmentSpeed}
                          onChange={(e) => setSegmentSpeed(Number(e.target.value))}
                          className="w-full accent-[#075985]"
                        />
                      </div>
                    </div>
                  )}

                  {/* SUB-MODE C: COLOR WAVE (GRADIENT) */}
                  {makerMode === 'gradient' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Wave Colors</span>
                        {gradientStops.length < 4 && (
                          <button
                            type="button"
                            onClick={() => {
                              addColorsToPalette(['#10B981']);
                              setGradientStops((prev) => [...prev, '#10B981']);
                            }}
                            className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-[#075985] bg-[#F0F9FF] rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add Color</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {gradientStops.map((stopHex, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-[#F4F5F6] border border-slate-200 rounded-lg flex items-center justify-between gap-1.5"
                          >
                            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="color"
                                value={stopHex}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  addColorsToPalette([val]);
                                  setGradientStops((prev) =>
                                    prev.map((c, i) => (i === idx ? val : c))
                                  );
                                }}
                                className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                              />
                              <span>#{idx + 1}</span>
                            </label>
                            {gradientStops.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setGradientStops((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-slate-400 hover:text-red-600 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Drift Speed</span>
                            <span className="tabular-nums text-[#075985]">{gradientSpeed}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={gradientSpeed}
                            onChange={(e) => setGradientSpeed(Number(e.target.value))}
                            className="w-full accent-[#075985]"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>Sparkle Mix</span>
                            <span className="tabular-nums text-[#075985]">{gradientShimmer}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={gradientShimmer}
                            onChange={(e) => setGradientShimmer(Number(e.target.value))}
                            className="w-full accent-[#075985]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-MODE D: CUSTOM CODE + COPYABLE AI PROMPT */}
                  {makerMode === 'code' && (
                    <div className="space-y-3">
                      <div className="bg-[#F0F9FF] border border-sky-200 rounded-lg p-3 space-y-2">
                        <p className="text-xs font-bold text-[#1F2328]">
                          1. Ask Any AI Model to Write Your Pattern
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Describe your idea below, tap <strong>Copy AI Prompt</strong>, paste into ChatGPT/Gemini/Claude, and paste the JSON code back here.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={aiIdea}
                            onChange={(e) => setAiIdea(e.target.value)}
                            placeholder="e.g., cozy raindrop blue fade or racing amber police pulse"
                            className="flex-1 h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-[#1F2328]"
                          />
                          <button
                            type="button"
                            onClick={() => void handleCopyAiPrompt()}
                            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap shrink-0"
                          >
                            {copiedPrompt ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Prompt Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy AI Prompt</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="custom-pattern-code" className="text-xs font-bold text-[#1F2328]">
                            2. Paste AI JSON Pattern Code Here
                          </label>
                          <div className="flex items-center gap-2 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomCodeText(EXAMPLE_CUSTOM_CODE);
                                setCodeParseFeedback(null);
                              }}
                              className="font-semibold text-[#075985] hover:underline"
                            >
                              Load Example
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomCodeText('');
                                setCodeParseFeedback(null);
                              }}
                              className="font-semibold text-slate-500 hover:text-slate-800"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        <textarea
                          id="custom-pattern-code"
                          rows={6}
                          value={customCodeText}
                          onChange={(e) => setCustomCodeText(e.target.value)}
                          spellCheck={false}
                          autoCapitalize="none"
                          autoCorrect="off"
                          className="w-full p-2.5 text-xs font-mono bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328] focus:bg-white focus:border-[#075985] focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={handleApplyCustomCode}
                          className="min-h-[38px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-slate-800 rounded-lg"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Run &amp; Preview Pattern Code</span>
                        </button>

                        {codeParseFeedback && (
                          <p
                            className={`text-xs font-medium px-3 py-2 rounded-lg border ${
                              codeParseFeedback.tone === 'ok'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-red-50 border-red-200 text-red-800'
                            }`}
                          >
                            {codeParseFeedback.text}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 3: Name & Save */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <span className="text-xs font-bold text-[#1F2328] block">
                    Step 3 · Name &amp; Save Pattern (Syncs Custom Colours)
                  </span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={makerName}
                      onChange={(e) => setMakerName(e.target.value)}
                      placeholder="Pattern name..."
                      aria-label="Custom pattern name"
                      className="flex-1 h-10 px-3 text-xs bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328] focus:bg-white focus:border-[#075985] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveMakerPreset}
                      className="h-10 inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save &amp; Send to BLE</span>
                    </button>
                  </div>

                  {makerSavedNotice && (
                    <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{makerSavedNotice}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Fixed Bottom Thumb Navigation Bar (Mobile Viewports < lg) */}
      <nav
        aria-label="Mobile St joseph LED tabs"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-4 h-16 p-1.5 gap-1">
          {(
            [
              { id: 'setup', label: 'Setup', icon: <Cpu className="w-4 h-4" /> },
              { id: 'upload', label: 'Upload', icon: <Upload className="w-4 h-4" /> },
              { id: 'control', label: 'Control', icon: <Sliders className="w-4 h-4" /> },
              { id: 'maker', label: 'Maker', icon: <Palette className="w-4 h-4" /> },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold rounded-lg transition-colors ${
                  active
                    ? 'bg-[#075985] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#1F2328]'
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </section>
  );
};
