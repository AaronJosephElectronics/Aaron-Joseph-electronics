import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  HelpCircle,
  Loader2,
  MoreHorizontal,
  Play,
  RotateCcw,
  Save,
  Send,
  Square,
  Terminal,
  Trash2,
  Usb,
  Wifi,
  Bluetooth,
  Zap,
} from 'lucide-react';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';

type DemoTab = 'hub' | 'code' | 'monitor' | 'board';
type DemoBoard = 'ESP32 WROOM' | 'NodeMCU-32S' | 'Arduino Nano' | 'Arduino Uno R3';
type DemoTransport = 'USB' | 'BLE' | 'Wi-Fi';
type RunMode = 'live' | 'standalone';

interface LogLine {
  id: number;
  time: string;
  tag: 'TX' | 'RX' | 'SYS';
  text: string;
}

const DEFAULT_SCRIPT = `Run forever
Look p2 for 300ms
Dlook for 200ms

If p2=high
Then p6 for 600ms
To on
Then p6 for 400ms
To off`;

const DRAFT_KEY = 'aje_st_joseph_demo_draft_v1';
const BOARD_KEY = 'aje_st_joseph_demo_board_v1';

const COMMAND_CHIPS = [
  'Run forever',
  'Run once',
  'Look p2 for 300ms',
  'Dlook for 200ms',
  'If p2=high',
  'Then p6 for 600ms',
  'To on',
  'To off',
];

const BOARDS: Array<{ name: DemoBoard; transports: DemoTransport[]; note: string }> = [
  { name: 'ESP32 WROOM', transports: ['USB', 'BLE', 'Wi-Fi'], note: 'Full USB, BLE, Wi-Fi & save support' },
  { name: 'NodeMCU-32S', transports: ['USB', 'BLE', 'Wi-Fi'], note: 'Full USB, BLE, Wi-Fi & save support' },
  { name: 'Arduino Nano', transports: ['USB'], note: 'USB serial only (smaller memory)' },
  { name: 'Arduino Uno R3', transports: ['USB'], note: 'USB serial only (smaller memory)' },
];

function nowTime() {
  return new Date().toTimeString().slice(0, 8);
}

function checkStJosephScript(script: string): { ok: boolean; lines: number; messages: string[] } {
  const rawLines = script
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length === 0) {
    return { ok: false, lines: 0, messages: ['Add at least one command before running.'] };
  }

  const issues: string[] = [];
  rawLines.forEach((line, idx) => {
    const low = line.toLowerCase();
    const valid =
      low === 'run forever' ||
      low === 'run once' ||
      /^run\s+\w+$/i.test(line) ||
      /^do\s+\w+$/i.test(line) ||
      /^look\s+p\d+(\s+for\s+\d+(ns|us|ms|s))?$/i.test(line) ||
      /^dlook(\s+for\s+\d+(ns|us|ms|s))?$/i.test(line) ||
      /^if\s+p\d+\s*=\s*(high|low|on|off|1|0)$/i.test(line) ||
      /^then\s+p\d+(\s+for\s+\d+(ns|us|ms|s))?$/i.test(line) ||
      /^to\s+(on|off|high|low)$/i.test(line);

    if (!valid) {
      issues.push(`Line ${idx + 1} ("${line}") wasn't recognized. Check pin names (like p2) and time units (ns, us, ms, s).`);
    }
  });

  return {
    ok: issues.length === 0,
    lines: rawLines.length,
    messages: issues,
  };
}

export const StJosephAppDemoPage: React.FC = () => {
  const [tab, setTab] = useState<DemoTab>('hub');

  // Auto-saved preferences
  const [board, setBoard] = useState<DemoBoard>(() => {
    try {
      const saved = window.localStorage.getItem(BOARD_KEY) as DemoBoard | null;
      if (saved && BOARDS.some((b) => b.name === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'ESP32 WROOM';
  });

  const [script, setScript] = useState<string>(() => {
    try {
      return window.localStorage.getItem(DRAFT_KEY) || DEFAULT_SCRIPT;
    } catch {
      return DEFAULT_SCRIPT;
    }
  });

  const [transport, setTransport] = useState<DemoTransport>('USB');
  const [runMode, setRunMode] = useState<RunMode>('live');

  // Connection & flash simulation states
  const [connState, setConnState] = useState<'disconnected' | 'connecting' | 'connected' | 'low-power'>('disconnected');
  const [flashPhase, setFlashPhase] = useState<'idle' | 'flashing' | 'done' | 'error'>('idle');
  const [flashProgress, setFlashProgress] = useState(0);
  const [showHelp, setShowHelp] = useState(false);

  // Code actions
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeNotice, setCodeNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Live board simulation
  const [running, setRunning] = useState(false);
  const [pin2High, setPin2High] = useState(true);
  const [pin6On, setPin6On] = useState(false);
  const [simStepText, setSimStepText] = useState('Idle');
  const pin2Ref = useRef(pin2High);
  pin2Ref.current = pin2High;

  // Serial monitor logs
  const [logs, setLogs] = useState<LogLine[]>([
    { id: 1, time: nowTime(), tag: 'SYS', text: 'Demo ready. Tap Connect on the Hub tab to try the flow.' },
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const nextLogId = useRef(2);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const boardMeta = useMemo(() => BOARDS.find((b) => b.name === board) ?? BOARDS[0], [board]);

  // Persist draft and selected board automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_KEY, script);
    } catch {
      // ignore
    }
  }, [script]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOARD_KEY, board);
    } catch {
      // ignore
    }
    if (!boardMeta.transports.includes(transport)) {
      setTransport('USB');
    }
  }, [board, boardMeta.transports, transport]);

  useEffect(() => {
    if (logs.length > 0 && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const addLog = (tag: LogLine['tag'], text: string) => {
    setLogs((prev) => {
      const next = [...prev, { id: nextLogId.current++, time: nowTime(), tag, text }];
      return next.length > 100 ? next.slice(next.length - 100) : next;
    });
  };

  // Simulated St Joseph runner loop
  useEffect(() => {
    if (!running) {
      setSimStepText('Stopped');
      return;
    }

    let step = 0;
    const isForever = /run\s+forever/i.test(script);
    const interval = window.setInterval(() => {
      if (step === 0) {
        setSimStepText('Look p2 for 300ms');
        addLog('RX', `READ P2 -> ${pin2Ref.current ? 'HIGH' : 'LOW'}`);
      } else if (step === 1) {
        setSimStepText('Dlook for 200ms');
      } else if (step === 2) {
        if (pin2Ref.current) {
          setPin6On(true);
          setSimStepText('If p2=high → Then p6 ON (600ms)');
          addLog('TX', runMode === 'live' ? 'SET P6 ON' : '[BOARD] P6 -> ON');
        } else {
          setPin6On(false);
          setSimStepText('p2 is LOW → skipping Then p6 ON');
        }
      } else if (step === 3) {
        setPin6On(false);
        setSimStepText('Then p6 OFF (400ms)');
        if (pin2Ref.current) {
          addLog('TX', runMode === 'live' ? 'SET P6 OFF' : '[BOARD] P6 -> OFF');
        }
      }

      step += 1;
      if (step > 3) {
        if (isForever) {
          step = 0;
        } else {
          setRunning(false);
          setSimStepText('Finished (Run once)');
          addLog('SYS', 'Script finished (Run once).');
        }
      }
    }, 650);

    return () => window.clearInterval(interval);
  }, [running, script, runMode]);

  const handleToggleConnect = () => {
    if (connState === 'connected') {
      setConnState('disconnected');
      setRunning(false);
      addLog('SYS', `${transport} disconnected from ${board}.`);
      return;
    }
    setConnState('connecting');
    setFlashPhase('idle');
    addLog('SYS', `Connecting to ${board} via ${transport}...`);
    window.setTimeout(() => {
      setConnState('connected');
      addLog('SYS', `Connected to ${board} (${transport} Demo).`);
    }, 850);
  };

  const handleFlashEngine = (simulateLowPower = false) => {
    if (connState !== 'connected' && connState !== 'low-power') {
      setConnState('connecting');
    }
    setFlashPhase('flashing');
    setFlashProgress(18);
    setShowHelp(false);
    addLog('SYS', `Flashing St Joseph Engine (.bin) to ${board}...`);

    window.setTimeout(() => setFlashProgress(55), 420);
    window.setTimeout(() => {
      if (simulateLowPower) {
        setFlashProgress(62);
        setFlashPhase('error');
        setConnState('low-power');
        setShowHelp(true);
        addLog('SYS', 'Upload failed: board reset (possible low USB power from phone).');
      } else {
        setFlashProgress(100);
        setFlashPhase('done');
        setConnState('connected');
        addLog('SYS', `St Joseph Engine flashed to ${board}. Ready for scripts!`);
      }
    }, 1150);
  };

  const handleRunOrSave = () => {
    const check = checkStJosephScript(script);
    if (!check.ok) {
      setCodeNotice({ tone: 'err', text: check.messages[0] });
      return;
    }

    setCodeBusy(true);
    setCodeNotice(null);
    window.setTimeout(() => {
      setCodeBusy(false);
      if (connState !== 'connected') {
        setConnState('connected');
        addLog('SYS', `Auto-connected ${board} (${transport} Demo).`);
      }

      if (runMode === 'live') {
        setRunning(true);
        setCodeNotice({ tone: 'ok', text: `Running ${check.lines} lines in Live Test Mode.` });
        addLog('SYS', `Live Test started (${check.lines} lines).`);
        setTab('board');
      } else {
        setRunning(true);
        setCodeNotice({
          tone: 'ok',
          text: `Saved ${check.lines} lines to ${board} — keeps running even if you unplug!`,
        });
        addLog('TX', `SAVE_SCRIPT (${check.lines} lines)`);
        addLog('RX', 'OK SAVED TO FLASH');
      }
    }, 500);
  };

  const handleCheckSyntax = () => {
    const check = checkStJosephScript(script);
    setShowMoreMenu(false);
    if (check.ok) {
      setCodeNotice({ tone: 'ok', text: `Looks good! All ${check.lines} lines understood.` });
    } else {
      setCodeNotice({ tone: 'err', text: check.messages[0] });
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
    setShowMoreMenu(false);
  };

  const handleInsertChip = (chip: string) => {
    setScript((prev) => `${prev.trimEnd()}${prev.trim().length ? '\n' : ''}${chip}`);
    setCodeNotice(null);
  };

  const handleSendCmd = (text?: string) => {
    const msg = (text ?? cmdInput).trim();
    if (!msg) return;
    addLog('TX', msg);
    if (msg.toUpperCase() === 'PING') addLog('RX', 'PONG (ST JOSEPH ENGINE DEMO)');
    else if (msg.toUpperCase() === 'READ P2') addLog('RX', `P2 = ${pin2High ? 'HIGH' : 'LOW'}`);
    else if (msg.toUpperCase() === 'P6 ON') {
      setPin6On(true);
      addLog('RX', 'OK P6 ON');
    } else if (msg.toUpperCase() === 'P6 OFF') {
      setPin6On(false);
      addLog('RX', 'OK P6 OFF');
    } else {
      addLog('RX', `ECHO: ${msg}`);
    }
    if (!text) setCmdInput('');
  };

  const handleClearLog = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setLogs([]);
    setConfirmClear(false);
  };

  const connBadgeClass =
    connState === 'connected'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : connState === 'connecting'
        ? 'bg-[#F0F9FF] border-[#075985]/30 text-[#075985]'
        : connState === 'low-power'
          ? 'bg-amber-50 border-amber-300 text-amber-800'
          : 'bg-slate-100 border-slate-300 text-slate-700';

  return (
    <section className="py-8 sm:py-12 bg-[#ECECEC] min-h-[82vh]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <StandaloneAppIcon app="esp" size="sm" />
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-[#075985]">
                Standalone App · Aaron Joseph Electronics
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#282523] tracking-tight">
                St. Joseph ESP
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                One panel at a time, big thumb buttons, sticky status bar, auto-saved script, and low-power recovery help.
              </p>
            </div>
          </div>
          <StandaloneAppInstallButton app="esp" isActiveRoute className="shrink-0" />
        </div>

        {/* Phone-first App Frame */}
        <div className="max-w-[440px] mx-auto bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-sm flex flex-col min-h-[600px]">
          {/* Sticky Connection Status Bar */}
          <div className="px-4 py-3 bg-[#F4F5F6] border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${connBadgeClass}`}>
                {connState === 'connecting' ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : connState === 'low-power' ? (
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      connState === 'connected' ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                )}
                <span>
                  {connState === 'connected'
                    ? `${transport} Connected`
                    : connState === 'connecting'
                      ? 'Connecting...'
                      : connState === 'low-power'
                        ? 'Low Power Warning'
                        : 'Not connected'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">{board}</p>
            </div>

            <button
              type="button"
              onClick={handleToggleConnect}
              disabled={connState === 'connecting'}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                connState === 'connected'
                  ? 'bg-white text-[#1F2328] border border-slate-300 hover:bg-slate-100'
                  : 'bg-[#075985] text-white hover:bg-[#0C4A6E]'
              }`}
            >
              {connState === 'connected' ? 'Disconnect' : 'Connect'}
            </button>
          </div>

          {/* Active Screen Panel (One Panel at a Time!) */}
          <div className="flex-1 p-4 space-y-4 overflow-y-auto">
            {/* TAB 1: HUB */}
            {tab === 'hub' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">1. Pick your board</p>
                  <div className="grid grid-cols-2 gap-2">
                    {BOARDS.map((b) => {
                      const active = b.name === board;
                      return (
                        <button
                          key={b.name}
                          type="button"
                          onClick={() => setBoard(b.name)}
                          className={`min-h-[52px] px-3 py-2 text-left rounded-xl border text-xs transition-colors ${
                            active
                              ? 'bg-[#F0F9FF] border-[#075985] text-[#075985]'
                              : 'bg-[#F4F5F6] border-slate-200 text-[#1F2328] hover:bg-slate-100'
                          }`}
                        >
                          <p className="font-bold">{b.name}</p>
                          <p className="text-[11px] opacity-80 mt-0.5">{b.transports.join(' · ')}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">2. Pick connection</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['USB', 'BLE', 'Wi-Fi'] as DemoTransport[]).map((tr) => {
                      const supported = boardMeta.transports.includes(tr);
                      const active = transport === tr;
                      return (
                        <button
                          key={tr}
                          type="button"
                          disabled={!supported}
                          onClick={() => setTransport(tr)}
                          className={`min-h-[48px] px-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                            active && supported
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {tr === 'USB' && <Usb className="w-3.5 h-3.5" aria-hidden="true" />}
                          {tr === 'BLE' && <Bluetooth className="w-3.5 h-3.5" aria-hidden="true" />}
                          {tr === 'Wi-Fi' && <Wifi className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{tr}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">{boardMeta.note}.</p>
                </div>

                {/* Base Engine Flasher Demo */}
                <div className="p-4 rounded-xl bg-[#F4F5F6] border border-slate-200 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-[#1F2328]">St Joseph Engine (.bin)</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Flash once over USB so you can send scripts anytime without compiling.
                    </p>
                  </div>

                  {flashPhase !== 'idle' && (
                    <div className="space-y-1.5">
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            flashPhase === 'error'
                              ? 'bg-amber-500'
                              : flashPhase === 'done'
                                ? 'bg-emerald-500'
                                : 'bg-[#075985]'
                          }`}
                          style={{ width: `${flashProgress}%` }}
                        />
                      </div>
                      <p className="text-xs font-medium text-slate-700">
                        {flashPhase === 'flashing' && `Uploading… ${flashProgress}%`}
                        {flashPhase === 'done' && 'Done! Board is ready for St Joseph scripts.'}
                        {flashPhase === 'error' && 'Upload stopped — your phone may not supply enough USB power.'}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={flashPhase === 'flashing'}
                      onClick={() => handleFlashEngine(false)}
                      className="min-h-[48px] px-3 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      {flashPhase === 'flashing' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Zap className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{flashPhase === 'flashing' ? 'Flashing…' : 'Flash Engine'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={flashPhase === 'flashing'}
                      onClick={() => handleFlashEngine(true)}
                      className="min-h-[48px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 text-[#1F2328] text-xs font-semibold"
                    >
                      Test Low Power
                    </button>
                  </div>
                </div>

                {/* Collapsible Help / Low Power Checklist */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowHelp((prev) => !prev)}
                    className="w-full min-h-[46px] px-4 py-2.5 bg-white flex items-center justify-between text-xs font-semibold text-[#1F2328]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                      <span>Help / Low Power Checklist</span>
                    </span>
                    {showHelp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showHelp && (
                    <ul className="px-4 pb-4 pt-2 bg-amber-50/70 border-t border-amber-200 text-xs text-slate-800 space-y-1.5 list-disc list-inside">
                      <li>Use a <strong>powered USB hub</strong> or external <strong>5 V supply</strong> with shared <strong>GND</strong>.</li>
                      <li>Unplug extra sensors, displays, or LED strips while flashing.</li>
                      <li>Check that your cable is a <strong>data USB cable</strong> (not charge-only).</li>
                      <li>If stuck connecting, hold the board’s <strong>BOOT</strong> button for 2 seconds and retry.</li>
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: CODE */}
            {tab === 'code' && (
              <div className="space-y-3.5">
                {/* Mode toggle */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F5F6] border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setRunMode('live')}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                      runMode === 'live' ? 'bg-white text-[#075985] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Live Test Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setRunMode('standalone')}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                      runMode === 'standalone' ? 'bg-white text-[#075985] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Save to Board
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  {runMode === 'live'
                    ? 'Phone sends each step live while you test pins.'
                    : 'Saves the script to the board so it runs on its own after unplugging.'}
                </p>

                {/* Primary buttons: Max 2 side-by-side! */}
                <div className="relative grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={codeBusy}
                    onClick={handleRunOrSave}
                    className="min-h-[48px] px-3 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    {codeBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : runMode === 'live' ? (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Save className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{runMode === 'live' ? 'Run Live' : 'Save to Board'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowMoreMenu((prev) => !prev)}
                    className="min-h-[48px] px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#1F2328] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                    <span>More…</span>
                  </button>

                  {showMoreMenu && (
                    <div className="absolute right-0 top-[54px] z-10 w-52 bg-white border border-slate-300 rounded-xl shadow-md p-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={handleCheckSyntax}
                        className="w-full min-h-[42px] px-3 text-left text-xs font-semibold text-[#1F2328] hover:bg-[#F4F5F6] rounded-lg"
                      >
                        Check Script
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode()}
                        className="w-full min-h-[42px] px-3 text-left text-xs font-semibold text-[#1F2328] hover:bg-[#F4F5F6] rounded-lg inline-flex items-center gap-2"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScript(DEFAULT_SCRIPT);
                          setCodeNotice({ tone: 'ok', text: 'Reset to default St Joseph example.' });
                          setShowMoreMenu(false);
                        }}
                        className="w-full min-h-[42px] px-3 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg inline-flex items-center gap-2"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Example</span>
                      </button>
                    </div>
                  )}
                </div>

                {codeNotice && (
                  <p
                    className={`text-xs rounded-lg px-3 py-2 border ${
                      codeNotice.tone === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {codeNotice.text}
                  </p>
                )}

                {/* One-tap command chips */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">Tap to insert command:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMAND_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleInsertChip(chip)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/25 text-[#075985] text-xs font-medium"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile-safe code editor (no autocorrect / autocapitalize) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>St Joseph Script</span>
                    <span>Auto-saved on phone</span>
                  </div>
                  <textarea
                    aria-label="St Joseph demo script editor"
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    rows={9}
                    className="w-full p-3.5 rounded-xl bg-[#1F2328] text-slate-100 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#075985]"
                  />
                </div>
              </div>
            )}

            {/* TAB 3: MONITOR */}
            {tab === 'monitor' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700">Live Serial Log ({logs.length})</p>
                  <button
                    type="button"
                    onClick={handleClearLog}
                    disabled={logs.length === 0}
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 ${
                      confirmClear
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{confirmClear ? 'Tap again to clear' : 'Clear'}</span>
                  </button>
                </div>

                <div
                  ref={logContainerRef}
                  className="h-[270px] overflow-y-auto rounded-xl bg-[#1F2328] text-slate-100 p-3 text-xs space-y-1"
                >
                  {logs.length === 0 ? (
                    <p className="text-slate-400">Log cleared.</p>
                  ) : (
                    logs.map((line) => (
                      <div key={line.id} className="break-words">
                        <span className="text-slate-500 mr-1.5">{line.time}</span>
                        <span
                          className={`font-semibold mr-1.5 ${
                            line.tag === 'TX'
                              ? 'text-sky-300'
                              : line.tag === 'RX'
                                ? 'text-emerald-300'
                                : 'text-amber-300'
                          }`}
                        >
                          [{line.tag}]
                        </span>
                        <span>{line.text}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {['PING', 'READ P2', 'P6 ON', 'P6 OFF'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSendCmd(q)}
                      className="min-h-[44px] rounded-xl bg-[#F4F5F6] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2328]"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendCmd();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={cmdInput}
                    onChange={(e) => setCmdInput(e.target.value)}
                    placeholder="Send command…"
                    autoCapitalize="none"
                    autoCorrect="off"
                    className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
                  />
                  <button
                    type="submit"
                    className="min-h-[46px] px-4 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB 4: BOARD LIVE TEST */}
            {tab === 'board' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#F4F5F6] border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1F2328]">{board}</span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        running
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {running ? 'Running' : 'Stopped'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Step: <strong className="text-[#1F2328]">{simStepText}</strong>
                  </p>
                </div>

                {/* Virtual Pin 2 Input Switch */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !pin2High;
                    setPin2High(next);
                    addLog('RX', `PIN P2 CHANGED -> ${next ? 'HIGH' : 'LOW'}`);
                  }}
                  className={`w-full min-h-[64px] px-4 rounded-xl border flex items-center justify-between transition-colors ${
                    pin2High
                      ? 'bg-[#F0F9FF] border-[#075985] text-[#075985]'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="text-left">
                    <p className="text-sm font-bold">Pin p2 (Input Sensor)</p>
                    <p className="text-xs opacity-80">Tap to switch HIGH / LOW</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-white border border-current text-xs font-bold">
                    {pin2High ? 'HIGH' : 'LOW'}
                  </span>
                </button>

                {/* Virtual Pin 6 Output LED */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#1F2328]">Pin p6 (Output LED)</p>
                    <p className="text-xs text-slate-600">Controlled by your St Joseph script</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-full border transition-all ${
                        pin6On
                          ? 'bg-emerald-400 border-emerald-600 shadow-[0_0_16px_rgba(16,185,129,0.75)]'
                          : 'bg-slate-200 border-slate-300'
                      }`}
                    />
                    <span className="text-xs font-bold text-[#1F2328] w-8">{pin6On ? 'ON' : 'OFF'}</span>
                  </div>
                </div>

                {/* Big Run / Stop controls (Max 2 side-by-side) */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const check = checkStJosephScript(script);
                      if (!check.ok) {
                        setTab('code');
                        setCodeNotice({ tone: 'err', text: check.messages[0] });
                        return;
                      }
                      setRunning(true);
                      addLog('SYS', `Started script in ${runMode === 'live' ? 'Live Test Mode' : 'Standalone Mode'}.`);
                    }}
                    disabled={running}
                    className="min-h-[48px] rounded-xl bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Run</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setPin6On(false);
                      addLog('SYS', 'Script stopped.');
                    }}
                    disabled={!running}
                    className="min-h-[48px] rounded-xl bg-[#1F2328] hover:bg-slate-700 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Square className="w-4 h-4" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Tab Bar — 4 big thumb-friendly tabs */}
          <nav
            aria-label="St Joseph Mobile App Demo navigation"
            className="grid grid-cols-4 p-1.5 gap-1.5 border-t border-slate-200 bg-white"
          >
            {[
              { id: 'hub' as DemoTab, label: 'Hub', icon: Usb },
              { id: 'code' as DemoTab, label: 'Code', icon: Code2 },
              { id: 'monitor' as DemoTab, label: 'Monitor', icon: Terminal },
              { id: 'board' as DemoTab, label: 'Board', icon: Cpu },
            ].map((item) => {
              const active = tab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[54px] flex flex-col items-center justify-center gap-1 text-xs font-semibold rounded-xl transition-colors ${
                    active ? 'bg-[#075985] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </section>
  );
};
