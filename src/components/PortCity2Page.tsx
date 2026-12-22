import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Gamepad2,
  Keyboard,
  Maximize2,
  Minimize2,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { TFT_HEIGHT, TFT_WIDTH, rgb565ToRgba } from '../utils/espProjectSimulator';
import { createPortCityEngine, stepPortCityEngine, PortCityState } from '../utils/portCityEngine';

type ControlMode = 'keyboard-mouse' | 'touch';

export const PortCity2Page: React.FC = () => {
  const [controlMode, setControlMode] = useState<ControlMode>('keyboard-mouse');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNote, setFullscreenNote] = useState('');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PortCityState>(createPortCityEngine());
  const fbRef = useRef<Uint16Array>(new Uint16Array(TFT_WIDTH * TFT_HEIGHT));
  const imgDataRef = useRef<ImageData | null>(null);

  // Live hardware input state kept in refs for zero-lag animation loop
  const keysDownRef = useRef<Set<string>>(new Set());
  const touchDirRef = useRef({ up: false, down: false, left: false, right: false });
  const touchKeyRef = useRef<string | null>(null);
  const touchActionRef = useRef(false);
  const mouseSteerRef = useRef(0);
  const mouseSteerTimeoutRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const lastDragXRef = useRef(0);
  const mouseActionRef = useRef(false);

  const handleRestart = useCallback(() => {
    engineRef.current = createPortCityEngine();
    fbRef.current.fill(0);
  }, []);

  // Track fullscreen state so Esc or browser exit updates button label
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // If user switches to Touch mode while fullscreen, exit fullscreen cleanly
  useEffect(() => {
    if (controlMode === 'touch' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setFullscreenNote('');
  }, [controlMode]);

  const toggleFullscreen = async () => {
    if (controlMode !== 'keyboard-mouse') return;
    setFullscreenNote('');
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else {
        setFullscreenNote('Full screen is not supported by this browser.');
      }
    } catch {
      setFullscreenNote('Could not enter full screen. Click the game screen and try again.');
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
      if (key === 'c' || (code === 'Escape' && !document.fullscreenElement)) {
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
        const td = touchDirRef.current;
        if (td.up) joyY -= 1;
        if (td.down) joyY += 1;
        if (td.left) joyX -= 1;
        if (td.right) joyX += 1;
        joyPressed = touchActionRef.current;
        activeKey = touchKeyRef.current ?? (touchActionRef.current ? 'A' : null);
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

  const bindDir = (dir: keyof typeof touchDirRef.current) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      touchDirRef.current[dir] = true;
    },
    onPointerUp: () => {
      touchDirRef.current[dir] = false;
    },
    onPointerLeave: () => {
      touchDirRef.current[dir] = false;
    },
    onPointerCancel: () => {
      touchDirRef.current[dir] = false;
    },
  });

  const bindKey = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      if (key === 'A') touchActionRef.current = true;
      touchKeyRef.current = key;
    },
    onPointerUp: () => {
      if (key === 'A') touchActionRef.current = false;
      if (touchKeyRef.current === key) touchKeyRef.current = null;
    },
    onPointerLeave: () => {
      if (key === 'A') touchActionRef.current = false;
      if (touchKeyRef.current === key) touchKeyRef.current = null;
    },
    onPointerCancel: () => {
      if (key === 'A') touchActionRef.current = false;
      if (touchKeyRef.current === key) touchKeyRef.current = null;
    },
  });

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

          {controlMode === 'keyboard-mouse' && (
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
          )}
        </div>

        {fullscreenNote && (
          <p className="text-xs text-[#075985] bg-[#F0F9FF] border border-[#075985]/20 rounded-lg px-3 py-2">
            {fullscreenNote}
          </p>
        )}

        {/* Game Screen Stage */}
        <div
          ref={stageRef}
          className={`rounded-2xl bg-[#111318] border border-slate-800 flex flex-col items-center justify-center p-4 sm:p-6 ${
            isFullscreen ? 'w-screen h-screen rounded-none border-none p-2' : ''
          }`}
        >
          {isFullscreen && controlMode === 'keyboard-mouse' && (
            <div className="w-full max-w-5xl flex items-center justify-between text-xs text-slate-300 pb-2 px-2">
              <span>WASD / Arrows: Move &amp; Turn · Drag Mouse: Look · E/Click: Action · M: Menu · Esc: Exit</span>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-semibold"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={TFT_WIDTH}
            height={TFT_HEIGHT}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className={`w-full aspect-[160/128] rounded-lg border border-slate-700 bg-black select-none ${
              controlMode === 'keyboard-mouse' ? 'cursor-crosshair' : ''
            } ${isFullscreen ? 'max-h-[88vh] max-w-[110vh]' : 'max-w-[760px]'}`}
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Touch Controls Pad (only shown in Touch Controls mode) */}
        {controlMode === 'touch' ? (
          <div className="rounded-xl bg-[#F4F5F6] border border-slate-200 p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* D-Pad */}
              <div className="flex flex-col items-center gap-2 select-none touch-none">
                <button
                  type="button"
                  aria-label="Move Forward"
                  {...bindDir('up')}
                  className="w-16 h-14 rounded-xl bg-white active:bg-[#075985] active:text-white border border-slate-300 flex items-center justify-center text-[#1F2328] shadow-sm"
                >
                  <ChevronUp className="w-7 h-7" />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Turn Left"
                    {...bindDir('left')}
                    className="w-16 h-14 rounded-xl bg-white active:bg-[#075985] active:text-white border border-slate-300 flex items-center justify-center text-[#1F2328] shadow-sm"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  <div className="w-16 h-14 rounded-xl bg-slate-200/70 flex items-center justify-center">
                    <Gamepad2 className="w-5 h-5 text-slate-500" aria-hidden="true" />
                  </div>
                  <button
                    type="button"
                    aria-label="Turn Right"
                    {...bindDir('right')}
                    className="w-16 h-14 rounded-xl bg-white active:bg-[#075985] active:text-white border border-slate-300 flex items-center justify-center text-[#1F2328] shadow-sm"
                  >
                    <ChevronRight className="w-7 h-7" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Move Backward"
                  {...bindDir('down')}
                  className="w-16 h-14 rounded-xl bg-white active:bg-[#075985] active:text-white border border-slate-300 flex items-center justify-center text-[#1F2328] shadow-sm"
                >
                  <ChevronDown className="w-7 h-7" />
                </button>
              </div>

              {/* Action & Keypad buttons */}
              <div className="space-y-4 select-none touch-none">
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    {...bindKey('A')}
                    className="py-4 rounded-xl bg-[#075985] active:bg-[#0C4A6E] text-white text-sm font-bold"
                  >
                    Action (A)
                  </button>
                  <button
                    type="button"
                    {...bindKey('B')}
                    className="py-4 rounded-xl bg-[#1F2328] active:bg-slate-700 text-white text-sm font-bold"
                  >
                    Menu (B)
                  </button>
                  <button
                    type="button"
                    {...bindKey('C')}
                    className="py-4 rounded-xl bg-white active:bg-slate-200 text-[#1F2328] border border-slate-300 text-sm font-bold"
                  >
                    Skip (C)
                  </button>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2 text-center sm:text-left">
                    Menu / Room / TV Keys
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {['1', '2', '3', '4', '5'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        {...bindKey(num)}
                        className="py-3 rounded-lg bg-white active:bg-[#075985] active:text-white border border-slate-300 text-sm font-bold text-[#1F2328]"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F4F5F6] border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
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
