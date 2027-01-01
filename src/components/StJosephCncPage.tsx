import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Home,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Terminal,
  Usb,
  Wrench,
  FileCode2,
  Gamepad2,
} from 'lucide-react';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';
import { CncCanvas } from './cnc/CncCanvas';
import { CncDesignTab } from './cnc/CncDesignTab';
import { CncSetupTab } from './cnc/CncSetupTab';
import { CncAdvancedPanel, CncMacro, DEFAULT_CNC_MACROS } from './cnc/CncAdvancedPanel';
import {
  CNC_TOOL_HEADS,
  CncConnectionMode,
  CncMachineConfig,
  CncPoint,
  CncToolHeadId,
  connectGrblOverUsb,
  DEFAULT_MACHINE_CONFIG,
  detectPreferredCncUsbMode,
  formatDuration,
  formatMm,
  generateTextGcode,
  GrblSerialLink,
  parseGcodeProgram,
  stripGcodeComment,
} from '../utils/cncGrbl';

type CncTab = 'control' | 'design' | 'setup';
type JobState = 'idle' | 'running' | 'paused' | 'done' | 'stopped';

const STORAGE_KEY = 'aje_cnc_config_v1';
const MACROS_STORAGE_KEY = 'aje_cnc_macros_v1';
const JOG_STEPS = [0.1, 1, 5, 10];

function loadSavedConfig(): CncMachineConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_MACHINE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CncMachineConfig>;
    return { ...DEFAULT_MACHINE_CONFIG, ...parsed };
  } catch {
    return DEFAULT_MACHINE_CONFIG;
  }
}

function loadSavedMacros(): CncMacro[] {
  try {
    const raw = localStorage.getItem(MACROS_STORAGE_KEY);
    if (!raw) return DEFAULT_CNC_MACROS;
    const parsed = JSON.parse(raw) as CncMacro[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CNC_MACROS;
  } catch {
    return DEFAULT_CNC_MACROS;
  }
}

export const StJosephCncPage: React.FC = () => {
  const [config, setConfig] = useState<CncMachineConfig>(loadSavedConfig);
  const [activeTab, setActiveTab] = useState<CncTab>('control');
  const [jobName, setJobName] = useState('Starter Text Job');
  const [gcode, setGcode] = useState<string>(() =>
    generateTextGcode('ST. JOSEPH\nCNC', loadSavedConfig())
  );

  // Connection state
  const [connMode, setConnMode] = useState<CncConnectionMode>('sim');
  const [connLabel, setConnLabel] = useState('Simulator Mode');
  const [connError, setConnError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const linkRef = useRef<GrblSerialLink | null>(null);
  const preferredUsb = useMemo(() => detectPreferredCncUsbMode(), []);

  // Motion & job execution state
  const [headPos, setHeadPos] = useState<CncPoint>({ x: 0, y: 0, z: 3 });
  const [jogStep, setJogStep] = useState(1);
  const [jobState, setJobState] = useState<JobState>('idle');
  const [activeSegIdx, setActiveSegIdx] = useState(-1);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 4>(2);
  const [showRapids, setShowRapids] = useState(true);
  const [layerFilter, setLayerFilter] = useState<number | 'all'>('all');
  const [spindleOn, setSpindleOn] = useState(false);
  const [pausePrompt, setPausePrompt] = useState('');
  const [feedOverride, setFeedOverride] = useState(100);
  const [macros, setMacros] = useState<CncMacro[]>(loadSavedMacros);

  // Console log
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleInput, setConsoleInput] = useState('');
  const [logs, setLogs] = useState<Array<{ dir: 'sys' | 'tx' | 'rx'; text: string }>>([
    { dir: 'sys', text: 'Ready in Simulator Mode. Plug in Arduino Uno (GRBL 1.1) via USB or Android OTG to run real hardware.' },
  ]);

  const simTimerRef = useRef<number | null>(null);
  const streamAbortRef = useRef(false);
  const okResolverRef = useRef<((res: string) => void) | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const jobStateRef = useRef<JobState>('idle');
  jobStateRef.current = jobState;
  const feedOverrideRef = useRef(100);
  feedOverrideRef.current = feedOverride;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(macros));
    } catch {
      // ignore storage errors
    }
  }, [macros]);

  const addLog = useCallback((dir: 'sys' | 'tx' | 'rx', text: string) => {
    setLogs((prev) => [...prev.slice(-79), { dir, text }]);
  }, []);

  const parsed = useMemo(
    () => parseGcodeProgram(gcode, config.bedX, config.bedY, config.bedZ, config.toolFeedRate),
    [gcode, config.bedX, config.bedY, config.bedZ, config.toolFeedRate]
  );

  const activeTool = useMemo(
    () => CNC_TOOL_HEADS.find((t) => t.id === config.activeTool) || CNC_TOOL_HEADS[0],
    [config.activeTool]
  );

  const clearTimers = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      streamAbortRef.current = true;
      void linkRef.current?.close();
    };
  }, [clearTimers]);

  const handleGrblLine = useCallback(
    (line: string) => {
      // Parse real-time status report: <Idle|MPos:0.000,0.000,0.000|...>
      if (line.startsWith('<') && line.endsWith('>')) {
        const posMatch = line.match(/(?:MPos|WPos):([-\d.]+),([-\d.]+),([-\d.]+)/);
        if (posMatch) {
          setHeadPos({
            x: Number.parseFloat(posMatch[1]) || 0,
            y: Number.parseFloat(posMatch[2]) || 0,
            z: Number.parseFloat(posMatch[3]) || 0,
          });
        }
        return;
      }

      addLog('rx', line);
      if (okResolverRef.current && (line === 'ok' || line.startsWith('error') || line.startsWith('ALARM'))) {
        const resolve = okResolverRef.current;
        okResolverRef.current = null;
        resolve(line);
      }
    },
    [addLog]
  );

  const handleDisconnect = useCallback(async () => {
    streamAbortRef.current = true;
    clearTimers();
    if (okResolverRef.current) {
      okResolverRef.current('disconnected');
      okResolverRef.current = null;
    }
    await linkRef.current?.close();
    linkRef.current = null;
    setConnMode('sim');
    setConnLabel('Simulator Mode');
    setJobState('idle');
    addLog('sys', 'Disconnected — switched back to Simulator Mode.');
  }, [addLog, clearTimers]);

  const handleConnect = async (showAll = false) => {
    setConnError('');
    setConnecting(true);
    try {
      await linkRef.current?.close();
      const link = await connectGrblOverUsb(
        'auto',
        config.baudRate,
        handleGrblLine,
        () => {
          void handleDisconnect();
        },
        showAll
      );
      linkRef.current = link;
      setConnMode(link.mode);
      setConnLabel(link.label);
      setJobState('idle');
      addLog('sys', `Connected via ${link.label}`);

      // Wake GRBL and start gentle position polling
      await link.sendRaw('\r\n\r\n');
      pollTimerRef.current = window.setInterval(() => {
        if (linkRef.current && jobStateRef.current !== 'running') {
          void linkRef.current.sendRaw('?');
        }
      }, 650);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not open USB connection.';
      setConnError(msg);
      addLog('sys', msg);
    } finally {
      setConnecting(false);
    }
  };

  const sendCommand = useCallback(
    async (cmd: string) => {
      const trimmed = cmd.trim();
      if (!trimmed) return;
      addLog('tx', trimmed);
      if (linkRef.current) {
        await linkRef.current.sendLine(trimmed);
      }
    },
    [addLog]
  );

  const handleUpdateConfig = useCallback((patch: Partial<CncMachineConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectTool = (toolId: CncToolHeadId) => {
    const tool = CNC_TOOL_HEADS.find((t) => t.id === toolId);
    if (!tool) return;
    handleUpdateConfig({
      activeTool: tool.id,
      toolFeedRate: tool.feedRate,
      zUp: tool.zUp,
      zDown: tool.zDown,
      useSpindleRelay: tool.useSpindleRelay,
    });
    addLog('sys', `Switched tool preset to ${tool.label} (${tool.feedRate} mm/min).`);
  };

  const handleJog = async (axis: 'X' | 'Y' | 'Z', delta: number) => {
    const nextPos: CncPoint = {
      x: axis === 'X' ? Number((headPos.x + delta).toFixed(2)) : headPos.x,
      y: axis === 'Y' ? Number((headPos.y + delta).toFixed(2)) : headPos.y,
      z: axis === 'Z' ? Number((headPos.z + delta).toFixed(2)) : headPos.z,
    };
    if (connMode === 'sim') {
      setHeadPos({
        x: Math.max(0, Math.min(config.bedX, nextPos.x)),
        y: Math.max(0, Math.min(config.bedY, nextPos.y)),
        z: Math.max(-5, Math.min(config.bedZ, nextPos.z)),
      });
      addLog('tx', `$J=G91 ${axis}${delta.toFixed(2)} F${Math.round(config.toolFeedRate)}`);
      return;
    }
    await sendCommand(`$J=G91 ${axis}${delta.toFixed(2)} F${Math.round(config.toolFeedRate)}`);
    setHeadPos(nextPos);
  };

  const handleSetZero = async () => {
    setHeadPos({ x: 0, y: 0, z: 0 });
    await sendCommand('G92 X0 Y0 Z0');
    addLog('sys', 'Work zero set to current position (X0 Y0 Z0).');
  };

  const handleGoHome = async () => {
    if (connMode === 'sim') {
      setHeadPos({ x: 0, y: 0, z: config.zUp });
      addLog('sys', 'Returned to origin (0, 0).');
      return;
    }
    await sendCommand('G90');
    await sendCommand(`G0 Z${config.zUp.toFixed(2)}`);
    await sendCommand('G0 X0 Y0');
  };

  const handleToggleSpindle = async () => {
    const next = !spindleOn;
    setSpindleOn(next);
    await sendCommand(next ? activeTool.spindleOnCmd : activeTool.spindleOffCmd);
  };

  const handleAdjustFeedOverride = async (delta: -10 | -1 | 0 | 1 | 10) => {
    const next = delta === 0 ? 100 : Math.max(50, Math.min(200, feedOverride + delta));
    setFeedOverride(next);
    const rtByte =
      delta === 0
        ? '\x90'
        : delta === 10
          ? '\x91'
          : delta === -10
            ? '\x92'
            : delta === 1
              ? '\x93'
              : '\x94';
    if (linkRef.current) {
      await linkRef.current.sendRaw(rtByte);
    }
    addLog('sys', `Feed rate override: ${next}%`);
  };

  const handleLimitHome = async () => {
    if (connMode === 'sim') {
      setHeadPos({ x: 0, y: 0, z: 0 });
      addLog('tx', '$H');
      addLog('sys', 'Simulator homed to limit switches (0, 0, 0).');
      return;
    }
    await sendCommand('$H');
    addLog('sys', 'Homing cycle ($H) started — requires limit switches wired and $22=1 enabled.');
  };

  const sendCommandWait = useCallback(
    async (cmd: string): Promise<string> => {
      if (!linkRef.current) {
        addLog('tx', cmd);
        return 'ok';
      }
      const replyPromise = new Promise<string>((resolve) => {
        okResolverRef.current = resolve;
      });
      await sendCommand(cmd);
      return replyPromise;
    },
    [addLog, sendCommand]
  );

  const handleProbeZ = async (plateThickness: number, maxTravel: number, probeFeed: number) => {
    const retract = Number((plateThickness + 3).toFixed(2));
    if (connMode === 'sim') {
      setHeadPos((p) => ({ ...p, z: retract }));
      addLog('tx', `G91 / G38.2 Z-${maxTravel} F${probeFeed} / G92 Z${plateThickness} / G0 Z3 / G90`);
      addLog('sys', `Z-Probe complete (sim): tip set relative to ${plateThickness} mm plate, retracted to Z=${retract} mm.`);
      return;
    }
    const seq = [
      'G91',
      `G38.2 Z-${Math.abs(maxTravel).toFixed(2)} F${Math.round(probeFeed)}`,
      `G92 Z${plateThickness.toFixed(2)}`,
      'G0 Z3.00',
      'G90',
    ];
    addLog('sys', `Running Z-Probe sequence (plate ${plateThickness} mm)...`);
    for (const cmd of seq) {
      const reply = await sendCommandWait(cmd);
      if (reply !== 'ok') {
        addLog('sys', `Z-Probe halted at "${cmd}" (${reply}).`);
        await sendCommand('G90');
        return;
      }
    }
    addLog('sys', `Z-Probe complete — retracted 3 mm above ${plateThickness} mm plate.`);
  };

  const handleRunMacro = async (macro: CncMacro) => {
    const lines = macro.commands
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    addLog('sys', `Running macro: ${macro.label}`);
    for (const line of lines) {
      const reply = await sendCommandWait(line);
      if (reply !== 'ok') {
        addLog('sys', `Macro stopped at "${line}" (${reply}).`);
        return;
      }
    }
  };

  const handleAddMacro = (label: string, commands: string) => {
    const id = `m-${Date.now()}`;
    setMacros((prev) => [...prev, { id, label, commands }]);
  };

  const handleDeleteMacro = (id: string) => {
    setMacros((prev) => prev.filter((m) => m.id !== id));
  };

  const handleStop = useCallback(async () => {
    streamAbortRef.current = true;
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (okResolverRef.current) {
      okResolverRef.current('stopped');
      okResolverRef.current = null;
    }
    setPausePrompt('');
    setSpindleOn(false);
    setJobState('stopped');
    if (linkRef.current) {
      // Real-time GRBL soft reset stops motion immediately
      await linkRef.current.sendRaw('\x18');
      addLog('sys', 'Emergency Stop sent (GRBL reset). Check position before restarting.');
    } else {
      addLog('sys', 'Job stopped.');
    }
  }, [addLog]);

  const runSimulatorFrom = useCallback(
    (startIndex: number) => {
      if (parsed.segments.length === 0) {
        setJobState('idle');
        return;
      }
      setJobState('running');
      setPausePrompt('');

      const step = (idx: number) => {
        if (idx >= parsed.segments.length) {
          setJobState('done');
          setSpindleOn(false);
          addLog('sys', 'Simulation complete.');
          return;
        }
        const seg = parsed.segments[idx];
        setActiveSegIdx(idx);
        setHeadPos({ ...seg.to });
        setSpindleOn(seg.spindleOn);

        const baseMs = Math.max(18, Math.min(260, (seg.lengthMm / Math.max(80, seg.feedRate)) * 60000));
        const overrideFactor = Math.max(0.5, feedOverrideRef.current / 100);
        const delayMs = Math.max(10, Math.round(baseMs / (simSpeed * overrideFactor)));
        simTimerRef.current = window.setTimeout(() => step(idx + 1), delayMs);
      };

      step(startIndex);
    },
    [addLog, parsed.segments, simSpeed]
  );

  const runHardwareStream = useCallback(async () => {
    const link = linkRef.current;
    if (!link) return;
    streamAbortRef.current = false;
    setJobState('running');
    setPausePrompt('');
    addLog('sys', `Streaming ${parsed.commandCount} commands to ${connLabel}...`);

    const waitWhilePaused = async () => {
      while (jobStateRef.current === 'paused') {
        if (streamAbortRef.current) return false;
        await new Promise((r) => window.setTimeout(r, 120));
      }
      return !streamAbortRef.current;
    };

    for (let i = 0; i < parsed.lines.length; i++) {
      if (streamAbortRef.current) return;
      if (!(await waitWhilePaused())) return;

      const raw = parsed.lines[i];
      const clean = stripGcodeComment(raw);
      if (!clean) continue;

      if (/^M0\b/i.test(clean)) {
        jobStateRef.current = 'paused';
        setJobState('paused');
        const note = raw.split(';')[1]?.trim() || 'Paused — tap Resume when ready.';
        setPausePrompt(note);
        addLog('sys', note);
        if (!(await waitWhilePaused())) return;
        continue;
      }

      const segIdx = parsed.segments.findIndex((s) => s.lineIndex >= i);
      if (segIdx >= 0) {
        setActiveSegIdx(segIdx);
        setHeadPos({ ...parsed.segments[segIdx].to });
        setSpindleOn(parsed.segments[segIdx].spindleOn);
      }

      const replyPromise = new Promise<string>((resolve) => {
        okResolverRef.current = resolve;
      });
      await link.sendLine(clean);
      const reply = await replyPromise;
      if (reply !== 'ok' && reply !== 'stopped') {
        addLog('sys', `Halted on "${clean}" (${reply})`);
        setJobState('stopped');
        return;
      }
    }

    if (!streamAbortRef.current) {
      setJobState('done');
      setSpindleOn(false);
      addLog('sys', 'Job finished successfully.');
    }
  }, [addLog, connLabel, parsed.commandCount, parsed.lines, parsed.segments]);

  const handleRunOrResume = () => {
    if (parsed.segments.length === 0) {
      addLog('sys', 'Nothing to run — load or generate a design first.');
      return;
    }
    if (jobState === 'paused') {
      setPausePrompt('');
      if (connMode === 'sim') {
        runSimulatorFrom(Math.max(0, activeSegIdx + 1));
      } else {
        jobStateRef.current = 'running';
        setJobState('running');
        void linkRef.current?.sendRaw('~');
      }
      return;
    }
    setActiveSegIdx(-1);
    if (connMode === 'sim') {
      runSimulatorFrom(0);
    } else {
      void runHardwareStream();
    }
  };

  const handlePause = () => {
    if (jobState !== 'running') return;
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    jobStateRef.current = 'paused';
    setJobState('paused');
    if (linkRef.current) {
      void linkRef.current.sendRaw('!');
    }
    addLog('sys', 'Paused.');
  };

  const handleSendConfigLines = async (lines: string[]) => {
    for (const line of lines) {
      if (linkRef.current) {
        await sendCommand(line);
        await new Promise((r) => window.setTimeout(r, 80));
      } else {
        addLog('tx', line);
      }
    }
  };

  const progressPct =
    parsed.segments.length > 0 && activeSegIdx >= 0
      ? Math.min(100, Math.round(((activeSegIdx + 1) / parsed.segments.length) * 100))
      : 0;

  const statusText =
    jobState === 'running'
      ? connMode === 'sim'
        ? 'Simulating'
        : 'Running'
      : jobState === 'paused'
        ? 'Paused'
        : jobState === 'done'
          ? 'Finished'
          : jobState === 'stopped'
            ? 'Stopped'
            : 'Ready';

  const tabs: Array<{ id: CncTab; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'control', label: 'Control', Icon: Gamepad2 },
    { id: 'design', label: 'Design', Icon: FileCode2 },
    { id: 'setup', label: 'Build & Setup', Icon: Wrench },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-56px)] pb-24 sm:pb-12">
      {/* Compact App Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <StandaloneAppIcon app="cnc" size="sm" />
              <div className="min-w-0">
                <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#1F2328] tracking-normal truncate">
                  St. Joseph CNC
                </h1>
                <p className="text-xs text-slate-600 truncate">
                  Simple GRBL Controller · {config.bedX}×{config.bedY}×{config.bedZ} mm · {connLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {connMode === 'sim' ? (
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => void handleConnect(false)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Usb className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {connecting
                      ? 'Connecting...'
                      : preferredUsb === 'webusb-otg'
                        ? 'Connect USB OTG'
                        : 'Connect USB'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleDisconnect()}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#075985] bg-sky-50 border border-[#075985]/30 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Usb className="w-4 h-4" aria-hidden="true" />
                  <span>Disconnect</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleStop()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </button>

              <div className="hidden md:block">
                <StandaloneAppInstallButton app="cnc" isActiveRoute />
              </div>
            </div>
          </div>

          {connError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              <span>{connError}</span>
              {preferredUsb === 'webusb-otg' && (
                <button
                  type="button"
                  onClick={() => void handleConnect(true)}
                  className="font-semibold text-[#075985] underline whitespace-nowrap"
                >
                  Show all USB devices
                </button>
              )}
            </div>
          )}

          {/* Desktop 3-tab bar */}
          <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {activeTab === 'control' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Live Position + Bed Preview + Run Controls */}
            <div className="lg:col-span-7 space-y-4">
              {/* Coordinate Readout Strip */}
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 sm:gap-6 font-mono tabular-nums">
                  <div>
                    <span className="text-[11px] font-sans text-slate-500 block">X</span>
                    <span className="text-base sm:text-lg font-bold text-[#1F2328]">{formatMm(headPos.x)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-sans text-slate-500 block">Y</span>
                    <span className="text-base sm:text-lg font-bold text-[#1F2328]">{formatMm(headPos.y)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-sans text-slate-500 block">Z</span>
                    <span className="text-base sm:text-lg font-bold text-[#1F2328]">{formatMm(headPos.z)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-[#075985]">{statusText} · {progressPct}%</div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[180px]">{jobName}</div>
                </div>
              </div>

              {pausePrompt && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-950">
                  <span className="font-medium">{pausePrompt}</span>
                  <button
                    type="button"
                    onClick={handleRunOrResume}
                    className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap"
                  >
                    Resume
                  </button>
                </div>
              )}

              {/* Live Canvas Preview */}
              <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
                <CncCanvas
                  parsed={parsed}
                  bedX={config.bedX}
                  bedY={config.bedY}
                  headPos={headPos}
                  activeSegmentIndex={activeSegIdx}
                  layerFilter={layerFilter}
                  showRapids={showRapids}
                  is3dPenMode={config.activeTool === '3d-pen'}
                />

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#075985] transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Primary Run Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    {jobState === 'running' ? (
                      <button
                        type="button"
                        onClick={handlePause}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors whitespace-nowrap"
                      >
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>Pause</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRunOrResume}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-xl transition-colors whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>{jobState === 'paused' ? 'Resume' : connMode === 'sim' ? 'Run Preview' : 'Start Job'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleStop()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
                    >
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    {connMode === 'sim' && (
                      <button
                        type="button"
                        onClick={() => setSimSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
                        className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {simSpeed}×
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowRapids((v) => !v)}
                      className={`min-h-[38px] px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                        showRapids
                          ? 'bg-sky-50 border-[#075985]/30 text-[#075985]'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      Air moves
                    </button>
                    {parsed.layers.length > 1 && (
                      <select
                        value={layerFilter === 'all' ? 'all' : String(layerFilter)}
                        onChange={(e) =>
                          setLayerFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                        }
                        aria-label="Filter layer"
                        className="min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                      >
                        <option value="all">All layers ({parsed.layers.length})</option>
                        {parsed.layers.map((z, idx) => (
                          <option key={z} value={String(z)}>
                            Layer {idx + 1} (Z{z})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>
                    {parsed.segments.length} moves · {parsed.totalWorkMm.toFixed(1)} mm path · ~{formatDuration(parsed.estimatedSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('design')}
                    className="font-semibold text-[#075985] hover:underline whitespace-nowrap"
                  >
                    Change design →
                  </button>
                </div>

                {/* Live GRBL Feed Rate Override (0x90–0x94) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-700">
                    Feed Override:{' '}
                    <span className="font-mono text-[#075985] tabular-nums">{feedOverride}%</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {([-10, -1, 0, 1, 10] as const).map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => void handleAdjustFeedOverride(delta)}
                        className={`min-h-[36px] px-2.5 py-1 text-xs font-mono font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          delta === 0
                            ? 'bg-sky-50 border-[#075985]/30 text-[#075985] hover:bg-sky-100'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {delta === 0 ? '100%' : delta > 0 ? `+${delta}%` : `${delta}%`}
                      </button>
                    ))}
                  </div>
                </div>

                {parsed.warning && (
                  <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {parsed.warning}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Thumb-Friendly Jog Pad + Tool Accessory + Console */}
            <div className="lg:col-span-5 space-y-4">
              {/* Jog Pad */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1F2328]">Move Head (Jog)</h2>
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                    {JOG_STEPS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setJogStep(s)}
                        className={`min-h-[34px] px-2.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                          jogStep === s ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {/* Row 1 */}
                  <div />
                  <button
                    type="button"
                    onClick={() => void handleJog('Y', jogStep)}
                    aria-label={`Move Y plus ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-[#1F2328] flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowUp className="w-5 h-5 text-[#075985]" aria-hidden="true" />
                    <span>Y+</span>
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => void handleJog('Z', jogStep)}
                    aria-label={`Move Z up ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-[0.97] text-[#075985] border border-sky-200 flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowUp className="w-4 h-4" aria-hidden="true" />
                    <span>Z+</span>
                  </button>

                  {/* Row 2 */}
                  <button
                    type="button"
                    onClick={() => void handleJog('X', -jogStep)}
                    aria-label={`Move X minus ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-[#1F2328] flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowLeft className="w-5 h-5 text-[#075985]" aria-hidden="true" />
                    <span>X−</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGoHome()}
                    aria-label="Return to origin"
                    className="min-h-[54px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.97] text-slate-700 flex flex-col items-center justify-center font-semibold text-[11px] transition-all"
                  >
                    <Home className="w-4 h-4 text-slate-600" aria-hidden="true" />
                    <span>Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleJog('X', jogStep)}
                    aria-label={`Move X plus ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-[#1F2328] flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowRight className="w-5 h-5 text-[#075985]" aria-hidden="true" />
                    <span>X+</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleJog('Z', -jogStep)}
                    aria-label={`Move Z down ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-[0.97] text-[#075985] border border-sky-200 flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                    <span>Z−</span>
                  </button>

                  {/* Row 3 */}
                  <div />
                  <button
                    type="button"
                    onClick={() => void handleJog('Y', -jogStep)}
                    aria-label={`Move Y minus ${jogStep} millimeters`}
                    className="min-h-[54px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.97] text-[#1F2328] flex flex-col items-center justify-center font-semibold text-xs transition-all"
                  >
                    <ArrowDown className="w-5 h-5 text-[#075985]" aria-hidden="true" />
                    <span>Y−</span>
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => void handleSetZero()}
                    className="min-h-[54px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.97] text-[#1F2328] flex flex-col items-center justify-center font-semibold text-[11px] transition-all"
                  >
                    <Crosshair className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <span>Set 0</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => void handleToggleSpindle()}
                    className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      spindleOn
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Tool: {spindleOn ? 'ON (M3)' : 'OFF (M5)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLimitHome()}
                    title="Requires limit switches wired and $22=1 in GRBL"
                    className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#075985] bg-sky-50 border border-[#075985]/30 hover:bg-sky-100 rounded-lg whitespace-nowrap"
                  >
                    Home ($H)
                  </button>
                  <button
                    type="button"
                    onClick={() => void sendCommand('$X')}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                  >
                    Unlock ($X)
                  </button>
                </div>
              </div>

              {/* Tool Head / Accessory Picker */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1F2328] inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <span>Mounted Tool Head</span>
                  </h2>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {config.toolFeedRate} mm/min
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                  {CNC_TOOL_HEADS.map((tool) => {
                    const active = config.activeTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => handleSelectTool(tool.id)}
                        className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg border transition-colors text-left ${
                          active
                            ? 'bg-sky-50 border-[#075985] text-[#0C4A6E]'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {tool.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeTool.safetyNote}
                </p>
              </div>

              <CncAdvancedPanel
                macros={macros}
                onAddMacro={handleAddMacro}
                onDeleteMacro={handleDeleteMacro}
                onRunMacro={handleRunMacro}
                onProbeZ={handleProbeZ}
                isSim={connMode === 'sim'}
              />

              {/* Collapsible Serial / GRBL Console */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setConsoleOpen((o) => !o)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#1F2328] hover:bg-slate-50 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <span>GRBL Console ({logs.length})</span>
                  </span>
                  {consoleOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {consoleOpen && (
                  <div className="border-t border-slate-200">
                    <div className="h-44 overflow-y-auto bg-slate-950 text-slate-100 p-3 font-mono text-[11px] space-y-1">
                      {logs.map((entry, idx) => (
                        <div
                          key={idx}
                          className={
                            entry.dir === 'tx'
                              ? 'text-sky-300'
                              : entry.dir === 'rx'
                                ? 'text-emerald-300'
                                : 'text-slate-400'
                          }
                        >
                          {entry.dir === 'tx' ? '> ' : entry.dir === 'rx' ? '< ' : ''}
                          {entry.text}
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!consoleInput.trim()) return;
                        void sendCommand(consoleInput);
                        setConsoleInput('');
                      }}
                      className="flex items-center gap-2 p-2.5 bg-slate-50 border-t border-slate-200"
                    >
                      <input
                        type="text"
                        value={consoleInput}
                        onChange={(e) => setConsoleInput(e.target.value)}
                        placeholder="$$, G0 X10, M3 S1000..."
                        className="flex-1 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'design' && (
          <CncDesignTab
            config={config}
            gcode={gcode}
            parsed={parsed}
            onChangeGcode={(next, name) => {
              setGcode(next);
              if (name) setJobName(name);
              setActiveSegIdx(-1);
              setJobState('idle');
            }}
            onSendToControl={() => setActiveTab('control')}
          />
        )}

        {activeTab === 'setup' && (
          <CncSetupTab
            config={config}
            isConnected={connMode !== 'sim'}
            onUpdateConfig={handleUpdateConfig}
            onSendConfigLines={handleSendConfigLines}
          />
        )}
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="CNC sections"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 h-14"
      >
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-[#075985]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
