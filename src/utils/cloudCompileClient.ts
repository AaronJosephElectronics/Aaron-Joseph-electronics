import type { IdeBoardId } from './arduinoSketchChecker';

export interface CloudCompileConfig {
  configured: boolean;
  repo: string | null;
  workflow: string;
  issues?: string[];
}

export interface CloudCompileStartResult {
  jobId: string;
  boardId: 'esp32' | 'esp32s3' | 'esp32c3';
  flashOffset: string;
  sketchName: string;
}

export interface CloudCompileStep {
  name: string;
  status: string;
  conclusion: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface CompiledBinRecord {
  id: string;
  file: File;
  flashOffset: string;
  boardLabel: string;
  compiledAt: string;
  runUrl: string | null;
  signature: string;
}

export interface CloudCompileStatusResult {
  jobId: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: string | null;
  runId: string | null;
  htmlUrl: string | null;
  artifactReady: boolean;
  flashOffset: string;
  steps?: CloudCompileStep[];
  compilerLogs?: string[];
  message: string;
}

export function isCloudCompileBoardSupported(boardId: IdeBoardId): boardId is 'esp32' | 'esp32s3' | 'esp32c3' {
  return boardId === 'esp32' || boardId === 'esp32s3' || boardId === 'esp32c3';
}

export async function getCloudCompileConfig(): Promise<CloudCompileConfig> {
  const res = await fetch('/api/cloud-compile/config', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not check cloud compiler status.');
  }
  return (await res.json()) as CloudCompileConfig;
}

export async function startCloudCompile(params: {
  sketchCode: string;
  boardId: IdeBoardId;
  sketchName: string;
}): Promise<CloudCompileStartResult> {
  const res = await fetch('/api/cloud-compile/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & Partial<CloudCompileStartResult>;
  if (!res.ok || !data.jobId) {
    throw new Error(data.error || 'Could not start cloud compile.');
  }
  return data as CloudCompileStartResult;
}

export async function pollCloudCompileStatus(jobId: string): Promise<CloudCompileStatusResult> {
  const res = await fetch(`/api/cloud-compile/status/${encodeURIComponent(jobId)}`, {
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & Partial<CloudCompileStatusResult>;
  if (!res.ok || !data.status) {
    throw new Error(data.error || 'Could not check build progress.');
  }
  return data as CloudCompileStatusResult;
}

export async function downloadCloudCompileBinary(jobId: string): Promise<{
  file: File;
  flashOffset: string;
}> {
  const res = await fetch(`/api/cloud-compile/download/${encodeURIComponent(jobId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error || 'Could not download compiled .bin file.');
  }
  const flashOffset = res.headers.get('X-Flash-Offset') || '0x0';
  const rawName = res.headers.get('X-Filename') || 'esp32-firmware.bin';
  const safeName = rawName.replace(/[^A-Za-z0-9_.-]/g, '_');
  const blob = await res.blob();
  const file = new File([blob], safeName.endsWith('.bin') ? safeName : `${safeName}.bin`, {
    type: 'application/octet-stream',
  });
  return { file, flashOffset };
}

export interface ParsedCodeIssue {
  level: 'error' | 'warn';
  line: number;
  column?: number;
  message: string;
  source: 'verify' | 'compiler';
}

export function parseCompilerErrors(logs: string[]): ParsedCodeIssue[] {
  const seen = new Set<string>();
  const issues: ParsedCodeIssue[] = [];
  const linePattern = /(?:[^\s/:\\]+\.(?:ino|cpp|c|h)):(\d+):(\d+):\s*(fatal error|error|warning):\s*(.+)$/i;
  const lineOnlyPattern = /(?:[^\s/:\\]+\.(?:ino|cpp|c|h)):(\d+):\s*(fatal error|error|warning):\s*(.+)$/i;

  for (const raw of logs) {
    const lineText = raw.trim();
    const m = linePattern.exec(lineText);
    if (m) {
      const lineNum = Number.parseInt(m[1], 10);
      const colNum = Number.parseInt(m[2], 10);
      const level: 'error' | 'warn' = /warning/i.test(m[3]) ? 'warn' : 'error';
      const msg = m[4].trim();
      const key = `${level}:${lineNum}:${msg}`;
      if (!seen.has(key) && Number.isFinite(lineNum) && lineNum > 0) {
        seen.add(key);
        issues.push({ level, line: lineNum, column: colNum, message: msg, source: 'compiler' });
      }
      continue;
    }
    const m2 = lineOnlyPattern.exec(lineText);
    if (m2) {
      const lineNum = Number.parseInt(m2[1], 10);
      const level: 'error' | 'warn' = /warning/i.test(m2[2]) ? 'warn' : 'error';
      const msg = m2[3].trim();
      const key = `${level}:${lineNum}:${msg}`;
      if (!seen.has(key) && Number.isFinite(lineNum) && lineNum > 0) {
        seen.add(key);
        issues.push({ level, line: lineNum, message: msg, source: 'compiler' });
      }
    }
  }
  return issues;
}

export function buildAiErrorReport(params: {
  boardLabel: string;
  sketchName: string;
  issues: ParsedCodeIssue[];
  logs: string[];
  code: string;
}): string {
  const codeLines = params.code.split(/\r?\n/);
  const parts: string[] = [
    `I got an error in my Arduino/ESP32 sketch. Please help me fix it:`,
    `Board: ${params.boardLabel}`,
    `Sketch: ${params.sketchName}`,
    '',
  ];

  if (params.issues.length > 0) {
    parts.push('Problem lines:');
    for (const issue of params.issues) {
      const loc = issue.column ? `Line ${issue.line}, Col ${issue.column}` : `Line ${issue.line}`;
      parts.push(`- [${issue.level.toUpperCase()}] ${loc}: ${issue.message}`);
    }
    parts.push('');

    const uniqueLines = Array.from(new Set(params.issues.map((i) => i.line)))
      .filter((n) => n >= 1 && n <= codeLines.length)
      .slice(0, 6);
    if (uniqueLines.length > 0) {
      parts.push('Relevant code:');
      for (const ln of uniqueLines) {
        const from = Math.max(1, ln - 2);
        const to = Math.min(codeLines.length, ln + 2);
        for (let i = from; i <= to; i++) {
          const marker = i === ln ? '>>>' : '   ';
          parts.push(`${marker} ${i}: ${codeLines[i - 1]}`);
        }
        parts.push('');
      }
    }
  }

  if (params.logs.length > 0) {
    parts.push('Output / Compiler log:');
    parts.push(...params.logs.slice(-60));
  }

  return parts.join('\n').trim();
}

