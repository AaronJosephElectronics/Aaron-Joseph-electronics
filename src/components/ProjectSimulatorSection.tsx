import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  Code2,
  Cpu,
  FilePlus2,
  Home,
  Keyboard,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  Square,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  APP_NAMES,
  EspJoystickInput,
  EspSimulatorState,
  KEYPAD_ROWS,
  TFT_HEIGHT,
  TFT_WIDTH,
  createInitialSimulatorState,
  handleEspKeyPress,
  handleEspStickClick,
  openEspApp,
  processBleCommand,
  renderEspFramebufferToRgba,
  selectedDesktopApp,
  stepEspSimulator,
} from '../utils/espProjectSimulator';
import {
  SKETCH_PRESETS,
  SketchRuntime,
  compileSketch,
  createSketchRuntime,
  renderSketchFramebufferToRgba,
  stepSketchRuntime,
} from '../utils/espSketchRunner';
import { useLanguage } from '../context/LanguageContext';

type SimulatorMode = 'project' | 'code';

const QUICK_APPS: Array<{ page: number; label: string }> = [
  { page: -1, label: 'Boot' },
  { page: 0, label: 'Desktop' },
  { page: 22, label: 'V A W' },
  { page: 10, label: 'Relay' },
  { page: 8, label: 'News' },
  { page: 6, label: 'Calc' },
  { page: 3, label: 'Pong' },
  { page: 4, label: 'Snake' },
  { page: 13, label: 'City' },
  { page: 20, label: 'Racer' },
];

export const ProjectSimulatorSection: React.FC = () => {
  const { t } = useLanguage();
  const simT = t.simulator;

  const [mode, setMode] = useState<SimulatorMode>('project');
  const [running, setRunning] = useState(true);

  // Project simulation state (mutable ref for 60 FPS loop + lightweight HUD snapshot)
  const simStateRef = useRef<EspSimulatorState>(createInitialSimulatorState());
  const joyInputRef = useRef<EspJoystickInput>({ x: 0, y: 0, pressed: false });
  const heldKeyRef = useRef<string | null>(null);
  const queuedSketchKeyRef = useRef<string | null>(null);
  const queuedStickClickRef = useRef<boolean>(false);
  const autoCompiledRef = useRef<boolean>(false);

  const [hud, setHud] = useState(() => ({
    page: -1,
    menuPage: 0,
    relayActive: false,
    fault: false,
    benchVoltage: 12.0,
    benchCurrent: 1.2,
    bleLog: ['ST JOSEPH ESP32 READY (30-PIN DEVKIT V1)'],
    selectedApp: 22,
    gpio2Led: false,
  }));

  const [bleInput, setBleInput] = useState('NEWS:KERALA GRID TEST READY');

  // Custom C++ code test mode state
  const [selectedPresetId, setSelectedPresetId] = useState(SKETCH_PRESETS[0].id);
  const [codeSource, setCodeSource] = useState(SKETCH_PRESETS[0].code);
  const [codeRunning, setCodeRunning] = useState(true);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [serialLines, setSerialLines] = useState<string[]>([]);
  const sketchRuntimeRef = useRef<SketchRuntime | null>(null);

  // Visual state for virtual KY-023 thumbstick knob & keyboard capture
  const [stickUi, setStickUi] = useState({ x: 0, y: 0, pressed: false });
  const [activePadKey, setActivePadKey] = useState<string | null>(null);
  const [keyboardArmed, setKeyboardArmed] = useState(false);
  const [isScreenFullscreen, setIsScreenFullscreen] = useState(false);

  const consoleRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stickPadRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const pressedArrowsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsScreenFullscreen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isScreenFullscreen && !document.fullscreenElement) {
        setIsScreenFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onEsc);
    };
  }, [isScreenFullscreen]);

  const toggleScreenFullscreen = async () => {
    if (isScreenFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setIsScreenFullscreen(false);
      return;
    }

    setKeyboardArmed(true);
    setIsScreenFullscreen(true);
    try {
      if (consoleRef.current?.requestFullscreen) {
        await consoleRef.current.requestFullscreen();
      }
    } catch {
      // Keep full-viewport fixed overlay active when native Fullscreen API is unavailable
    }
  };

  const syncHudFromProject = useCallback(() => {
    const s = simStateRef.current;
    setHud({
      page: s.page,
      menuPage: s.menuPage,
      relayActive: s.relayActive,
      fault: s.fault,
      benchVoltage: s.benchVoltage,
      benchCurrent: s.benchCurrent,
      bleLog: s.bleLog,
      selectedApp: s.page === 0 ? selectedDesktopApp(s) : s.page,
      gpio2Led: s.bleConnected,
    });
  }, []);

  const compileAndRunSketch = useCallback((source: string) => {
    try {
      const compiled = compileSketch(source);
      const rt = createSketchRuntime(compiled);
      sketchRuntimeRef.current = rt;
      setCompileError(null);
      setSerialLines([]);
      setCodeRunning(true);
    } catch (err) {
      setCompileError(err instanceof Error ? err.message : 'Unable to parse sketch');
      setCodeRunning(false);
    }
  }, []);

  const handleAddNewCode = useCallback(() => {
    setSelectedPresetId('custom');
    setCodeSource('');
    sketchRuntimeRef.current = null;
    queuedSketchKeyRef.current = null;
    queuedStickClickRef.current = false;
    setCompileError(null);
    setSerialLines([]);
    setCodeRunning(false);
  }, []);

  // Compile initial preset when entering Custom Code mode for the first time
  useEffect(() => {
    if (mode === 'code' && !autoCompiledRef.current && !sketchRuntimeRef.current && !compileError) {
      autoCompiledRef.current = true;
      compileAndRunSketch(codeSource);
    }
  }, [mode, codeSource, compileError, compileAndRunSketch]);

  // Animation & framebuffer render loop (60 FPS target)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    const rgba = new Uint8ClampedArray(TFT_WIDTH * TFT_HEIGHT * 4);

    const frame = (now: number) => {
      const dtMs = Math.min(50, Math.max(1, now - lastTime));
      lastTime = now;
      hudTimer += dtMs;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        (ctx as any).mozImageSmoothingEnabled = false;
        (ctx as any).webkitImageSmoothingEnabled = false;
      }

      if (mode === 'project') {
        const s = simStateRef.current;
        if (running) {
          stepEspSimulator(s, dtMs, joyInputRef.current, heldKeyRef.current);
        }
        if (ctx) {
          renderEspFramebufferToRgba(s, rgba);
          const img = new ImageData(rgba, TFT_WIDTH, TFT_HEIGHT);
          ctx.putImageData(img, 0, 0);
        }
        if (hudTimer >= 120) {
          hudTimer = 0;
          syncHudFromProject();
        }
      } else {
        const rt = sketchRuntimeRef.current;
        if (rt && codeRunning && !rt.error) {
          const pending = queuedSketchKeyRef.current ?? heldKeyRef.current;
          queuedSketchKeyRef.current = null;
          const stickClick = queuedStickClickRef.current || joyInputRef.current.pressed;
          queuedStickClickRef.current = false;
          stepSketchRuntime(rt, dtMs, {
            joyX: joyInputRef.current.x,
            joyY: joyInputRef.current.y,
            joyPressed: stickClick,
            activeKey: pending,
            benchVoltage: simStateRef.current.benchVoltage,
            benchCurrent: simStateRef.current.benchCurrent,
          });
        }
        if (ctx) {
          if (rt) {
            renderSketchFramebufferToRgba(rt, rgba);
            const img = new ImageData(rgba, TFT_WIDTH, TFT_HEIGHT);
            ctx.putImageData(img, 0, 0);
          } else {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, TFT_WIDTH, TFT_HEIGHT);
          }
        }
        if (hudTimer >= 140 && rt) {
          hudTimer = 0;
          if (rt.error) {
            setCompileError(rt.error);
            setCodeRunning(false);
          }
          setSerialLines([...rt.serialLines]);
          setHud((prev) => ({
            ...prev,
            relayActive: Boolean(rt.pins[19]),
            gpio2Led: Boolean(rt.pins[2]),
          }));
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, running, codeRunning, syncHudFromProject]);

  // Keypad press / release handlers (work seamlessly on touch and desktop mouse)
  const triggerKeyDown = useCallback(
    (k: string) => {
      heldKeyRef.current = k;
      setActivePadKey(k);
      if (mode === 'project') {
        handleEspKeyPress(simStateRef.current, k);
        syncHudFromProject();
      } else {
        queuedSketchKeyRef.current = k;
      }
    },
    [mode, syncHudFromProject]
  );

  const triggerKeyUp = useCallback(() => {
    heldKeyRef.current = null;
    setActivePadKey(null);
  }, []);

  // KY-023 pointer-captured thumbstick handlers
  const updateStickFromPointer = useCallback((clientX: number, clientY: number) => {
    const pad = stickPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const clampedX = dx * scale;
    const clampedY = dy * scale;
    const normX = Math.max(-1, Math.min(1, clampedX / maxR));
    const normY = Math.max(-1, Math.min(1, clampedY / maxR));
    joyInputRef.current.x = normX;
    joyInputRef.current.y = normY;
    setStickUi((prev) => ({ ...prev, x: normX, y: normY }));
  }, []);

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    stickPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    stickPointerIdRef.current = null;
    joyInputRef.current.x = 0;
    joyInputRef.current.y = 0;
    setStickUi((prev) => ({ ...prev, x: 0, y: 0 }));
  };

  const handleStickClickDown = () => {
    joyInputRef.current.pressed = true;
    queuedStickClickRef.current = true;
    setStickUi((prev) => ({ ...prev, pressed: true }));
    if (mode === 'project') {
      handleEspStickClick(simStateRef.current);
      syncHudFromProject();
    }
  };

  const handleStickClickUp = () => {
    joyInputRef.current.pressed = false;
    setStickUi((prev) => ({ ...prev, pressed: false }));
  };

  const handleSendBleCommand = (cmd: string) => {
    const clean = cmd.trim();
    if (!clean) return;
    processBleCommand(simStateRef.current, clean);
    syncHudFromProject();
  };

  const handleResetProject = () => {
    simStateRef.current = createInitialSimulatorState();
    joyInputRef.current = { x: 0, y: 0, pressed: false };
    heldKeyRef.current = null;
    setRunning(true);
    syncHudFromProject();
  };

  // Sync KY-023 analog stick from currently held keyboard arrow keys
  const syncStickFromKeyboardArrows = useCallback(() => {
    const held = pressedArrowsRef.current;
    let x = 0;
    let y = 0;
    if (held.has('ArrowLeft')) x -= 1;
    if (held.has('ArrowRight')) x += 1;
    if (held.has('ArrowUp')) y -= 1;
    if (held.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    joyInputRef.current.x = x;
    joyInputRef.current.y = y;
    setStickUi((prev) => ({ ...prev, x, y }));
  }, []);

  // Physical Keyboard -> Virtual 4x4 Keypad + KY-023 Joystick + Click Stick
  useEffect(() => {
    const mapEventToKeypadKey = (e: KeyboardEvent): string | null => {
      const k = e.key;
      if (/^[0-9]$/.test(k)) return k;
      const up = k.toUpperCase();
      if (up === 'A' || up === 'B' || up === 'C' || up === 'D') return up;
      if (k === '*' || e.code === 'NumpadMultiply') return '*';
      if (k === '#' || k === '/' || e.code === 'NumpadDivide') return '#';
      return null;
    };

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      // Release keyboard lock cleanly on Escape
      if (e.key === 'Escape' && keyboardArmed) {
        setKeyboardArmed(false);
        pressedArrowsRef.current.clear();
        syncStickFromKeyboardArrows();
        return;
      }

      const isArrow = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key);
      const isStickClick = e.key === ' ' || e.key === 'Enter';
      const keypadKey = mapEventToKeypadKey(e);

      if (!isArrow && !isStickClick && !keypadKey) return;

      // When keyboard is not armed, only handle non-scrolling keypad characters if console isn't focused;
      // Arrow keys and Space only capture while console is armed/focused so normal scrolling isn't hijacked.
      if (!keyboardArmed) {
        const insideConsole = consoleRef.current?.contains(document.activeElement);
        if (!insideConsole) return;
      }

      if (isArrow) {
        e.preventDefault();
        if (!pressedArrowsRef.current.has(e.key)) {
          pressedArrowsRef.current.add(e.key);
          syncStickFromKeyboardArrows();
        }
        return;
      }

      if (isStickClick) {
        // Let Enter/Space still click regular focused buttons outside canvas unless on console/keyboard-armed
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' && !keyboardArmed) return;
        e.preventDefault();
        if (!e.repeat) {
          joyInputRef.current.pressed = true;
          queuedStickClickRef.current = true;
          setStickUi((prev) => ({ ...prev, pressed: true }));
          if (mode === 'project') {
            handleEspStickClick(simStateRef.current);
            syncHudFromProject();
          }
        }
        return;
      }

      if (keypadKey) {
        e.preventDefault();
        if (!e.repeat) {
          triggerKeyDown(keypadKey);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (pressedArrowsRef.current.delete(e.key)) {
          syncStickFromKeyboardArrows();
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (joyInputRef.current.pressed) {
          joyInputRef.current.pressed = false;
          setStickUi((prev) => ({ ...prev, pressed: false }));
        }
        return;
      }
      const keypadKey = mapEventToKeypadKey(e);
      if (keypadKey && heldKeyRef.current === keypadKey) {
        triggerKeyUp();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [keyboardArmed, mode, syncHudFromProject, syncStickFromKeyboardArrows, triggerKeyDown, triggerKeyUp]);

  // Mouse click directly on ST7735 TFT Canvas (start from Boot, or click a Desktop icon tile)
  const handleCanvasMouseClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setKeyboardArmed(true);
    if (mode !== 'project') return;

    const s = simStateRef.current;
    if (s.page === -1) {
      handleEspStickClick(s);
      syncHudFromProject();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tx = ((e.clientX - rect.left) / rect.width) * TFT_WIDTH;
    const ty = ((e.clientY - rect.top) / rect.height) * TFT_HEIGHT;

    if (s.page === 0) {
      // Footer bar quick click (* PAGE on left, D HOME on right)
      if (ty >= 111) {
        if (tx < 68) {
          handleEspKeyPress(s, '*');
          syncHudFromProject();
        } else if (tx > 96) {
          handleEspKeyPress(s, 'D');
          syncHudFromProject();
        }
        return;
      }
      // Check if click landed on one of the 4 desktop app icons
      s.cursorX = Math.max(2, Math.min(157, tx));
      s.cursorY = Math.max(20, Math.min(109, ty));
      const targetApp = selectedDesktopApp(s);
      if (targetApp) {
        openEspApp(s, targetApp);
      }
      syncHudFromProject();
    }
  };

  const currentScreenName =
    mode === 'code'
      ? sketchRuntimeRef.current?.compiled.isPortCity
        ? 'PORT CITY 2 (ESP32)'
        : 'CUSTOM SKETCH'
      : hud.page === -1
        ? 'BOOT LOGO'
        : hud.page === 0
          ? `DESKTOP ${hud.menuPage + 1}/6 (${APP_NAMES[hud.selectedApp] || 'APP'})`
          : APP_NAMES[hud.page] || `PAGE ${hud.page}`;

  return (
    <section id="simulator" className="py-16 lg:py-20 bg-[#F6F7F9] border-t border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">{simT.kicker}</p>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance'  }}
            >
              {simT.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">{simT.subtitle}</p>
          </div>

          {/* Primary Mode Segmented Control */}
          <div
            className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 bg-slate-200/80 border border-slate-300 rounded-xl self-start lg:self-end"
            role="tablist"
            aria-label="Simulator mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'project'}
              data-testid="sim-mode-project"
              onClick={() => setMode('project')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors text-center ${
                mode === 'project' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{simT.projectModeBtn}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'code'}
              data-testid="sim-mode-code"
              onClick={() => setMode('code')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors text-center ${
                mode === 'code' ? 'bg-[#D95D16] text-white shadow-sm' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{simT.codeModeBtn}</span>
            </button>
          </div>
        </div>

        {/* Main Mobile-First Two-Column Hardware + Workbench Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Virtual Handheld Hardware Console (TFT + On-Phone KY-023 Joystick + 4x4 Keypad) */}
          <div
            ref={consoleRef}
            tabIndex={0}
            data-testid="sim-console-unit"
            onMouseDown={() => setKeyboardArmed(true)}
            onFocus={() => setKeyboardArmed(true)}
            className={
              isScreenFullscreen
                ? 'fixed inset-0 z-50 w-screen h-dvh bg-[#0B0E14] p-2.5 sm:p-4 text-slate-100 flex flex-col gap-2.5 overflow-hidden focus:outline-none'
                : `lg:col-span-6 rounded-2xl bg-[#111318] border p-3.5 sm:p-4 text-slate-100 shadow-lg focus:outline-none transition-colors ${
                    keyboardArmed ? 'border-amber-500/80 ring-1 ring-amber-500/40' : 'border-slate-800'
                  }`
            }
          >
            {/* Console Top Hardware Strip */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold whitespace-nowrap">
                  ST. JOSEPH ESP · 160×128
                </p>
                <span className="text-slate-600">·</span>
                <p className="text-xs text-slate-300 truncate" data-testid="sim-screen-name">
                  {currentScreenName}
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  data-testid="sim-keyboard-toggle"
                  aria-pressed={keyboardArmed}
                  onClick={(e) => {
                    e.stopPropagation();
                    setKeyboardArmed((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                    keyboardArmed
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                      : 'bg-[#181C24] text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <Keyboard className="w-3 h-3" aria-hidden="true" />
                  <span>{keyboardArmed ? simT.keysOnBadge : simT.keysOffBadge}</span>
                </button>
                <span className="hidden sm:inline-flex items-center gap-1 text-slate-300">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hud.gpio2Led ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]' : 'bg-slate-600'
                    }`}
                  />
                  GPIO2
                </span>
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <span
                    data-testid="sim-relay-led"
                    className={`w-2 h-2 rounded-full ${
                      hud.relayActive ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-600'
                    }`}
                  />
                  RELAY
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void toggleScreenFullscreen();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#181C24] hover:bg-slate-800 text-white border border-slate-700 text-[11px] font-semibold transition-colors"
                >
                  {isScreenFullscreen ? (
                    <>
                      <Minimize2 className="w-3 h-3" aria-hidden="true" />
                      <span>Exit Full Screen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>Full Screen</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Body: In Full Screen splits Screen (left/top) + Controls (right/bottom) edge-to-edge */}
            <div
              className={
                isScreenFullscreen
                  ? 'flex-1 min-h-0 flex flex-col md:flex-row gap-2.5 items-stretch'
                  : 'mt-2.5 space-y-2.5'
              }
            >
              {/* ST7735 160x128 Canvas Display (Strictly 5:4 proportional, never stretched) */}
              <div
                className={
                  isScreenFullscreen
                    ? 'flex-1 min-h-0 rounded-xl bg-[#07090D] border border-slate-800 p-2 flex flex-col'
                    : 'rounded-xl bg-[#07090D] border border-slate-700 p-2 flex flex-col items-center'
                }
              >
                {isScreenFullscreen ? (
                  <div
                    className="flex-1 min-h-0 w-full flex items-center justify-center"
                    style={{ containerType: 'size' }}
                  >
                    <canvas
                      ref={canvasRef}
                      width={TFT_WIDTH}
                      height={TFT_HEIGHT}
                      data-testid="sim-tft-canvas"
                      onClick={handleCanvasMouseClick}
                      className="rounded bg-black border border-slate-800 cursor-pointer select-none"
                      style={{
                        imageRendering: 'pixelated',
                        width: 'min(100cqw, calc(100cqh * 1.25))',
                        height: 'min(100cqh, calc(100cqw * 0.8))',
                      }}
                    />
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    width={TFT_WIDTH}
                    height={TFT_HEIGHT}
                    data-testid="sim-tft-canvas"
                    onClick={handleCanvasMouseClick}
                    className="w-full max-w-[260px] aspect-[5/4] rounded bg-black border border-slate-800 cursor-pointer"
                    style={{ imageRendering: 'pixelated' }}
                  />
                )}

                <div
                  className={`flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-1.5 ${
                    isScreenFullscreen ? 'w-full shrink-0' : 'w-full max-w-[260px]'
                  }`}
                >
                  <span>
                    V: {hud.benchVoltage.toFixed(1)}V · I: {hud.benchCurrent.toFixed(2)}A
                  </span>
                  <span>{hud.fault ? 'FAULT GPIO36' : 'SPI 27MHz'}</span>
                </div>
              </div>

              {/* Right/Bottom Controls Column */}
              <div
                className={
                  isScreenFullscreen
                    ? 'shrink-0 md:w-[340px] lg:w-[380px] flex flex-col justify-center gap-2'
                    : 'space-y-2.5'
                }
              >
                {/* Quick Navigation / Execution Strip */}
                {mode === 'project' ? (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                      <span>{simT.quickOpenLabel}</span>
                      <button
                        type="button"
                        onClick={handleResetProject}
                        className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-medium"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>{simT.resetBtn}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_APPS.map((app) => (
                        <button
                          key={app.label}
                          type="button"
                          onClick={() => {
                            if (app.page === -1) {
                              simStateRef.current.page = -1;
                            } else if (app.page === 0) {
                              simStateRef.current.page = 0;
                            } else {
                              openEspApp(simStateRef.current, app.page);
                            }
                            syncHudFromProject();
                          }}
                          className={`px-2 py-1 text-[11px] rounded-md border transition-colors ${
                            hud.page === app.page
                              ? 'bg-[#D95D16] text-white border-[#D95D16]'
                              : 'bg-[#181C24] text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {app.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="code-run-btn"
                        onClick={() => compileAndRunSketch(codeSource)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{simT.runCodeBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCodeRunning((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#181C24] border border-slate-700 text-slate-200 hover:border-slate-500 transition-colors"
                      >
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{codeRunning ? simT.pauseBtn : simT.resumeBtn}</span>
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {compileError ? 'ERR' : codeRunning ? 'LOOP RUNNING' : 'PAUSED'}
                    </span>
                  </div>
                )}

                {/* ON-PHONE HARDWARE CONTROLS: KY-023 Analog Stick (Left) + 4x4 Keypad (Right) */}
                <div className="pt-2.5 border-t border-slate-800">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">
                    {simT.phoneControlsTitle}
                  </p>

                  <div className="grid grid-cols-12 gap-2 sm:gap-3 items-stretch">
                    {/* KY-023 Virtual Thumbstick + SW Click */}
                    <div className="col-span-5 flex flex-col items-center justify-between gap-2 bg-[#181C24] border border-slate-800 rounded-xl p-2 sm:p-2.5">
                      <div className="w-full flex items-center justify-between text-[10px] text-slate-400">
                        <span>KY-023</span>
                        <span>34/35</span>
                      </div>

                      {/* Pointer-captured touch-none joystick pad */}
                      <div
                        ref={stickPadRef}
                        data-testid="sim-joystick-pad"
                        onPointerDown={handleStickPointerDown}
                        onPointerMove={handleStickPointerMove}
                        onPointerUp={handleStickPointerUp}
                        onPointerCancel={handleStickPointerUp}
                        className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#0D1016] border-2 border-slate-700 touch-none select-none flex items-center justify-center cursor-grab active:cursor-grabbing"
                        aria-label="Virtual KY-023 Thumbstick"
                      >
                        <div className="absolute inset-x-3 top-1/2 h-px bg-slate-800 pointer-events-none" />
                        <div className="absolute inset-y-3 left-1/2 w-px bg-slate-800 pointer-events-none" />

                        <div
                          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-b from-slate-600 to-slate-800 border-2 border-amber-500/80 shadow-md pointer-events-none transition-transform duration-75"
                          style={{
                            transform: `translate(${stickUi.x * 22}px, ${stickUi.y * 22}px)`,
                          }}
                        />
                      </div>

                      {/* Click / Select button (JOY_SW GPIO27) + Home */}
                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-1">
                        <button
                          type="button"
                          data-testid="sim-stick-click"
                          onPointerDown={handleStickClickDown}
                          onPointerUp={handleStickClickUp}
                          onPointerCancel={handleStickClickUp}
                          onMouseLeave={handleStickClickUp}
                          className={`py-1.5 px-1 text-[11px] font-semibold rounded-md border transition-colors touch-manipulation ${
                            stickUi.pressed
                              ? 'bg-[#D95D16] text-white border-[#D95D16]'
                              : 'bg-[#111318] text-slate-200 border-slate-700 hover:border-amber-500'
                          }`}
                        >
                          {simT.stickClickBtn}
                        </button>

                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            triggerKeyDown('D');
                          }}
                          onPointerUp={triggerKeyUp}
                          onPointerLeave={triggerKeyUp}
                          onPointerCancel={triggerKeyUp}
                          className="py-1.5 px-1 text-[11px] font-semibold rounded-md bg-[#111318] text-slate-200 border border-slate-700 hover:border-slate-500 inline-flex items-center justify-center gap-1 touch-manipulation"
                        >
                          <Home className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Home</span>
                        </button>
                      </div>
                    </div>

                    {/* 4x4 Membrane Touch Keypad */}
                    <div className="col-span-7 bg-[#181C24] border border-slate-800 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                        <span>4×4 KEYPAD</span>
                        <span className="hidden sm:inline">* PAGE · # OK · 0 STOP</span>
                        <span className="sm:hidden"># OK · 0 STOP</span>
                      </div>

                      <div className="grid grid-cols-4 gap-1 sm:gap-1.5" data-testid="sim-keypad">
                        {KEYPAD_ROWS.flat().map((keyChar) => {
                          const isStop = keyChar === '0';
                          const isAction = ['A', 'B', 'C', 'D', '*', '#'].includes(keyChar);
                          const isPressed = activePadKey === keyChar;
                          return (
                            <button
                              key={keyChar}
                              type="button"
                              data-testid={`keypad-btn-${keyChar === '*' ? 'star' : keyChar === '#' ? 'hash' : keyChar}`}
                              onPointerDown={(e) => {
                                e.preventDefault();
                                triggerKeyDown(keyChar);
                              }}
                              onPointerUp={triggerKeyUp}
                              onPointerCancel={triggerKeyUp}
                              onPointerLeave={triggerKeyUp}
                              className={`min-h-[34px] sm:min-h-[38px] rounded-md text-xs font-bold border transition-all touch-manipulation select-none ${
                                isPressed
                                  ? 'scale-95 bg-amber-500 text-slate-950 border-amber-400'
                                  : isStop
                                    ? 'bg-rose-950/70 text-rose-200 border-rose-800 hover:bg-rose-900'
                                    : isAction
                                      ? 'bg-[#202633] text-amber-300 border-slate-700 hover:border-amber-500/70'
                                      : 'bg-[#111318] text-white border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              {keyChar}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Mode-Specific Panel (Project Bench Inputs + BLE OR Phone Code Editor + Serial Monitor) */}
          <div className="lg:col-span-6 space-y-5">
            {mode === 'project' ? (
              <>
                {/* Bench Voltage & Current Sensing Card */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#D95D16]" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{simT.sensingCardTitle}</h3>
                    </div>
                    <span className="text-xs text-slate-500">GPIO36 · GPIO39 · GPIO19</span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                        <label htmlFor="sim-volt-slider">{simT.benchVoltLabel}</label>
                        <span className="font-semibold text-slate-900">
                          {hud.benchVoltage.toFixed(1)} V (ADC {(hud.benchVoltage / 11).toFixed(2)} V)
                        </span>
                      </div>
                      <input
                        id="sim-volt-slider"
                        type="range"
                        min={0}
                        max={35}
                        step={0.5}
                        value={hud.benchVoltage}
                        onChange={(e) => {
                          simStateRef.current.benchVoltage = parseFloat(e.target.value);
                          syncHudFromProject();
                        }}
                        className="w-full accent-[#D95D16]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                        <label htmlFor="sim-amp-slider">{simT.benchCurrentLabel}</label>
                        <span className="font-semibold text-slate-900">
                          {hud.benchCurrent.toFixed(2)} A
                        </span>
                      </div>
                      <input
                        id="sim-amp-slider"
                        type="range"
                        min={0}
                        max={5}
                        step={0.05}
                        value={hud.benchCurrent}
                        onChange={(e) => {
                          simStateRef.current.benchCurrent = parseFloat(e.target.value);
                          syncHudFromProject();
                        }}
                        className="w-full accent-slate-900"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          simStateRef.current.zeroed = true;
                          openEspApp(simStateRef.current, 22);
                          syncHudFromProject();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-[#D95D16] transition-colors"
                      >
                        {simT.zeroCurrentBtn}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          simStateRef.current.benchVoltage = 34.0;
                          openEspApp(simStateRef.current, 22);
                          syncHudFromProject();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 transition-colors"
                      >
                        {simT.testFaultBtn}
                      </button>

                      <button
                        type="button"
                        onClick={() => setRunning((prev) => !prev)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors ml-auto"
                      >
                        {running ? simT.pauseBtn : simT.resumeBtn}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Virtual BLE Terminal Card */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Bluetooth className="w-4 h-4 text-sky-600" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{simT.bleCardTitle}</h3>
                    </div>
                    <span className="text-xs text-slate-500">Nordic UART</span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendBleCommand(bleInput);
                    }}
                    className="flex flex-col sm:flex-row gap-2 mb-3"
                  >
                    <input
                      type="text"
                      value={bleInput}
                      onChange={(e) => setBleInput(e.target.value)}
                      placeholder="NEWS:KOCHI METRO UPDATE"
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D95D16]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-[#D95D16] text-white transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{simT.sendCommandBtn}</span>
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {['EXP:PREVIEW', 'EXP:DEMO', 'STOP', 'SENSE:RAW', 'STATUS'].map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => handleSendBleCommand(cmd)}
                        className="px-2.5 py-1 text-[11px] rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-colors"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#111318] p-3 text-[11px] text-emerald-300 max-h-36 overflow-y-auto space-y-1">
                    {hud.bleLog.slice(-6).map((line, i) => (
                      <div key={i} className="break-words">
                        &gt; {line}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controls Cheat Sheet (Phone Touch + Keyboard & Mouse) */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-slate-700" aria-hidden="true" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {simT.controlsSummaryTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{simT.controlsSummaryDesc}</p>
                  <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-700">
                    <div>
                      <span className="font-semibold text-slate-900">↑ ↓ ← →</span> · KY-023 Stick
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">Space / Enter</span> · Click Stick
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">0–9, A–D</span> · Keypad
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">* / # (or /)</span> · Page / OK
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">Mouse Click</span> · Desktop App
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">Esc</span> · Release Keys
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* TEST CODE ON PHONE PANEL */
              <>
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-[#D95D16]" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{simT.codeEditorTitle}</h3>
                    </div>
                    <span className="text-xs text-slate-500">setup() · loop() · ST7735 · Keypad</span>
                  </div>

                  {/* Starter Test Presets & Add New Code */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    <button
                      type="button"
                      data-testid="add-new-code-btn"
                      onClick={handleAddNewCode}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#D95D16] hover:bg-[#B94B0C] text-white transition-colors shadow-xs"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{simT.addNewCodeBtn}</span>
                    </button>
                    {SKETCH_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedPresetId(preset.id);
                          setCodeSource(preset.code);
                          compileAndRunSketch(preset.code);
                        }}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          selectedPresetId === preset.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.title}
                      </button>
                    ))}
                  </div>

                  <p className="text-xs text-slate-600 mb-3">
                    {selectedPresetId === 'custom'
                      ? 'Custom Arduino C++ sketch sandbox — edit code above and click Run Code to simulate live.'
                      : SKETCH_PRESETS.find((p) => p.id === selectedPresetId)?.description}
                  </p>

                  <textarea
                    value={codeSource}
                    onChange={(e) => setCodeSource(e.target.value)}
                    placeholder="Paste or type your Arduino C++ sketch (or Port City 2 code) here and click Run Code..."
                    spellCheck={false}
                    data-testid="code-editor-textarea"
                    rows={12}
                    className="w-full rounded-xl bg-[#111318] text-slate-100 font-mono text-xs p-3.5 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#D95D16] leading-relaxed placeholder:text-slate-500"
                  />

                  {compileError && (
                    <div
                      data-testid="code-compile-error"
                      className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-300 text-xs text-rose-800"
                    >
                      {compileError}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => compileAndRunSketch(codeSource)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D95D16] hover:bg-[#B94B0C] text-white transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{simT.runCodeBtn}</span>
                    </button>
                    <p className="text-[11px] text-slate-500">{simT.codeSandboxNote}</p>
                  </div>
                </div>

                {/* Live Serial Monitor + Bench ADC Slider for Testing */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-slate-700" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{simT.serialMonitorTitle}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (sketchRuntimeRef.current) sketchRuntimeRef.current.serialLines = [];
                        setSerialLines([]);
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      {simT.clearSerialBtn}
                    </button>
                  </div>

                  <div
                    data-testid="code-serial-output"
                    className="rounded-xl bg-[#111318] p-3 text-xs text-sky-300 h-32 overflow-y-auto space-y-1"
                  >
                    {serialLines.length === 0 ? (
                      <span className="text-slate-500">Serial.println() output appears here...</span>
                    ) : (
                      serialLines.slice(-12).map((line, idx) => (
                        <div key={idx} className="break-words">
                          {line}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick ADC Sliders so analogRead(36) / analogRead(39) sketches react live */}
                  <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                        <span>GPIO36 V-Divider</span>
                        <span>{hud.benchVoltage.toFixed(1)} V</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={35}
                        step={0.5}
                        value={hud.benchVoltage}
                        onChange={(e) => {
                          simStateRef.current.benchVoltage = parseFloat(e.target.value);
                          syncHudFromProject();
                        }}
                        className="w-full accent-[#D95D16]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                        <span>GPIO39 Current</span>
                        <span>{hud.benchCurrent.toFixed(2)} A</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={5}
                        step={0.05}
                        value={hud.benchCurrent}
                        onChange={(e) => {
                          simStateRef.current.benchCurrent = parseFloat(e.target.value);
                          syncHudFromProject();
                        }}
                        className="w-full accent-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
