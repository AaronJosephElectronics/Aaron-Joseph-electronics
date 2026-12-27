import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Flame,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { IdeBoardId } from '../utils/arduinoSketchChecker';
import {
  CloudCompileConfig,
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
  onCompiledBinReady: (file: File, flashOffset: string, autoFlash: boolean) => void;
}

const BOARD_LABELS: Record<'esp32' | 'esp32s3' | 'esp32c3', string> = {
  esp32: 'ESP32 / NodeMCU-32S',
  esp32s3: 'ESP32-S3 DevKitC',
  esp32c3: 'ESP32-C3 SuperMini / DevKit',
};

export const CloudCompilePanel: React.FC<CloudCompilePanelProps> = ({
  sketchCode,
  sketchName,
  boardId,
  onCompiledBinReady,
}) => {
  const [config, setConfig] = useState<CloudCompileConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [jobState, setJobState] = useState<'idle' | 'starting' | 'polling' | 'ready' | 'failed'>('idle');
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [runUrl, setRunUrl] = useState<string | null>(null);
  const [compiledResult, setCompiledResult] = useState<{ file: File; flashOffset: string } | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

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

  const handleDownloadReady = () => {
    if (!compiledResult) return;
    const url = URL.createObjectURL(compiledResult.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = compiledResult.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleStartCompile = async () => {
    clearTimers();
    setErrorText('');
    setCompiledResult(null);
    setRunUrl(null);
    setElapsedSec(0);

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

    setJobState('starting');
    setStatusText('Sending your .ino sketch to the free GitHub Actions compiler...');
    startedAtRef.current = Date.now();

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

      const pollOnce = async (attempt: number) => {
        try {
          const st = await pollCloudCompileStatus(started.jobId);
          if (st.htmlUrl) setRunUrl(st.htmlUrl);
          setStatusText(st.message);

          if (st.status === 'completed') {
            if (st.conclusion === 'success' && st.artifactReady) {
              setStatusText('Compile succeeded! Downloading your real .bin firmware...');
              const downloaded = await downloadCloudCompileBinary(started.jobId);
              clearTimers();
              setCompiledResult(downloaded);
              setJobState('ready');
              setStatusText(
                `Compiled ${downloaded.file.name} (${Math.max(1, Math.round(downloaded.file.size / 1024))} KB) — flash offset ${downloaded.flashOffset}.`
              );
              onCompiledBinReady(downloaded.file, downloaded.flashOffset, false);
              return;
            }
            clearTimers();
            setJobState('failed');
            setErrorText(
              st.message ||
                'GitHub Actions compile failed. Open the build log link to inspect the exact arduino-cli C++ error.'
            );
            return;
          }

          if (attempt >= 90) {
            clearTimers();
            setJobState('failed');
            setErrorText('Timed out waiting for the build runner after 7.5 minutes.');
            return;
          }

          pollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 5000);
        } catch (err) {
          if (attempt >= 90) {
            clearTimers();
            setJobState('failed');
            setErrorText(err instanceof Error ? err.message : 'Lost connection while polling build.');
            return;
          }
          pollTimerRef.current = window.setTimeout(() => {
            void pollOnce(attempt + 1);
          }, 6000);
        }
      };

      pollTimerRef.current = window.setTimeout(() => {
        void pollOnce(1);
      }, 4000);
    } catch (err) {
      clearTimers();
      setJobState('failed');
      setErrorText(err instanceof Error ? err.message : 'Could not start free cloud compile.');
    }
  };

  return (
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
                in <strong>Settings → Secrets</strong>. After that, every visitor gets 1-click compiling automatically.
              </li>
            </ol>
          </details>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            No account or setup needed—just tap <strong>Compile</strong>, wait a moment, then tap{' '}
            <strong>Flash Now via USB OTG</strong>.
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
                  ? `Compiling... (${elapsedSec}s)`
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
                <span>Build log</span>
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
                <p>{errorText}</p>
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

          {compiledResult && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onCompiledBinReady(compiledResult.file, compiledResult.flashOffset, true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white transition-colors"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Flash Now via USB OTG ({compiledResult.flashOffset})</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadReady}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-semibold text-[#075985] transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download {compiledResult.file.name}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
