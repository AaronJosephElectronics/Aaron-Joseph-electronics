import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  Keyboard,
  Maximize2,
  Minimize2,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { KEYPAD_ROWS, TFT_HEIGHT, TFT_WIDTH, rgb565ToRgba } from '../utils/espProjectSimulator';
import { createPortCityEngine, stepPortCityEngine, PortCityState } from '../utils/portCityEngine';

type ControlMode = 'keyboard-mouse' | 'touch';

export const PortCity2Page: React.FC = () => {
  const [controlMode, setControlMode] = useState<ControlMode>('keyboard-mouse');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNote, setFullscreenNote] = useState('');
  const isFullscreenRef = useRef(false);
  isFullscreenRef.current = isFullscreen;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stickPadRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const engineRef = useRef<PortCityState>(createPortCityEngine());
  const fbRef = useRef<Uint16Array>(new Uint16Array(TFT_WIDTH * TFT_HEIGHT));
  const imgDataRef = useRef<ImageData | null>(null);

  // Live hardware input state kept in refs for zero-lag animation loop
  const keysDownRef = useRef<Set<string>>(new Set());
  const touchJoyRef = useRef({ x: 0, y: 0, pressed: false });
  const touchKeyRef = useRef<string | null>(null);
  const [stickUi, setStickUi] = useState({ x: 0, y: 0, pressed: false });
  const [activePadKey, setActivePadKey] = useState<string | null>(null);
  const mouseSteerRef = useRef(0);
  const mouseSteerTimeoutRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const lastDragXRef = useRef(0);
  const mouseActionRef = useRef(false);

  const handleRestart = useCallback(() => {
    engineRef.current = createPortCityEngine();
    fbRef.current.fill(0);
  }, []);

  // Track native fullscreen exit (e.g. Esc key) and support Esc exit for CSS full-viewport fallback
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onEsc);
    };
  }, [isFullscreen]);

  // If user switches modes while fullscreen, clear note
  useEffect(() => {
    setFullscreenNote('');
  }, [controlMode]);

  const toggleFullscreen = async () => {
    setFullscreenNote('');
    if (isFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
      return;
    }

    setIsFullscreen(true);
    try {
      if (stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      }
    } catch {
      // Keep full-viewport fixed overlay active even if native Fullscreen API is blocked (e.g. iframe)
    }
  };

  // Keyboard listeners active only in Keyboard & Mouse mode
  useEffect(() => {
    if (controlMode !== 'keyboard-mouse') {
      keysDownRef.current.clear();
      mouseSteerRef.current = 0;
      mouseActionRef.current = false;
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)
      ) {
        e.preventDefault();
      }
      keysDownRef.current.add(code);
      if (key === '1' || key === '2' || key === '3' || key === '4' || key === '5') {
        keysDownRef.current.add(`DIGIT_${key}`);
      }
      if (key === 'e' || code === 'Enter' || code === 'Space') {
        keysDownRef.current.add('ACTION');
      }
      if (key === 'm' || key === 'b' || code === 'Tab') {
        keysDownRef.current.add('MENU');
      }
      if (key === 'c' || (code === 'Escape' && !document.fullscreenElement && !isFullscreenRef.current)) {
        keysDownRef.current.add('SKIP');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      keysDownRef.current.delete(code);
      if (key === '1' || key === '2' || key === '3' || key === '4' || key === '5') {
        keysDownRef.current.delete(`DIGIT_${key}`);
      }
      if (key === 'e' || code === 'Enter' || code === 'Space') {
        keysDownRef.current.delete('ACTION');
      }
      if (key === 'm' || key === 'b' || code === 'Tab') {
        keysDownRef.current.delete('MENU');
      }
      if (key === 'c' || code === 'Escape') {
        keysDownRef.current.delete('SKIP');
      }
    };

    const onBlur = () => {
      keysDownRef.current.clear();
      mouseSteerRef.current = 0;
      mouseActionRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [controlMode]);

  // Mouse drag / pointer-lock look handlers (only in Keyboard & Mouse mode)
  const triggerMouseSteer = (deltaX: number) => {
    const clamped = Math.max(-1, Math.min(1, deltaX * 0.08));
    mouseSteerRef.current = clamped;
    if (mouseSteerTimeoutRef.current) window.clearTimeout(mouseSteerTimeoutRef.current);
    mouseSteerTimeoutRef.current = window.setTimeout(() => {
      mouseSteerRef.current = 0;
    }, 90);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (controlMode !== 'keyboard-mouse') return;
    draggingRef.current = true;
    lastDragXRef.current = e.clientX;
    if (e.button === 0) {
      mouseActionRef.current = true;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (controlMode !== 'keyboard-mouse') return;
    if (document.pointerLockElement === e.currentTarget) {
      triggerMouseSteer(e.movementX);
      return;
    }
    if (!draggingRef.current) return;
    const dx = e.clientX - lastDragXRef.current;
    lastDragXRef.current = e.clientX;
    if (Math.abs(dx) > 0.5) triggerMouseSteer(dx);
  };

  const handleCanvasPointerUp = () => {
    draggingRef.current = false;
    mouseActionRef.current = false;
  };

  // Main game render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dtMs = Math.min(50, Math.max(1, ts - lastTs));
      lastTs = ts;

      let joyX = 0;
      let joyY = 0;
      let joyPressed = false;
      let activeKey: string | null = null;

      if (controlMode === 'keyboard-mouse') {
        const kd = keysDownRef.current;
        if (kd.has('KeyW') || kd.has('ArrowUp')) joyY -= 1;
        if (kd.has('KeyS') || kd.has('ArrowDown')) joyY += 1;
        if (kd.has('KeyA') || kd.has('ArrowLeft')) joyX -= 1;
        if (kd.has('KeyD') || kd.has('ArrowRight')) joyX += 1;
        if (Math.abs(mouseSteerRef.current) > Math.abs(joyX)) {
          joyX = mouseSteerRef.current;
        }
        joyPressed = kd.has('ACTION') || mouseActionRef.current;
        if (kd.has('MENU')) activeKey = 'B';
        else if (kd.has('SKIP')) activeKey = 'C';
        else if (kd.has('DIGIT_1')) activeKey = '1';
        else if (kd.has('DIGIT_2')) activeKey = '2';
        else if (kd.has('DIGIT_3')) activeKey = '3';
        else if (kd.has('DIGIT_4')) activeKey = '4';
        else if (kd.has('DIGIT_5')) activeKey = '5';
        else if (joyPressed) activeKey = 'A';
      } else {
        joyX = touchJoyRef.current.x;
        joyY = touchJoyRef.current.y;
        joyPressed = touchJoyRef.current.pressed;
        activeKey = touchKeyRef.current ?? (touchJoyRef.current.pressed ? 'A' : null);
      }

      stepPortCityEngine(engineRef.current, fbRef.current, dtMs, {
        joyX: Math.max(-1, Math.min(1, joyX)),
        joyY: Math.max(-1, Math.min(1, joyY)),
        joyPressed,
        activeKey,
        benchVoltage: 5,
        benchCurrent: 0.4,
      });

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (!imgDataRef.current) {
            imgDataRef.current = ctx.createImageData(TFT_WIDTH, TFT_HEIGHT);
          }
          const img = imgDataRef.current;
          const data = img.data;
          const fb = fbRef.current;
          for (let i = 0; i < fb.length; i++) {
            const [r, g, b] = rgb565ToRgba(fb[i]);
            const o = i * 4;
            data[o] = r;
            data[o + 1] = g;
            data[o + 2] = b;
            data[o + 3] = 255;
          }
          ctx.putImageData(img, 0, 0);
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [controlMode]);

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
    const normX = Math.max(-1, Math.min(1, (dx * scale) / maxR));
    const normY = Math.max(-1, Math.min(1, (dy * scale) / maxR));
    touchJoyRef.current.x = normX;
    touchJoyRef.current.y = normY;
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
    touchJoyRef.current.x = 0;
    touchJoyRef.current.y = 0;
    setStickUi((prev) => ({ ...prev, x: 0, y: 0 }));
  };

  const handleStickClickDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    touchJoyRef.current.pressed = true;
    setStickUi((prev) => ({ ...prev, pressed: true }));
  };

  const handleStickClickUp = () => {
    touchJoyRef.current.pressed = false;
    setStickUi((prev) => ({ ...prev, pressed: false }));
  };

  const triggerPadDown = (keyChar: string) => {
    touchKeyRef.current = keyChar;
    setActivePadKey(keyChar);
    if (keyChar === 'A') {
      touchJoyRef.current.pressed = true;
    }
  };

  const triggerPadUp = () => {
    touchKeyRef.current = null;
    touchJoyRef.current.pressed = false;
    setActivePadKey(null);
  };

  return (
    <section className="py-10 lg:py-14 bg-white min-h-[75vh]">
      <div className="max-w-[1000px] mx-auto px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              Port City <strong className="font-bold">2</strong>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Explore the 160×128 3D city, Sunset Hotel, taxis, street racing, and missions right in your browser.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#1F2328] bg-[#F4F5F6] hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restart Game</span>
          </button>
        </div>

        {/* Control Mode Selector + Full Screen (ONLY in Keyboard & Mouse mode) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#F4F5F6] border border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setControlMode('keyboard-mouse')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                controlMode === 'keyboard-mouse'
                  ? 'bg-[#075985] text-white border-[#075985]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Keyboard className="w-4 h-4" aria-hidden="true" />
              <span>Keyboard &amp; Mouse</span>
            </button>

            <button
              type="button"
              onClick={() => setControlMode('touch')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                controlMode === 'touch'
                  ? 'bg-[#075985] text-white border-[#075985]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              <span>Touch Controls</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
                <span>Full Screen</span>
              </>
            )}
          </button>
        </div>

        {fullscreenNote && (
          <p className="text-xs text-[#075985] bg-[#F0F9FF] border border-[#075985]/20 rounded-lg px-3 py-2">
            {fullscreenNote}
          </p>
        )}

        {/* Game Screen Stage */}
        <div
          ref={stageRef}
          className={
            isFullscreen
              ? 'fixed inset-0 z-50 w-screen h-dvh bg-[#0B0E14] flex flex-col p-2.5 sm:p-4 m-0 gap-2.5 overflow-hidden'
              : 'rounded-2xl bg-[#111318] border border-slate-800 flex flex-col items-center justify-center p-4 sm:p-5'
          }
        >
          {isFullscreen && (
            <div className="shrink-0 w-full flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-300 truncate">
                {controlMode === 'keyboard-mouse'
                  ? 'WASD / Arrows: Move & Turn · Drag Mouse: Look · E/Click: Action · M: Menu · Esc: Exit'
                  : 'Port City 2 · Touch Controls'}
              </span>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181C24] hover:bg-slate-800 text-white text-xs font-semibold border border-slate-700"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          )}

          <div
            className={
              isFullscreen
                ? 'flex-1 min-h-0 flex flex-col md:flex-row gap-3 items-stretch'
                : controlMode === 'touch'
                  ? 'w-full space-y-3'
                  : 'w-full flex justify-center'
            }
          >
            {isFullscreen ? (
              <div
                className="flex-1 min-h-0 w-full flex items-center justify-center"
                style={{ containerType: 'size' }}
              >
                <canvas
                  ref={canvasRef}
                  width={TFT_WIDTH}
                  height={TFT_HEIGHT}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`rounded border border-slate-800 bg-black select-none ${
                    controlMode === 'keyboard-mouse' ? 'cursor-crosshair' : ''
                  }`}
                  style={{
                    imageRendering: 'pixelated',
                    width: 'min(100cqw, calc(100cqh * 1.25))',
                    height: 'min(100cqh, calc(100cqw * 0.8))',
                  }}
                />
              </div>
            ) : (
              <div className="w-full flex justify-center">
                <canvas
                  ref={canvasRef}
                  width={TFT_WIDTH}
                  height={TFT_HEIGHT}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`w-full aspect-[5/4] rounded-lg border border-slate-700 bg-black select-none ${
                    controlMode === 'touch' ? 'max-w-[300px]' : 'max-w-[520px]'
                  } ${controlMode === 'keyboard-mouse' ? 'cursor-crosshair' : ''}`}
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            )}

            {controlMode === 'touch' && (
              <div
                className={
                  isFullscreen
                    ? 'shrink-0 md:w-[350px] flex flex-col justify-center pt-2 md:pt-0 border-t md:border-t-0 md:border-l border-slate-800 md:pl-3'
                    : 'w-full max-w-[560px] mx-auto pt-3 border-t border-slate-800'
                }
              >
                <div className="grid grid-cols-12 gap-2 sm:gap-3 items-stretch">
                  {/* KY-023 Virtual Thumbstick + SW Click + Home */}
                  <div className="col-span-5 flex flex-col items-center justify-between gap-2 bg-[#181C24] border border-slate-800 rounded-xl p-2 sm:p-2.5">
                    <div className="w-full flex items-center justify-between text-[10px] text-slate-400">
                      <span>KY-023</span>
                      <span>STICK</span>
                    </div>

                    <div
                      ref={stickPadRef}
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

                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-1">
                      <button
                        type="button"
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
                        Click Stick
                      </button>

                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          triggerPadDown('B');
                        }}
                        onPointerUp={triggerPadUp}
                        onPointerLeave={triggerPadUp}
                        onPointerCancel={triggerPadUp}
                        className="py-1.5 px-1 text-[11px] font-semibold rounded-md bg-[#111318] text-slate-200 border border-slate-700 hover:border-slate-500 inline-flex items-center justify-center gap-1 touch-manipulation"
                      >
                        <Home className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Menu</span>
                      </button>
                    </div>
                  </div>

                  {/* 4x4 Membrane Touch Keypad (identical layout to St. Joseph ESP) */}
                  <div className="col-span-7 bg-[#181C24] border border-slate-800 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                      <span>4×4 KEYPAD</span>
                      <span>A ACT · B MENU · C SKIP</span>
                    </div>

                    <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                      {KEYPAD_ROWS.flat().map((keyChar) => {
                        const isStop = keyChar === '0';
                        const isAction = ['A', 'B', 'C', 'D', '*', '#'].includes(keyChar);
                        const isPressed = activePadKey === keyChar;
                        return (
                          <button
                            key={keyChar}
                            type="button"
                            onPointerDown={(e) => {
                              e.preventDefault();
                              triggerPadDown(keyChar);
                            }}
                            onPointerUp={triggerPadUp}
                            onPointerCancel={triggerPadUp}
                            onPointerLeave={triggerPadUp}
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
            )}
          </div>
        </div>

        {/* Keyboard & Mouse Quick Guide (in Touch mode controls are right inside the console above) */}
        {controlMode === 'keyboard-mouse' && (
          <div className="rounded-xl bg-[#F4F5F6] border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="font-semibold text-[#1F2328]">Move &amp; Turn</p>
              <p className="text-slate-600 mt-0.5">W / A / S / D or Arrow keys</p>
            </div>
            <div>
              <p className="font-semibold text-[#1F2328]">Mouse Look</p>
              <p className="text-slate-600 mt-0.5">Drag left / right on screen</p>
            </div>
            <div>
              <p className="font-semibold text-[#1F2328]">Action / Talk / Car</p>
              <p className="text-slate-600 mt-0.5">Click screen, E, Space, or Enter</p>
            </div>
            <div>
              <p className="font-semibold text-[#1F2328]">Menu &amp; Keys</p>
              <p className="text-slate-600 mt-0.5">M / Tab menu · C skip · 1–5 options</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
