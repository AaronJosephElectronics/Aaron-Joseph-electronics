import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Film,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AjeLogo, getAjeLogoSvgString } from './AjeLogo';

type AspectMode = 'portrait' | 'landscape';
type AdEdition = 'code' | 'suite' | 'hardware';
type AdDurationSec = 15 | 30 | 45 | 60;

interface EditionScript {
  id: AdEdition;
  label: string;
  beat1Top: string;
  beat1Accent: string;
  beat1Sub: string;
  beat2Title: string;
  codeLines: string[];
  beat3Step: string;
  beat3SerialA: string;
  beat3SerialB: string;
  beat4Headline: string;
  beat5Headline: string;
  beat5Cards: Array<{ title: string; detail: string; accent: string }>;
  beat6Headline: string;
  beat6Bullets: string[];
  endBrand: string;
  endUrl: string;
  endCta: string;
}

const EDITIONS: Record<AdEdition, EditionScript> = {
  code: {
    id: 'code',
    label: 'St. Joseph Code (OTG Compiler)',
    beat1Top: 'Code ESP32.',
    beat1Accent: 'No laptop needed.',
    beat1Sub: 'Write sketches, compile & upload straight from your phone.',
    beat2Title: 'St. Joseph Code',
    codeLines: [
      'const int LED = 2;',
      'void setup() {',
      '  Serial.begin(115200);',
      '  pinMode(LED, OUTPUT);',
      '}',
      'void loop() {',
      '  Serial.println("LED ON");',
      '  Serial.println("LED OFF");',
      '}',
    ],
    beat3Step: 'Compiling real C++ (.bin) · Uploading via USB OTG',
    beat3SerialA: 'ESP32 Blink Ready!',
    beat3SerialB: 'LED ON  ·  LED OFF',
    beat4Headline: 'Test TFT, Joystick & Keypad.',
    beat5Headline: 'One clean bench workspace.',
    beat5Cards: [
      { title: 'St. Joseph Code', detail: 'Real C++ .bin compiler & OTG flasher', accent: '#075985' },
      { title: 'St. Joseph ESP', detail: 'Bench supply console & ST7735 simulator', accent: '#059669' },
      { title: 'St. Joseph LED', detail: '5V LED strip safety & wireless OTA', accent: '#D97706' },
      { title: '100+ Free Tools', detail: 'Serial hubs, Ohm math & pinouts', accent: '#0284C7' },
    ],
    beat6Headline: 'Zero ads. Zero limits.',
    beat6Bullets: ['Real .bin Compiler', 'USB OTG + Wi-Fi OTA', 'Hardware Safety Shield'],
    endBrand: 'St. Joseph Code',
    endUrl: 'aaron-joseph-electronics.onrender.com/st-joseph-code',
    endCta: 'Try free in Chrome — $0 forever',
  },
  suite: {
    id: 'suite',
    label: 'Full AJE Electronics Suite',
    beat1Top: '100+ Bench Tools.',
    beat1Accent: 'One free web app.',
    beat1Sub: 'Serial hubs, calculators, pinouts & live ESP32 apps.',
    beat2Title: 'Aaron Joseph Electronics',
    codeLines: [
      'USB / BLE / Wi-Fi Hubs',
      'Ohm & Resistor Finders',
      'ESP32 Auto-Wiring Map',
      '1.8" ST7735 Simulator',
      'Live Weather Packets',
      'LED Strip OTA Studio',
      'Real C++ .bin Compiler',
    ],
    beat3Step: 'USB, BLE & Wi-Fi Serial Hubs Ready in Seconds',
    beat3SerialA: 'USB Serial: 115200 OK',
    beat3SerialB: 'BLE + Wi-Fi Connected',
    beat4Headline: 'Interactive Hardware Control.',
    beat5Headline: 'Three Standalone Apps Included.',
    beat5Cards: [
      { title: 'St. Joseph ESP', detail: 'Dual NodeMCU-32S & 22 built-in apps', accent: '#075985' },
      { title: 'St. Joseph LED', detail: 'Pattern Maker + BLE & Wi-Fi remote', accent: '#059669' },
      { title: 'St. Joseph Code', detail: 'Sketch, compile .bin & flash OTG', accent: '#D97706' },
      { title: 'Installable PWA', detail: 'Works cleanly offline on Android & PC', accent: '#0284C7' },
    ],
    beat6Headline: 'Built for everyday makers.',
    beat6Bullets: ['Works Offline (PWA)', 'WebUSB OTG Android', '100% Free Forever'],
    endBrand: 'Aaron Joseph Electronics',
    endUrl: 'aaron-joseph-electronics.onrender.com',
    endCta: 'Open all 100+ tools & 3 apps free',
  },
  hardware: {
    id: 'hardware',
    label: 'ESP32 + ST7735 TFT Kit',
    beat1Top: 'Plug. Flash. Run.',
    beat1Accent: 'Color TFT on ESP32.',
    beat1Sub: 'Ready sketches for screen, thumbstick & 4x4 keypad.',
    beat2Title: 'tft_joystick_keypad.ino',
    codeLines: [
      '#include <SPI.h>',
      '#define TFT_CS  4',
      '#define TFT_DC  16',
      '#define TFT_RST 17',
      'tftInit(); // 160x128',
      'scanKeypad();',
      'analogRead(JOY_X);',
    ],
    beat3Step: 'Zero extra libraries · Compiles in 1 click',
    beat3SerialA: 'TFT TEST READY (160x128)',
    beat3SerialB: 'KEY: A · JOY X:2048 Y:2048',
    beat4Headline: 'Screen + Stick + Keypad Live.',
    beat5Headline: 'Verified St. Joseph ESP Pins.',
    beat5Cards: [
      { title: '1.8" ST7735 TFT', detail: 'CS 4 · DC 16 · RST 17 · SCK 18 · MOSI 23', accent: '#075985' },
      { title: 'KY-023 Joystick', detail: 'VRX GPIO34 · VRY GPIO35 · SW GPIO27', accent: '#059669' },
      { title: '4x4 Keypad', detail: 'Rows 32,33,21,22 · Cols 13,14,25,26', accent: '#D97706' },
      { title: 'Safety Verified', detail: 'Blocks boot-pin & 5V hazards automatically', accent: '#0284C7' },
    ],
    beat6Headline: 'Ready out of the box.',
    beat6Bullets: ['1.8" ST7735 Color Bars', 'Live Crosshair Radar', '4x4 Matrix Highlight'],
    endBrand: 'St. Joseph ESP & Code',
    endUrl: 'aaron-joseph-electronics.onrender.com/st-joseph-code',
    endCta: 'Flash your ESP32 board over USB OTG',
  },
};

const DURATION_OPTIONS: AdDurationSec[] = [15, 30, 45, 60];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function segN(normT: number, start: number, end: number): number {
  if (end <= start) return normT >= end ? 1 : 0;
  return clamp01((normT - start) / (end - start));
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  const p = clamp01(t) - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawAjeMonogramMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  progress: number,
  color = '#075985'
) {
  // Exact geometry from AjeLogo.tsx (viewBox 184x120 centered around 92, 60)
  const p = clamp01(progress);
  if (p <= 0) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-92, -60);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stroke 1: Letter A main caret + crossbar (0.00 -> 0.45)
  const pA = clamp01(p / 0.45);
  if (pA > 0) {
    ctx.globalAlpha = easeOutCubic(pA);
    ctx.beginPath();
    ctx.moveTo(18, 92);
    ctx.lineTo(44, 22);
    ctx.lineTo(68, 82);
    ctx.moveTo(28, 67);
    ctx.lineTo(61, 67);
    ctx.stroke();
  }

  // Stroke 2: A+J curved hook + shared J/E spine (0.25 -> 0.72)
  const pJ = clamp01((p - 0.25) / 0.47);
  if (pJ > 0) {
    ctx.globalAlpha = easeOutCubic(pJ);
    ctx.beginPath();
    ctx.moveTo(68, 82);
    ctx.bezierCurveTo(72, 97, 81, 101, 90, 101);
    ctx.bezierCurveTo(100, 101, 110, 95, 110, 80);
    ctx.lineTo(110, 22);
    ctx.stroke();
  }

  // Stroke 3: E spine base & horizontal arms (0.52 -> 1.00)
  const pE = clamp01((p - 0.52) / 0.48);
  if (pE > 0) {
    ctx.globalAlpha = easeOutCubic(pE);
    ctx.beginPath();
    ctx.moveTo(110, 80);
    ctx.lineTo(110, 92);
    ctx.lineTo(158, 92);
    ctx.moveTo(110, 22);
    ctx.lineTo(158, 22);
    ctx.moveTo(110, 57);
    ctx.lineTo(148, 57);
    ctx.stroke();
  }

  ctx.restore();
}

interface CanvaLogoVariant {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  darkPreview?: boolean;
  svgFilename: string;
  pngFilename: string;
}

const CANVA_LOGO_VARIANTS: CanvaLogoVariant[] = [
  {
    id: 'cobalt',
    label: 'AJE Logo — Brand Cobalt',
    subtitle: 'Best for white or light Canva slides',
    color: '#075985',
    svgFilename: 'aje-logo-cobalt.svg',
    pngFilename: 'aje-logo-cobalt-transparent.png',
  },
  {
    id: 'ink',
    label: 'AJE Logo — Charcoal Ink',
    subtitle: 'Clean editorial black for bright backgrounds',
    color: '#1F2328',
    svgFilename: 'aje-logo-ink.svg',
    pngFilename: 'aje-logo-ink-transparent.png',
  },
  {
    id: 'white',
    label: 'AJE Logo — Pure White',
    subtitle: 'Transparent PNG for blue or dark slides',
    color: '#FFFFFF',
    darkPreview: true,
    svgFilename: 'aje-logo-white.svg',
    pngFilename: 'aje-logo-white-transparent.png',
  },
];

interface CanvaAssetItem {
  title: string;
  subtitle: string;
  path: string;
  filename: string;
}

const CANVA_APP_ASSETS: CanvaAssetItem[] = [
  {
    title: 'AJE Main Icon (512×512)',
    subtitle: 'Square PNG badge for app cards',
    path: '/pwa-512x512.png',
    filename: 'aje-icon-512x512.png',
  },
  {
    title: 'AJE Vector Badge (.svg)',
    subtitle: 'Scalable SVG icon for Canva',
    path: '/icon.svg',
    filename: 'aje-icon.svg',
  },
  {
    title: 'St. Joseph Code Icon',
    subtitle: 'Android ESP32 OTG Compiler app',
    path: '/st-joseph-code-512.png',
    filename: 'st-joseph-code-512.png',
  },
  {
    title: 'St. Joseph ESP Icon',
    subtitle: 'Hardware & Serial Monitor app',
    path: '/st-joseph-esp-512.png',
    filename: 'st-joseph-esp-512.png',
  },
  {
    title: 'St. Joseph LED Icon',
    subtitle: 'Resistor & LED Matrix calculator',
    path: '/st-joseph-led-512.png',
    filename: 'st-joseph-led-512.png',
  },
  {
    title: 'AJE Portrait / Stamp',
    subtitle: 'Creator & brand seal image',
    path: '/st-joseph-photo.png',
    filename: 'aje-brand-stamp.png',
  },
];

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadAjeLogoSvg(color: string, filename: string) {
  const svg = getAjeLogoSvgString(color);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

async function downloadAjeLogoTransparentPng(color: string, filename: string): Promise<void> {
  const width = 1104;
  const height = 720;
  const rawSvg = getAjeLogoSvgString(color).replace(
    '<svg viewBox="0 0 184 120"',
    `<svg width="${width}" height="${height}" viewBox="0 0 184 120"`
  );
  const svgBlob = new Blob([rawSvg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG logo'));
      image.src = svgUrl;
    });

    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const octx = offscreen.getContext('2d');
    if (!octx) throw new Error('2D canvas context unavailable');
    octx.clearRect(0, 0, width, height);
    octx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG conversion failed'));
      }, 'image/png');
    });

    triggerBlobDownload(pngBlob, filename);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function downloadPublicAsset(path: string, filename: string): Promise<void> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Unable to fetch ${path}`);
  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

function renderAdFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeMs: number,
  totalDurationMs: number,
  script: EditionScript,
  customUrl: string
) {
  const isPortrait = h > w;
  const S = Math.min(w, h) / 1080;
  const u = clamp01(timeMs / Math.max(1, totalDurationMs)); // normalized 0..1 story timeline

  // Crisp Google white studio background + subtle precision grid
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.035)';
  ctx.lineWidth = 1.5 * S;
  const gridStep = 72 * S;
  for (let gx = (w % gridStep) / 2; gx < w; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = (h % gridStep) / 2; gy < h; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Four ambient floating accent dots
  const dotColors = ['#075985', '#059669', '#D97706', '#0284C7'];
  const dotSpots: Array<[number, number, number]> = [
    [0.12, 0.14, 18],
    [0.88, 0.18, 14],
    [0.14, 0.85, 16],
    [0.86, 0.82, 20],
  ];
  for (let i = 0; i < dotSpots.length; i++) {
    const [rx, ry, rad] = dotSpots[i];
    const bob = Math.sin(timeMs * 0.0022 + i * 1.6) * 14 * S;
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = dotColors[i];
    ctx.beginPath();
    ctx.arc(rx * w, ry * h + bob, rad * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==================== BEAT 1: KINETIC OPENING (0.00 -> 0.16) ====================
  if (u < 0.175) {
    const fadeOut = 1 - segN(u, 0.14, 0.17);
    const p1 = easeOutBack(segN(u, 0.008, 0.045));
    const p2 = easeOutBack(segN(u, 0.045, 0.08));
    const highlightP = easeOutCubic(segN(u, 0.065, 0.105));
    const p3 = easeOutCubic(segN(u, 0.085, 0.125));

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#075985';
    ctx.font = `700 ${Math.round(30 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('AARON JOSEPH ELECTRONICS', w / 2, h * 0.31 + (1 - p1) * 28 * S);

    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round((isPortrait ? 92 : 104) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat1Top, w / 2, h * 0.43 + (1 - p1) * 44 * S);

    const accentFont = `800 ${Math.round((isPortrait ? 86 : 98) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.font = accentFont;
    const textW = ctx.measureText(script.beat1Accent).width;
    const padX = 32 * S;
    const boxH = 114 * S;
    const boxY = h * 0.545 - boxH / 2;
    drawRoundedRect(ctx, w / 2 - textW / 2 - padX, boxY, (textW + padX * 2) * highlightP, boxH, 22 * S);
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();

    ctx.fillStyle = '#075985';
    ctx.fillText(script.beat1Accent, w / 2, h * 0.545 + (1 - p2) * 38 * S);

    ctx.globalAlpha = fadeOut * p3;
    ctx.fillStyle = '#475569';
    ctx.font = `500 ${Math.round((isPortrait ? 33 : 35) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat1Sub, w / 2, h * 0.67 + (1 - p3) * 20 * S);
    ctx.restore();
  }

  // ==================== BEAT 2: APP EDITOR + LIVE TYPING + CLICK (0.14 -> 0.33) ====================
  if (u >= 0.14 && u < 0.345) {
    const enter = easeOutBack(segN(u, 0.145, 0.19));
    const exit = 1 - segN(u, 0.315, 0.342);

    const cardW = isPortrait ? 840 * S : 940 * S;
    const cardH = isPortrait ? 1060 * S : 670 * S;
    const cardX = w / 2 - cardW / 2;
    const cardY = (isPortrait ? h * 0.265 : h * 0.225) + (1 - enter) * 130 * S;

    ctx.save();
    ctx.globalAlpha = clamp01(enter) * exit;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round(52 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('Write & verify in seconds.', w / 2, cardY - 60 * S);

    ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
    ctx.shadowBlur = 48 * S;
    ctx.shadowOffsetY = 18 * S;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32 * S);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5 * S;
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();

    drawRoundedRect(ctx, cardX, cardY, cardW, 92 * S, 32 * S);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.fillRect(cardX, cardY + 56 * S, cardW, 36 * S);
    ctx.beginPath();
    ctx.moveTo(cardX, cardY + 92 * S);
    ctx.lineTo(cardX + cardW, cardY + 92 * S);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2 * S;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1F2328';
    ctx.font = `700 ${Math.round(30 * S)}px "Playfair Display", Georgia, serif`;
    ctx.fillText(script.beat2Title, cardX + 36 * S, cardY + 46 * S);

    const btnW = 246 * S;
    const btnH = 56 * S;
    const btnX = cardX + cardW - btnW - 28 * S;
    const btnY = cardY + 18 * S;
    const clickP = segN(u, 0.285, 0.302);
    const clickedScale = clickP > 0 && clickP < 1 ? 0.94 : 1;

    ctx.save();
    ctx.translate(btnX + btnW / 2, btnY + btnH / 2);
    ctx.scale(clickedScale, clickedScale);
    drawRoundedRect(ctx, -btnW / 2, -btnH / 2, btnW, btnH, 14 * S);
    ctx.fillStyle = clickP >= 0.8 ? '#047857' : '#075985';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(24 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(clickP >= 0.8 ? 'Compiling...' : 'Compile & Upload', 0, 1 * S);
    ctx.restore();

    if (u >= 0.288 && u < 0.335) {
      const rp = segN(u, 0.288, 0.332);
      ctx.save();
      ctx.globalAlpha = (1 - rp) * 0.45 * exit;
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 4 * S;
      ctx.beginPath();
      ctx.arc(btnX + btnW / 2, btnY + btnH / 2, (28 + rp * 86) * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const codeBoxX = cardX + 28 * S;
    const codeBoxY = cardY + 116 * S;
    const codeBoxW = cardW - 56 * S;
    const codeBoxH = cardH - 148 * S;
    drawRoundedRect(ctx, codeBoxX, codeBoxY, codeBoxW, codeBoxH, 20 * S);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    const typingP = segN(u, 0.17, 0.275);
    const totalChars = script.codeLines.join('\n').length;
    let remainingChars = Math.floor(typingP * totalChars);

    const lineStep = (isPortrait ? 78 : 58) * S;
    ctx.font = `500 ${Math.round((isPortrait ? 30 : 26) * S)}px "JetBrains Mono", monospace`;
    for (let i = 0; i < script.codeLines.length; i++) {
      const fullLine = script.codeLines[i];
      const shown = remainingChars > 0 ? fullLine.slice(0, remainingChars) : '';
      remainingChars -= fullLine.length + 1;

      const ly = codeBoxY + 54 * S + i * lineStep;
      if (ly > codeBoxY + codeBoxH - 22 * S) break;

      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText(String(i + 1), codeBoxX + 46 * S, ly);

      ctx.textAlign = 'left';
      ctx.fillStyle = fullLine.startsWith('#') || fullLine.includes('Serial') ? '#075985' : '#0F172A';
      ctx.fillText(shown, codeBoxX + 74 * S, ly);
    }

    if (u >= 0.24) {
      const curMove = easeOutCubic(segN(u, 0.245, 0.285));
      const startCx = cardX + cardW * 0.35;
      const startCy = cardY + cardH * 0.72;
      const targetCx = btnX + btnW * 0.62;
      const targetCy = btnY + btnH * 0.65;
      const cx = startCx + (targetCx - startCx) * curMove;
      const cy = startCy + (targetCy - startCy) * curMove;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3 * S;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 38 * S);
      ctx.lineTo(10 * S, 29 * S);
      ctx.lineTo(22 * S, 42 * S);
      ctx.lineTo(28 * S, 36 * S);
      ctx.lineTo(16 * S, 23 * S);
      ctx.lineTo(29 * S, 20 * S);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== BEAT 3: LIVE COMPILE & USB FLASH + BLINKING LED (0.32 -> 0.50) ====================
  if (u >= 0.32 && u < 0.51) {
    const enter = easeOutBack(segN(u, 0.325, 0.365));
    const exit = 1 - segN(u, 0.48, 0.508);
    const barP = easeOutCubic(segN(u, 0.35, 0.425));
    const flashDone = u >= 0.425;
    const ledOn = flashDone && Math.floor(timeMs / 380) % 2 === 0;

    ctx.save();
    ctx.globalAlpha = clamp01(enter) * exit;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round((isPortrait ? 58 : 62) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(flashDone ? 'Flashed straight via USB.' : 'Building real .bin firmware.', w / 2, h * 0.21 + (1 - enter) * 26 * S);

    ctx.fillStyle = '#075985';
    ctx.font = `600 ${Math.round(30 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat3Step, w / 2, h * 0.275);

    const pBarW = isPortrait ? 820 * S : 900 * S;
    const pBarH = 32 * S;
    const pBarX = w / 2 - pBarW / 2;
    const pBarY = h * 0.34;
    drawRoundedRect(ctx, pBarX, pBarY, pBarW, pBarH, 16 * S);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();

    drawRoundedRect(ctx, pBarX, pBarY, Math.max(32 * S, pBarW * barP), pBarH, 16 * S);
    ctx.fillStyle = flashDone ? '#059669' : '#075985';
    ctx.fill();

    const boardY = h * 0.43;
    const boardW = isPortrait ? 780 * S : 880 * S;
    const boardH = isPortrait ? 680 * S : 420 * S;
    const boardX = w / 2 - boardW / 2;

    drawRoundedRect(ctx, boardX, boardY, boardW, boardH, 30 * S);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();

    const pcbW = 240 * S;
    const pcbH = 150 * S;
    const pcbX = isPortrait ? w / 2 - pcbW / 2 : boardX + 60 * S;
    const pcbY = isPortrait ? boardY + 60 * S : boardY + boardH / 2 - pcbH / 2;

    drawRoundedRect(ctx, pcbX, pcbY, pcbW, pcbH, 18 * S);
    ctx.fillStyle = '#1E293B';
    ctx.fill();

    drawRoundedRect(ctx, pcbX + 46 * S, pcbY + 26 * S, 100 * S, 96 * S, 10 * S);
    ctx.fillStyle = '#94A3B8';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pcbX + pcbW - 36 * S, pcbY + pcbH / 2, 16 * S, 0, Math.PI * 2);
    ctx.fillStyle = ledOn ? '#38BDF8' : '#334155';
    ctx.fill();
    if (ledOn) {
      ctx.save();
      ctx.globalAlpha = 0.35 * exit;
      ctx.beginPath();
      ctx.arc(pcbX + pcbW - 36 * S, pcbY + pcbH / 2, 34 * S, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.restore();
    }

    const serX = isPortrait ? boardX + 44 * S : pcbX + pcbW + 44 * S;
    const serY = isPortrait ? pcbY + pcbH + 44 * S : boardY + 46 * S;
    const serW = isPortrait ? boardW - 88 * S : boardX + boardW - serX - 44 * S;
    const serH = isPortrait ? boardH - (serY - boardY) - 44 * S : boardH - 92 * S;

    drawRoundedRect(ctx, serX, serY, serW, serH, 20 * S);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = `700 ${Math.round(22 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('LIVE SERIAL MONITOR · 115200 BAUD', serX + 28 * S, serY + 40 * S);

    ctx.font = `600 ${Math.round(28 * S)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#059669';
    ctx.fillText(`> ${script.beat3SerialA}`, serX + 28 * S, serY + 106 * S);

    if (flashDone) {
      ctx.fillStyle = ledOn ? '#075985' : '#475569';
      ctx.fillText(`> ${script.beat3SerialB}`, serX + 28 * S, serY + 162 * S);
      ctx.fillStyle = '#059669';
      ctx.fillText(`> Upload 100% Complete`, serX + 28 * S, serY + 218 * S);
    }

    ctx.restore();
  }

  // ==================== BEAT 4: ST7735 TFT + JOYSTICK + 4x4 KEYPAD TEST (0.49 -> 0.67) ====================
  if (u >= 0.49 && u < 0.68) {
    const enter = easeOutBack(segN(u, 0.495, 0.535));
    const exit = 1 - segN(u, 0.648, 0.678);

    ctx.save();
    ctx.globalAlpha = clamp01(enter) * exit;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round((isPortrait ? 58 : 64) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat4Headline, w / 2, h * 0.21 + (1 - enter) * 28 * S);

    const tftW = isPortrait ? 720 * S : 760 * S;
    const tftH = isPortrait ? 576 * S : 540 * S;
    const tftX = w / 2 - tftW / 2;
    const tftY = h * 0.29;

    // Monitor Bezel
    drawRoundedRect(ctx, tftX - 24 * S, tftY - 24 * S, tftW + 48 * S, tftH + 48 * S, 28 * S);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    // ST7735 Active Screen
    ctx.fillStyle = '#000000';
    ctx.fillRect(tftX, tftY, tftW, tftH);
    ctx.fillStyle = '#000F5F';
    ctx.fillRect(tftX, tftY, tftW, tftH * 0.14);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(28 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText('JOYSTICK + KEYPAD TFT TEST', tftX + 24 * S, tftY + tftH * 0.07);

    // Left Half: Live Joystick Radar
    const joyBoxX = tftX + 26 * S;
    const joyBoxY = tftY + tftH * 0.21;
    const joyBoxW = tftW * 0.44;
    const joyBoxH = tftH * 0.62;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(joyBoxX, joyBoxY, joyBoxW, joyBoxH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2 * S;
    ctx.beginPath();
    ctx.moveTo(joyBoxX + joyBoxW / 2, joyBoxY);
    ctx.lineTo(joyBoxX + joyBoxW / 2, joyBoxY + joyBoxH);
    ctx.moveTo(joyBoxX, joyBoxY + joyBoxH / 2);
    ctx.lineTo(joyBoxX + joyBoxW, joyBoxY + joyBoxH / 2);
    ctx.stroke();

    const jx = joyBoxX + joyBoxW / 2 + Math.cos(timeMs * 0.0035) * joyBoxW * 0.32;
    const jy = joyBoxY + joyBoxH / 2 + Math.sin(timeMs * 0.0048) * joyBoxH * 0.28;
    const swPressed = Math.floor(timeMs / 900) % 3 === 0;
    ctx.fillStyle = swPressed ? '#EF4444' : '#22D3EE';
    ctx.beginPath();
    ctx.arc(jx, jy, 16 * S, 0, Math.PI * 2);
    ctx.fill();

    // Right Half: Animated 4x4 Keypad Matrix
    const keyRows = [
      ['1', '2', '3', 'A'],
      ['4', '5', '6', 'B'],
      ['7', '8', '9', 'C'],
      ['*', '0', '#', 'D'],
    ];
    const activeIdx = Math.floor(timeMs / 450) % 16;
    const kpX = tftX + tftW * 0.52;
    const kpY = joyBoxY;
    const cellW = (tftW * 0.44 - 24 * S) / 4;
    const cellH = (joyBoxH - 24 * S) / 4;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const hit = idx === activeIdx;
        const cx = kpX + c * (cellW + 6 * S);
        const cy = kpY + r * (cellH + 6 * S);
        ctx.fillStyle = hit ? '#FACC15' : '#1E293B';
        ctx.fillRect(cx, cy, cellW - 2 * S, cellH - 2 * S);
        ctx.fillStyle = hit ? '#0F172A' : '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = `700 ${Math.round(24 * S)}px "JetBrains Mono", monospace`;
        ctx.fillText(keyRows[r][c], cx + cellW / 2 - 1 * S, cy + cellH / 2);
      }
    }

    // Bottom pin summary
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.round(26 * S)}px "JetBrains Mono", monospace`;
    ctx.fillText('CS:4  DC:16  RST:17  SCK:18  MOSI:23', w / 2, tftY + tftH + 74 * S);

    ctx.restore();
  }

  // ==================== BEAT 5: APPS & TOOLS BENTO SWEEP (0.66 -> 0.81) ====================
  if (u >= 0.66 && u < 0.82) {
    const enter = easeOutBack(segN(u, 0.665, 0.705));
    const exit = 1 - segN(u, 0.788, 0.818);

    ctx.save();
    ctx.globalAlpha = clamp01(enter) * exit;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round((isPortrait ? 60 : 66) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat5Headline, w / 2, h * 0.21 + (1 - enter) * 26 * S);

    const cols = isPortrait ? 1 : 2;
    const cards = script.beat5Cards;
    const gridW = isPortrait ? w * 0.82 : w * 0.78;
    const gap = 26 * S;
    const cardW = cols === 1 ? gridW : (gridW - gap) / 2;
    const cardH = isPortrait ? 175 * S : 200 * S;
    const startX = w / 2 - gridW / 2;
    const startY = isPortrait ? h * 0.30 : h * 0.32;

    for (let i = 0; i < cards.length; i++) {
      const cp = easeOutBack(segN(u, 0.675 + i * 0.015, 0.72 + i * 0.015));
      const row = cols === 1 ? i : Math.floor(i / 2);
      const col = cols === 1 ? 0 : i % 2;
      const cx = startX + col * (cardW + gap);
      const cy = startY + row * (cardH + gap) + (1 - cp) * 32 * S;

      ctx.save();
      ctx.globalAlpha = clamp01(cp) * exit;
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 24 * S);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2 * S;
      ctx.stroke();

      ctx.fillStyle = cards[i].accent;
      ctx.beginPath();
      ctx.arc(cx + 46 * S, cy + 56 * S, 14 * S, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1F2328';
      ctx.font = `700 ${Math.round(34 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(cards[i].title, cx + 80 * S, cy + 57 * S);

      ctx.fillStyle = '#475569';
      ctx.font = `500 ${Math.round(27 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(cards[i].detail, cx + 46 * S, cy + 124 * S);
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== BEAT 6: ZERO ADS · ZERO LIMITS PROMISE (0.80 -> 0.905) ====================
  if (u >= 0.80 && u < 0.915) {
    const enter = easeOutBack(segN(u, 0.805, 0.84));
    const exit = 1 - segN(u, 0.885, 0.912);

    ctx.save();
    ctx.globalAlpha = clamp01(enter) * exit;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1F2328';
    ctx.font = `800 ${Math.round((isPortrait ? 76 : 84) * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.beat6Headline, w / 2, h * 0.28 + (1 - enter) * 28 * S);

    const listW = isPortrait ? w * 0.78 : w * 0.56;
    const listX = w / 2 - listW / 2;
    const startY = h * 0.41;

    for (let i = 0; i < script.beat6Bullets.length; i++) {
      const bp = easeOutBack(segN(u, 0.815 + i * 0.015, 0.855 + i * 0.015));
      const by = startY + i * 124 * S + (1 - bp) * 24 * S;

      ctx.save();
      ctx.globalAlpha = clamp01(bp) * exit;
      drawRoundedRect(ctx, listX, by, listW, 96 * S, 22 * S);
      ctx.fillStyle = '#F0F9FF';
      ctx.fill();
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 2.5 * S;
      ctx.stroke();

      ctx.fillStyle = dotColors[i % dotColors.length];
      ctx.beginPath();
      ctx.arc(listX + 46 * S, by + 48 * S, 13 * S, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1F2328';
      ctx.font = `700 ${Math.round(34 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(script.beat6Bullets[i], listX + 80 * S, by + 49 * S);
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== BEAT 7: GOOGLE-STYLE CLEAN BRAND ENDCARD (0.895 -> 1.00) ====================
  if (u >= 0.895) {
    const logoDraw = segN(u, 0.90, 0.945);
    const brandPop = easeOutBack(segN(u, 0.92, 0.955));
    const urlFade = easeOutCubic(segN(u, 0.945, 0.975));

    ctx.save();
    drawAjeMonogramMark(ctx, w / 2, h * 0.35, 1.45 * S, logoDraw, '#075985');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = clamp01(brandPop);
    ctx.fillStyle = '#1F2328';
    ctx.font = `700 ${Math.round((isPortrait ? 78 : 88) * S)}px "Playfair Display", Georgia, serif`;
    ctx.fillText(script.endBrand, w / 2, h * 0.50 + (1 - brandPop) * 30 * S);

    ctx.globalAlpha = clamp01(urlFade);
    const displayUrl = customUrl.trim() || script.endUrl;
    ctx.font = `600 ${Math.round((isPortrait ? 25 : 28) * S)}px "JetBrains Mono", monospace`;
    const pillW = Math.min(w * 0.92, Math.max(520 * S, ctx.measureText(displayUrl).width + 96 * S));
    drawRoundedRect(ctx, w / 2 - pillW / 2, h * 0.60 - 40 * S, pillW, 80 * S, 18 * S);
    ctx.fillStyle = '#075985';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(displayUrl, w / 2, h * 0.60 + 1 * S);

    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(30 * S)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(script.endCta, w / 2, h * 0.71);
    ctx.restore();
  }
}

export const PromoStudioPage: React.FC = () => {
  const [aspect, setAspect] = useState<AspectMode>('portrait');
  const [durationSec, setDurationSec] = useState<AdDurationSec>(30);
  const [editionId, setEditionId] = useState<AdEdition>('code');
  const [customUrl, setCustomUrl] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [currentMs, setCurrentMs] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState('');
  const [cleanRecordMode, setCleanRecordMode] = useState(false);

  const totalDurationMs = durationSec * 1000;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);
  const lastBeatTriggerRef = useRef<number>(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const script = EDITIONS[editionId];

  const ensureAudio = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
      audioDestRef.current = audioCtxRef.current.createMediaStreamDestination();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playNote = useCallback(
    (freq: number, duration = 0.22, gainPeak = 0.08, type: OscillatorType = 'sine') => {
      if (!soundEnabled) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (audioDestRef.current) {
        gain.connect(audioDestRef.current);
      }
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [ensureAudio, soundEnabled]
  );

  const triggerMusicalCue = useCallback(
    (ms: number) => {
      const cueIndex = Math.floor(ms / 650);
      if (cueIndex === lastBeatTriggerRef.current) return;
      lastBeatTriggerRef.current = cueIndex;
      const scale = [523.25, 659.25, 783.99, 1046.5, 659.25, 783.99, 880, 1046.5];
      const freq = scale[cueIndex % scale.length];
      playNote(freq, 0.24, 0.055, 'triangle');
    },
    [playNote]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = aspect === 'portrait' ? 1080 : 1920;
    const height = aspect === 'portrait' ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      renderAdFrame(ctx, width, height, Math.min(timeRef.current, totalDurationMs), totalDurationMs, script, customUrl);
    }
  }, [aspect, script, customUrl, totalDurationMs]);

  useEffect(() => {
    if (!playing || exporting) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTsRef.current = null;
      return;
    }

    const tick = (now: number) => {
      const prev = lastFrameTsRef.current ?? now;
      const dt = Math.min(60, now - prev);
      lastFrameTsRef.current = now;

      let next = timeRef.current + dt;
      if (next >= totalDurationMs) {
        next = 0;
        lastBeatTriggerRef.current = -1;
      }
      timeRef.current = next;
      setCurrentMs(next);
      triggerMusicalCue(next);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderAdFrame(ctx, canvas.width, canvas.height, next, totalDurationMs, script, customUrl);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, exporting, script, customUrl, totalDurationMs, triggerMusicalCue]);

  useEffect(() => {
    if (!cleanRecordMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCleanRecordMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cleanRecordMode]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleRestart = () => {
    timeRef.current = 0;
    lastBeatTriggerRef.current = -1;
    setCurrentMs(0);
    setPlaying(true);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      renderAdFrame(ctx, canvas.width, canvas.height, 0, totalDurationMs, script, customUrl);
    }
  };

  const handleScrub = (ms: number) => {
    timeRef.current = ms;
    lastBeatTriggerRef.current = Math.floor(ms / 650);
    setCurrentMs(ms);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      renderAdFrame(ctx, canvas.width, canvas.height, ms, totalDurationMs, script, customUrl);
    }
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExportError('');

    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setExportError(
        'Direct video export is not available in this browser — use "Clean Screen-Record" with your phone recorder instead.'
      );
      return;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    setPlaying(false);
    setExporting(true);
    setExportProgress(0);
    timeRef.current = 0;
    lastBeatTriggerRef.current = -1;

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');

      const videoStream = canvas.captureStream(60);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      if (soundEnabled) {
        ensureAudio();
        if (audioDestRef.current) {
          tracks.push(...audioDestRef.current.stream.getAudioTracks());
        }
      }
      const combined = new MediaStream(tracks);
      const recorder = mimeType
        ? new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 6000000 })
        : new MediaRecorder(combined);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
        };
      });

      recorder.start(250);
      const startPerf = performance.now();

      await new Promise<void>((resolve) => {
        const step = () => {
          const elapsed = performance.now() - startPerf;
          const clamped = Math.min(totalDurationMs, elapsed);
          timeRef.current = clamped;
          setCurrentMs(clamped);
          setExportProgress(Math.round((clamped / totalDurationMs) * 100));
          triggerMusicalCue(clamped);
          renderAdFrame(ctx, canvas.width, canvas.height, clamped, totalDurationMs, script, customUrl);

          if (elapsed < totalDurationMs) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aje-promo-${editionId}-${durationSec}s-${aspect === 'portrait' ? '9x16' : '16x9'}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Could not export video. Use Clean Screen-Record to capture in HD.'
      );
    } finally {
      setExporting(false);
      setExportProgress(0);
      setPlaying(true);
    }
  };

  if (cleanRecordMode) {
    return (
      <div
        onClick={() => setCleanRecordMode(false)}
        className="fixed inset-0 z-50 bg-white flex items-center justify-center p-2 cursor-pointer"
        title="Tap anywhere or press Escape to exit clean recording view"
      >
        <canvas
          ref={canvasRef}
          className={
            aspect === 'portrait'
              ? 'h-full max-h-screen w-auto max-w-full object-contain'
              : 'w-full max-w-screen h-auto max-h-full object-contain'
          }
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCleanRecordMode(false);
          }}
          className="fixed bottom-4 right-4 opacity-25 hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg transition-opacity"
        >
          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Exit (Esc)</span>
        </button>
      </div>
    );
  }

  return (
    <section className="py-10 px-4 sm:px-6 bg-[#F8FAFC] min-h-[calc(100vh-140px)]">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#075985]">
              Zero-Cost Promo Ad Studio · Watermark-Free 60fps
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight mt-1">
              Google-Style Animated Ad Generator
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Preview 15s, 30s, 45s, or 1-minute kinetic animations live across all 7 story scenes and export a watermark-free video for YouTube Shorts, Reels, or TikTok.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportVideo()}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{exporting ? `Rendering ${exportProgress}%` : `Download ${durationSec}s Video (.webm)`}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleRestart();
                setCleanRecordMode(true);
              }}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#1F2328] bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-4 h-4 text-[#075985]" aria-hidden="true" />
              <span>Clean Screen-Record</span>
            </button>
          </div>
        </div>

        {exportError && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-sm">
            {exportError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Stage: Live 60fps Canvas Preview */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-center bg-slate-100 border border-slate-200 rounded-xl p-4 min-h-[420px] sm:min-h-[520px]">
              <canvas
                ref={canvasRef}
                className={
                  aspect === 'portrait'
                    ? 'h-[460px] sm:h-[540px] w-auto max-w-full rounded-xl shadow-md border border-slate-200 bg-white'
                    : 'w-full max-w-full aspect-video rounded-xl shadow-md border border-slate-200 bg-white'
                }
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) ensureAudio();
                  setPlaying((p) => !p);
                }}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-slate-800 rounded-lg shrink-0"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>

              <input
                type="range"
                aria-label="Timeline scrubber"
                min={0}
                max={totalDurationMs}
                step={50}
                value={Math.min(Math.round(currentMs), totalDurationMs)}
                disabled={exporting}
                onChange={(e) => {
                  setPlaying(false);
                  handleScrub(Number(e.target.value));
                }}
                className="flex-1 min-w-0 accent-[#075985]"
              />

              <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                {(currentMs / 1000).toFixed(1)}s / {durationSec}.0s
              </span>
            </div>
          </div>

          {/* Right Controls: Duration, Format, Story Script, Audio */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
              <div>
                <h2 className="text-sm font-bold text-[#1F2328] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                  <span>1. Ad Length</span>
                </h2>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {DURATION_OPTIONS.map((sec) => {
                    const active = durationSec === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setDurationSec(sec);
                          timeRef.current = 0;
                          lastBeatTriggerRef.current = -1;
                          setCurrentMs(0);
                          setPlaying(true);
                        }}
                        disabled={exporting}
                        className={`px-2.5 py-2.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {sec === 60 ? '60s (1m)' : `${sec}s`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#1F2328]">2. Video Format</h2>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setAspect('portrait')}
                    disabled={exporting}
                    className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                      aspect === 'portrait'
                        ? 'bg-[#F0F9FF] text-[#075985] border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>9:16 Shorts / Reels</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspect('landscape')}
                    disabled={exporting}
                    className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                      aspect === 'landscape'
                        ? 'bg-[#F0F9FF] text-[#075985] border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Monitor className="w-4 h-4" aria-hidden="true" />
                    <span>16:9 YouTube</span>
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#1F2328]">3. Ad Focus</h2>
                <div className="space-y-1.5 mt-2">
                  {(Object.keys(EDITIONS) as AdEdition[]).map((key) => {
                    const ed = EDITIONS[key];
                    const active = editionId === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setEditionId(key);
                          handleRestart();
                        }}
                        disabled={exporting}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#F0F9FF] text-[#075985] border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ed.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="promo-custom-url" className="block text-sm font-bold text-[#1F2328]">
                  4. Custom Ending URL (Optional)
                </label>
                <input
                  id="promo-custom-url"
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder={script.endUrl}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] focus:bg-white text-[#1F2328] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985]"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div>
                  <p className="text-sm font-bold text-[#1F2328]">Synth Music Cues</p>
                  <p className="text-xs text-slate-500">Copyright-free Web Audio chime track</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) ensureAudio();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border ${
                    soundEnabled
                      ? 'bg-[#F0F9FF] text-[#075985] border-[#075985]'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#075985]">
                <Film className="w-4 h-4" aria-hidden="true" />
                <span>How to post for $0</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pick <strong>30s</strong>, <strong>45s</strong>, or <strong>60s (1m)</strong>, click <strong>Download Video (.webm)</strong>, or tap <strong>Clean Screen-Record</strong> with your phone recorder and upload to YouTube Shorts, Reels, TikTok, or Reddit.
              </p>
            </div>
          </div>
        </div>

        {/* Canva Image Kit: Transparent AJE Logo & App Icons */}
        {!cleanRecordMode && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#075985] mb-1">
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Canva Brand Asset Kit</span>
                </div>
                <h2 className="text-xl font-bold text-[#1F2328]">AJE Logo &amp; App Images for Canva</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Download the transparent PNG (no white box) or scalable SVG directly into your phone or PC, then upload to Canva.
                </p>
              </div>
            </div>

            {/* 3 AJE Monogram Logo Variants */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {CANVA_LOGO_VARIANTS.map((variant) => (
                <div
                  key={variant.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4 bg-[#F8FAFC]"
                >
                  <div>
                    <div
                      className={`h-28 rounded-lg flex items-center justify-center border ${
                        variant.darkPreview
                          ? 'bg-[#0F172A] border-slate-800'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <AjeLogo
                        className="w-36 h-24"
                        primaryColor={variant.color}
                        title={variant.label}
                      />
                    </div>
                    <h3 className="text-sm font-bold text-[#1F2328] mt-3">{variant.label}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{variant.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void downloadAjeLogoTransparentPng(variant.color, variant.pngFilename);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#064A70] rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PNG (1104×720)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadAjeLogoSvg(variant.color, variant.svgFilename)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1F2328] bg-white hover:bg-slate-100 border border-slate-300 rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Vector SVG</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* App & Brand Icon Downloads */}
            <div className="pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-[#1F2328] mb-3">App Icons &amp; Stamp Images</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {CANVA_APP_ASSETS.map((asset) => (
                  <div
                    key={asset.path}
                    className="border border-slate-200 rounded-xl p-3 bg-[#F8FAFC] flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="h-20 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-2">
                        <img
                          src={asset.path}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          className="max-h-16 max-w-full object-contain rounded"
                        />
                      </div>
                      <p className="text-xs font-bold text-[#1F2328] mt-2 leading-snug">{asset.title}</p>
                      <p className="text-[11px] text-slate-500 leading-snug">{asset.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadPublicAsset(asset.path, asset.filename);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#075985] bg-white hover:bg-[#F0F9FF] border border-slate-300 rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
