import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Flame,
  Loader2,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react';
import type { IdeBoardId } from '../utils/arduinoSketchChecker';
import {
  CloudCompileConfig,
  CloudCompileStep,
  CompiledBinRecord,
  downloadCloudCompileBinary,
  getCloudCompileConfig,
  isCloudCompileBoardSupported,
  pollCloudCompileStatus,
  startCloudCompile,
} from '../utils/cloudCompileClient';

interface CloudCompilePanelProps {
  sketchCode: string;
  sketchName: string;
  boardId: IdeBoardId;
  externalCompiledBins?: CompiledBinRecord[];
  externalLiveCompile?: {
    state: 'idle' | 'starting' | 'polling' | 'ready' | 'failed';
    elapsedSec: number;
    steps: CloudCompileStep[];
    logs: string[];
    runUrl: string | null;
    error: string;
  };
  onBinRecordReady?: (record: CompiledBinRecord) => void;
  onCompiledBinReady: (file: File, flashOffset: string, autoFlash: boolean) => void;
}

const BOARD_LABELS: Record<'esp32' | 'esp32s3' | 'esp32c3', string> = {
  esp32: 'ESP32 / NodeMCU-32S',
  esp32s3: 'ESP32-S3 DevKitC',
  esp32c3: 'ESP32-C3 SuperMini / DevKit',
};

const BOARD_FQBN_LABELS: Record<'esp32' | 'esp32s3' | 'esp32c3', string> = {
  esp32: 'esp32:esp32:esp32',
  esp32s3: 'esp32:esp32:esp32s3',
  esp32c3: 'esp32:esp32:esp32c3',
};

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatStepDuration(step: CloudCompileStep): string | null {
  if (!step.startedAt) return null;
  const startMs = Date.parse(step.startedAt);
  if (!Number.isFinite(startMs)) return null;
  const endMs = step.completedAt ? Date.parse(step.completedAt) : Date.now();
  if (!Number.isFinite(endMs) || endMs < startMs) return null;
  const secs = Math.max(0, Math.round((endMs - startMs) / 1000));
  return `${secs}s`;
}

export const CloudCompilePanel: React.FC<CloudCompilePanelProps> = ({
  sketchCode,
  sketchName,
  boardId,
  externalCompiledBins,
  externalLiveCompile,
  onBinRecordReady,
  onCompiledBinReady,
}) => {
  const [config, setConfig] = useState<CloudCompileConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [jobState, setJobState] = useState<'idle' | 'starting' | 'polling' | 'ready' | 'failed'>('idle');
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [runUrl, setRunUrl] = useState<string | null>(null);
  const [steps, setSteps] = useState<CloudCompileStep[]>([]);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [copiedLog, setCopiedLog] = useState(false);
  const [compiledBins, setCompiledBins] = useState<CompiledBinRecord[]>([]);

  const pollTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const seenStepStatesRef = useRef<Map<string, string>>(new Map());
  const compilerLogsAppendedRef = useRef<boolean>(false);
  const logBoxRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (clockTimerRef.current !== null) {
      window.clearInterval(clockTimerRef.current);
      clockTimerRef.current = null;
    }
  };

  const pushLiveLog = (line: string) => {
    const sec = startedAtRef.current
      ? Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
      : 0;
    const stamp = `[${formatElapsed(sec)}]`;
    setLiveLogs((prev) => [...prev.slice(-180), `${stamp} ${line}`]);
  };

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [liveLogs]);

  useEffect(() => {
    let active = true;
    getCloudCompileConfig()
      .then((cfg) => {
        if (active) setConfig(cfg);
      })
      .catch(() => {
        if (active) {
          setConfig({ configured: false, repo: null, workflow: 'compile-esp32.yml' });
        }
      })
      .finally(() => {
        if (active) setConfigLoading(false);
      });

    return () => {
      active = false;
      clearTimers();
    };
  }, []);

  const boardSupported = isCloudCompileBoardSupported(boardId);
  const isBusy = jobState === 'starting' || jobState === 'polling';

  const handleDownloadBin = (record: CompiledBinRecord) => {
    const url = URL.createObjectURL(record.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = record.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyLogs = async (logsToCopy: string[]) => {
    if (logsToCopy.length === 0) return;
    try {
      await navigator.clipboard.writeText(logsToCopy.join('\n'));
      setCopiedLog(true);
      window.setTimeout(() => setCopiedLog(false), 1600);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleStartCompile = async () => {
    clearTimers();
    setErrorText('');
    setRunUrl(null);
    setElapsedSec(0);
    setSteps([
      { name: 'Sketch sent to compiler queue', status: 'in_progress', conclusion: null },
      { name: 'Wait for GitHub Actions runner', status: 'queued', conclusion: null },
      { name: 'Compile C++ firmware (.merged.bin)', status: 'queued', conclusion: null },
    ]);
    seenStepStatesRef.current = new Map();
    compilerLogsAppendedRef.current = false;
    startedAtRef.current = Date.now();

    if (!boardSupported) {
      setErrorText('Free cloud compile currently supports ESP32, ESP32-S3, and ESP32-C3 boards.');
      setJobState('failed');
      return;
    }
    if (!sketchCode.trim()) {
      setErrorText('Write or select an .ino sketch first.');
      setJobState('failed');
      return;
    }

    const fqbnLabel = BOARD_FQBN_LABELS[boardId];
    const boardLabel = BOARD_LABELS[boardId];

    setJobState('starting');
    setStatusText(`Sending ${sketchName} to GitHub Online Compiler (${fqbnLabel})...`);
    setLiveLogs([
      `[00:00] Starting real Arduino compile for "${sketchName}"`,
      `[00:00] Target board: ${boardLabel} (${fqbnLabel})`,
      `[00:00] Sending sketch (${new Blob([sketchCode]).size} bytes) to GitHub Actions...`,
    ]);

    clockTimerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);

    try {
      const started = await startCloudCompile({
        sketchCode,
        boardId,
        sketchName,
      });

      setJobState('polling');
      setStatusText('Queued on free GitHub Actions runner — compiling real ESP32 C++...');
      pushLiveLog(`Build queued (job ${started.jobId.slice(0, 8)}). Waiting for runner...`);

      let currentRunUrl: string | null = null;

      const pollOnce = async (attempt: number) => {
        try {
          const st = await pollCloudCompileStatus(started.jobId);
          if (st.htmlUrl) {
            currentRunUrl = st.htmlUrl;
            setRunUrl(st.htmlUrl);
          }
          setStatusText(st.message);

          if (Array.isArray(st.steps) && st.steps.length > 0) {
            setSteps(st.steps);
            for (const step of st.steps) {
              const stateKey = `${step.status}:${step.conclusion || ''}`;
              if (seenStepStatesRef.current.get(step.name) !== stateKey) {
                seenStepStatesRef.current.set(step.name, stateKey);
                if (step.status === 'in_progress') {
                  pushLiveLog(`▸ ${step.name}...`);
                } else if (step.status === 'completed') {
                  const icon = step.conclusion === 'success' ? '✓' : step.conclusion === 'skipped' ? '–' : '✕';
                  pushLiveLog(`${icon} ${step.name} (${step.conclusion || 'done'})`);
                }
              }
            }
          }

          if (
            st.status === 'completed' &&
            !compilerLogsAppendedRef.current &&
            Array.isArray(st.compilerLogs) &&
            st.compilerLogs.length > 0
          ) {
            compilerLogsAppendedRef.current = true;
            setLiveLogs((prev) => [
              ...prev.slice(-100),
              '--- arduino-cli compiler output ---',
              ...st.compilerLogs!.slice(-90),
              '-----------------------------------',
            ]);
          }

          if (st.status === 'completed') {
            if (st.conclusion === 'success' && st.artifactReady) {
              setStatusText('Compile succeeded! Downloading verified .bin firmware...');
              pushLiveLog('Downloading compiled .bin artifact from GitHub Actions...');
              const downloaded = await downloadCloudCompileBinary(started.jobId);
              clearTimers();

              const record: CompiledBinRecord = {
                id: `${started.jobId}-${Date.now()}`,
                file: downloaded.file,
                flashOffset: downloaded.flashOffset,
                boardLabel,
                compiledAt: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }),
                runUrl: currentRunUrl,
                signature: `${boardId}::${sketchCode}`,
              };

              setCompiledBins((prev) => [record, ...prev.slice(0, 7)]);
              onBinRecordReady?.(record);
              setJobState('ready');
              const kb = Math.max(1, Math.round(downloaded.file.size / 1024));
              setStatusText(
                `Done compiling! "${downloaded.file.name}" (${kb} KB) verified and ready at offset ${downloaded.flashOffset}.`
              );
              pushLiveLog(
                `✓ Done compiling! Saved ${downloaded.file.name} (${kb} KB, 0xE9 verified, offset ${downloaded.flashOffset}).`
              );
              onCompiledBinReady(downloaded.file, downloaded.flashOffset, false);
              return;
            }
            if (st.conclusion === 'success' && !st.artifactReady && attempt < 150) {
              // Artifact finalizing; poll again shortly
              pollTimerRef.current = window.setTimeout(() => {
                void pollOnce(attempt + 1);
              }, 2000);
              return;
            }
            clearTimers();
            setJobState('failed');
            const errMsg =
              st.message ||
              'GitHub Actions compile failed. Check the live compilation output above for the exact C++ error.';
            setErrorText(errMsg);
            pushLiveLog(`✕ Compile failed: ${errMsg}`);
            return;
          }

          if (attempt >= 150) {
            clearTimers();
            setJobState('failed');
            setErrorText('Timed out waiting for the build runner after 6 minutes.');
            pushLiveLog('✕ Timed out waiting for GitHub Actions runner.');
            return;
          }

          pollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 2000);
        } catch (err) {
          if (attempt >= 150) {
            clearTimers();
            setJobState('failed');
            const msg = err instanceof Error ? err.message : 'Lost connection while polling build.';
            setErrorText(msg);
            pushLiveLog(`✕ ${msg}`);
            return;
          }
          pollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 3000);
        }
      };

      pollTimerRef.current = window.setTimeout(() => {
        void pollOnce(1);
      }, 2000);
    } catch (err) {
      clearTimers();
      setJobState('failed');
      const msg = err instanceof Error ? err.message : 'Could not start free cloud compile.';
      setErrorText(msg);
      pushLiveLog(`✕ ${msg}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Cloud Compiler & ArduinoDroid-style Live Compilation Output */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 text-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <h4 className="text-sm font-bold text-[#1F2328]">
                Free Real .ino → .bin Compiler (GitHub Actions)
              </h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Compiles native Arduino C++ into a real ESP32 <code className="rounded bg-white px-1 border border-slate-200">.bin</code> — zero MicroPython needed, 100% free (usually takes 1–3 min).
            </p>
          </div>

          <span className="inline-flex items-center rounded-md bg-white border border-slate-200 px-2 py-1 text-[11px] font-mono font-semibold text-slate-700 whitespace-nowrap">
            {boardSupported ? BOARD_LABELS[boardId] : 'Switch board to ESP32'}
          </span>
        </div>

        {configLoading ? (
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#075985]" aria-hidden="true" />
            <span>Checking cloud compiler...</span>
          </div>
        ) : !config?.configured ? (
          <div className="rounded-lg bg-white border border-emerald-200 p-3 space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <p className="font-semibold text-[#1F2328]">
              Online compiling is temporarily paused while the site owner finishes a one-time free setup.
            </p>
            <p className="text-slate-600">
              Regular users will never need a GitHub account or token—once enabled, you just tap{' '}
              <strong>Compile</strong> and then <strong>Flash via USB OTG</strong>. In the meantime, you can tap{' '}
              <strong>Save .ino</strong> and upload with ArduinoDroid or Arduino IDE.
            </p>
            <details className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
              <summary className="cursor-pointer font-semibold text-[#075985] select-none">
                Site owner only: enable free compiling (1-time setup)
              </summary>
              <ol className="list-decimal pl-4 mt-2 space-y-1 text-slate-700">
                <li>
                  Push this project to your free GitHub repository (it already includes{' '}
                  <code className="rounded bg-white px-1 border border-slate-200">.github/workflows/compile-esp32.yml</code>).
                </li>
                <li>
                  Create one free GitHub token with <strong>Actions: Read &amp; Write</strong> and{' '}
                  <strong>Contents: Read</strong> on that repo.
                </li>
                <li>
                  Add <code className="rounded bg-white px-1 border border-slate-200">GITHUB_COMPILE_REPO</code>{' '}
                  (e.g. <code className="rounded bg-white px-1 border border-slate-200">you/your-repo</code>) and{' '}
                  <code className="rounded bg-white px-1 border border-slate-200">GITHUB_COMPILE_TOKEN</code>{' '}
                  in <strong>Render → Environment</strong> (or Settings → Secrets). After that, every visitor gets 1-click compiling automatically.
                </li>
              </ol>
            </details>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              No account or setup needed—tap <strong>Compile</strong> to watch live compilation below, then tap{' '}
              <strong>Flash via USB OTG</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isBusy || !boardSupported}
                onClick={() => void handleStartCompile()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white transition-colors"
              >
                {isBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {isBusy
                    ? `Compiling... (${formatElapsed(elapsedSec)})`
                    : `Compile "${sketchName}" → .bin`}
                </span>
              </button>

              {runUrl && (
                <a
                  href={runUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075985] hover:underline"
                >
                  <span>Open full GitHub build</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>

            {statusText && jobState !== 'failed' && (
              <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-700 flex items-start gap-2">
                {jobState === 'ready' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Loader2 className="w-3.5 h-3.5 text-[#075985] animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{statusText}</span>
              </div>
            )}

            {errorText && jobState === 'failed' && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-mono text-[11px] break-words">{errorText}</p>
                  {runUrl && (
                    <a
                      href={runUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#075985] hover:underline"
                    >
                      <span>Open full compiler log on GitHub</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* ArduinoDroid-style Live Compilation Output Console (light daylight theme) */}
            {(() => {
              const mirrorExternal = jobState === 'idle' && externalLiveCompile && externalLiveCompile.state !== 'idle';
              const shownState = mirrorExternal ? externalLiveCompile.state : jobState;
              const shownElapsed = mirrorExternal ? externalLiveCompile.elapsedSec : elapsedSec;
              const shownSteps = mirrorExternal ? externalLiveCompile.steps : steps;
              const shownLogs = mirrorExternal ? externalLiveCompile.logs : liveLogs;
              const shownBusy = shownState === 'starting' || shownState === 'polling';
              if (!shownBusy && shownLogs.length === 0 && shownSteps.length === 0) return null;

              return (
              <div className="rounded-xl border border-slate-300 bg-white overflow-hidden">
                <div className="bg-[#F1F5F9] border-b border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Terminal className="w-3.5 h-3.5 text-[#075985] shrink-0" aria-hidden="true" />
                    <span className="text-xs font-bold text-[#1F2328]">
                      Live Compilation Output
                    </span>
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        shownState === 'ready'
                          ? 'text-emerald-700'
                          : shownState === 'failed'
                            ? 'text-rose-700'
                            : 'text-[#075985]'
                      }`}
                    >
                      {shownState === 'ready'
                        ? `Done (${formatElapsed(shownElapsed)})`
                        : shownState === 'failed'
                          ? `Error (${formatElapsed(shownElapsed)})`
                          : `Compiling ${formatElapsed(shownElapsed)}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyLogs(shownLogs)}
                    className="inline-flex items-center gap-1 rounded-md bg-white hover:bg-slate-50 border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>{copiedLog ? 'Copied' : 'Copy Log'}</span>
                  </button>
                </div>

                {/* Live GitHub Actions step progress checklist */}
                {shownSteps.length > 0 && (
                  <div className="bg-[#F8FAFC] border-b border-slate-200 px-3 py-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {shownSteps.map((step, sIdx) => {
                      const doneOk = step.status === 'completed' && step.conclusion === 'success';
                      const doneSkip = step.status === 'completed' && step.conclusion === 'skipped';
                      const doneErr = step.status === 'completed' && step.conclusion && step.conclusion !== 'success' && step.conclusion !== 'skipped';
                      const running = step.status === 'in_progress';
                      const dur = formatStepDuration(step);
                      return (
                        <div
                          key={step.name}
                          className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium ${
                            doneOk
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : doneErr
                                ? 'bg-rose-50 border-rose-200 text-rose-900'
                                : running
                                  ? 'bg-[#F0F9FF] border-sky-300 text-[#075985] font-semibold'
                                  : doneSkip
                                    ? 'bg-slate-50 border-slate-200 text-slate-400'
                                    : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {doneOk ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                            ) : doneErr ? (
                              <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" aria-hidden="true" />
                            ) : running ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[#075985]" aria-hidden="true" />
                            ) : (
                              <span className="w-3.5 h-3.5 shrink-0 text-center font-mono text-[10px] text-slate-400">
                                {sIdx + 1}
                              </span>
                            )}
                            <span className="truncate">{step.name}</span>
                          </div>
                          {dur && (
                            <span className="font-mono text-[10px] opacity-75 shrink-0">{dur}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div
                  ref={logBoxRef}
                  className="bg-white px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[#1F2328] max-h-60 overflow-y-auto space-y-0.5"
                >
                  {shownLogs.map((line, i) => {
                    const isErr = /\berror:|fatal error:|✕/i.test(line);
                    const isOk = /✓|Done compiling|Sketch uses/i.test(line);
                    const isDivider = line.startsWith('---');
                    return (
                      <div
                        key={i}
                        className={`whitespace-pre-wrap break-words ${
                          isErr
                            ? 'text-rose-700 font-semibold'
                            : isOk
                              ? 'text-emerald-700 font-semibold'
                              : isDivider
                                ? 'text-[#075985] font-semibold pt-1'
                                : 'text-slate-700'
                        }`}
                      >
                        {line}
                      </div>
                    );
                  })}
                </div>
              </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Dedicated Section: Compiled .bin from GitHub Online Compiler */}
      {(() => {
        const shownBins = externalCompiledBins ?? compiledBins;
        return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileCode2 className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
            <div>
              <h4 className="text-sm font-bold text-[#1F2328]">
                Compiled .bin from GitHub Online Compiler
              </h4>
              <p className="text-[11px] text-slate-600">
                Verified ESP32 firmware binaries built from your <code className="rounded bg-slate-100 px-1">.ino</code> sketch, ready to flash over USB OTG or download.
              </p>
            </div>
          </div>
          {shownBins.length > 0 && (
            <span className="text-[11px] font-mono font-semibold text-emerald-700">
              {shownBins.length} ready
            </span>
          )}
        </div>

        {shownBins.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-3.5 py-4 text-xs text-slate-600 text-center">
            No compiled <code className="rounded bg-white px-1 border border-slate-200">.bin</code> yet in this session. Tap{' '}
            <strong>Compile</strong> above or in the Code Editor—once done, your verified binary will appear right here.
          </div>
        ) : (
          <div className="space-y-2.5">
            {shownBins.map((rec, idx) => {
              const kb = Math.max(1, Math.round(rec.file.size / 1024));
              return (
                <div
                  key={rec.id}
                  className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    idx === 0
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200 bg-[#F8FAFC]'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1F2328] break-all">
                        {rec.file.name}
                      </span>
                      {idx === 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                          Latest
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 font-mono">
                      {rec.boardLabel} · {kb} KB · Offset {rec.flashOffset} · 0xE9 Verified · {rec.compiledAt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCompiledBinReady(rec.file, rec.flashOffset, true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                    >
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Flash USB OTG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompiledBinReady(rec.file, rec.flashOffset, false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#075985] transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Load into Flasher</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadBin(rec)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#075985] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download .bin</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
        );
      })()}
    </div>
  );
};
