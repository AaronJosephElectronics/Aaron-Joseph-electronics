import type { IdeBoardId } from './arduinoSketchChecker';

export interface CloudCompileConfig {
  configured: boolean;
  repo: string | null;
  workflow: string;
}

export interface CloudCompileStartResult {
  jobId: string;
  boardId: 'esp32' | 'esp32s3' | 'esp32c3';
  flashOffset: string;
  sketchName: string;
}

export interface CloudCompileStatusResult {
  jobId: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion: string | null;
  runId: string | null;
  htmlUrl: string | null;
  artifactReady: boolean;
  flashOffset: string;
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
