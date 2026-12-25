import React, { useEffect, useMemo, useState } from 'react';
import { Cpu, Download, ExternalLink, Maximize2, TriangleAlert, X } from 'lucide-react';
import { BOARD_DEFINITIONS, BoardId, PinFilter, PinInfo } from './boardPinoutData';

const FILTERS: Array<{ id: PinFilter; label: string }> = [
  { id: 'all', label: 'All Pins' },
  { id: 'power', label: 'Power / GND' },
  { id: 'i2c', label: 'I²C' },
  { id: 'spi', label: 'SPI' },
  { id: 'uart', label: 'UART' },
  { id: 'adc', label: 'ADC' },
  { id: 'pwm', label: 'PWM' },
  { id: 'warn', label: 'Caution Pins' },
];

const CATEGORY_COLOR: Record<PinInfo['category'], { bg: string; dot: string; label: string }> = {
  power: { bg: 'bg-red-50 border-red-200 text-red-900', dot: 'bg-red-500', label: 'Power' },
  gnd: { bg: 'bg-slate-100 border-slate-300 text-slate-900', dot: 'bg-slate-700', label: 'Ground' },
  gpio: { bg: 'bg-sky-50 border-sky-200 text-sky-900', dot: 'bg-sky-600', label: 'GPIO' },
  adc: { bg: 'bg-amber-50 border-amber-200 text-amber-900', dot: 'bg-amber-500', label: 'ADC / Analog' },
  comm: { bg: 'bg-indigo-50 border-indigo-200 text-indigo-900', dot: 'bg-indigo-600', label: 'Bus (I²C/SPI/UART)' },
  control: { bg: 'bg-slate-50 border-slate-200 text-slate-800', dot: 'bg-slate-400', label: 'Reset / Ref' },
};

function matchesFilter(pin: PinInfo, filter: PinFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'power') return pin.category === 'power' || pin.category === 'gnd';
  return pin.tags.includes(filter);
}

export const BoardPinoutSection: React.FC = () => {
  const [boardId, setBoardId] = useState<BoardId>('esp32-30');
  const [filter, setFilter] = useState<PinFilter>('all');
  const [zoomOpen, setZoomOpen] = useState(false);

  const board = useMemo(
    () => BOARD_DEFINITIONS.find((b) => b.id === boardId) ?? BOARD_DEFINITIONS[0],
    [boardId]
  );

  const [selectedPinNum, setSelectedPinNum] = useState<number>(board.leftPins[5]?.num ?? board.leftPins[0].num);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const selectedPin = useMemo(() => {
    const all = [...board.leftPins, ...board.rightPins];
    return all.find((p) => p.num === selectedPinNum) ?? board.leftPins[0];
  }, [board, selectedPinNum]);

  const handleBoardChange = (nextId: BoardId) => {
    const nextBoard = BOARD_DEFINITIONS.find((b) => b.id === nextId) ?? BOARD_DEFINITIONS[0];
    setBoardId(nextId);
    setFilter('all');
    const defaultPin =
      nextId === 'esp32-30'
        ? nextBoard.leftPins[5]
        : nextBoard.rightPins[0] ?? nextBoard.leftPins[0];
    setSelectedPinNum(defaultPin.num);
  };

  const renderPinButton = (pin: PinInfo, side: 'left' | 'right') => {
    const isSelected = selectedPin.num === pin.num;
    const isMatch = matchesFilter(pin, filter);
    const hasWarning = pin.tags.includes('warn');
    const style = CATEGORY_COLOR[pin.category];

    return (
      <button
        key={`${side}-${pin.num}-${pin.label}`}
        type="button"
        onClick={() => setSelectedPinNum(pin.num)}
        className={`w-full flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition-all duration-150 ${
          side === 'right' ? 'flex-row-reverse text-right' : ''
        } ${
          isSelected
            ? 'bg-[#075985] border-[#075985] text-white shadow-xs'
            : isMatch
              ? `${style.bg} hover:border-[#075985]/60`
              : 'bg-slate-50 border-slate-100 text-slate-400 opacity-45 hover:opacity-80'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isSelected ? 'bg-white' : style.dot
          }`}
          aria-hidden="true"
        />
        <span className="font-mono text-[11px] font-semibold truncate flex-1">
          {pin.label}
        </span>
        {hasWarning && (
          <TriangleAlert
            className={`w-3 h-3 shrink-0 ${isSelected ? 'text-amber-200' : 'text-amber-600'}`}
            aria-label="Caution pin"
          />
        )}
      </button>
    );
  };

  return (
    <section id="pinouts" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <p className="text-xs font-semibold text-[#075985]">
            Bench Reference · Real Pinout Diagrams
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2328] tracking-tight">
            Board Pinout Reference
          </h2>
          <p className="text-base text-slate-600">
            Official community pinout images stored offline, plus interactive pin lookup and startup warnings before you wire.
          </p>
        </div>

        {/* Board Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Select microcontroller board">
          {BOARD_DEFINITIONS.map((item) => {
            const active = item.id === board.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleBoardChange(item.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1F2328] text-white border-[#1F2328]'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-white hover:border-[#075985]/40'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Real Pinout Reference Image Card */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-[#1F2328]">{board.name} Pinout Diagram</h3>
              <p className="text-xs text-slate-500">
                {board.chip} · {board.logicVoltage}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#075985] hover:bg-[#0C4A6E] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Zoom Full Size</span>
              </button>
              <a
                href={board.imageUrl}
                download
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{board.imageUrl.endsWith('.jpg') ? 'Download JPG' : 'Download PNG'}</span>
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="w-full block bg-white p-3 sm:p-5 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#075985]"
            aria-label={`Zoom ${board.name} pinout diagram`}
          >
            <img
              src={board.imageUrl}
              alt={board.imageAlt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[540px] object-contain mx-auto rounded-lg"
            />
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
            <span>
              Source: {board.imageCredit}
              {board.id === 'esp32-30' && ' · Diagram shows the full DOIT DevKit V1 layout (GPIOs 6–11 are internal flash pins — do not use)'}
              {board.id === 'nodemcu-32s' && ' · Matches the standard 38-pin NodeMCU-32S layout (GPIOs 6–11 are internal flash pins — do not use)'}
            </span>
            <a
              href={board.imageSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#075985] hover:underline"
            >
              <span>Original file</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Function Filters for Interactive Lookup */}
        <div className="space-y-3 pt-2">
          <p className="text-center text-xs font-semibold text-slate-500">
            Interactive Pin Lookup — tap any pin below to inspect voltage limits &amp; warnings
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#075985] text-white border-[#075985]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-[#1F2328]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Pin Grid */}
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 sm:gap-3 items-stretch max-w-xl mx-auto">
              <div className="space-y-1.5">
                {board.leftPins.map((pin) => renderPinButton(pin, 'left'))}
              </div>

              <div
                className="w-16 sm:w-28 rounded-xl border border-slate-700/40 flex flex-col items-center justify-between py-4 px-2 text-white shadow-inner select-none"
                style={{ backgroundColor: board.pcbColor }}
                aria-hidden="true"
              >
                <div className="w-10 sm:w-16 h-6 sm:h-8 rounded border border-white/20 bg-black/25 flex items-center justify-center">
                  <span className="font-mono text-[8px] sm:text-[9px] text-white/70">ANT</span>
                </div>

                <div className="flex flex-col items-center gap-1.5 my-4 text-center">
                  <Cpu className="w-5 h-5 sm:w-7 sm:h-7 text-sky-200/90" />
                  <span className="font-mono text-[9px] sm:text-[10px] font-semibold leading-tight text-white/90">
                    {board.chip}
                  </span>
                </div>

                <div className="w-9 sm:w-12 h-5 rounded-sm bg-slate-300 text-slate-900 flex items-center justify-center border border-slate-400">
                  <span className="font-mono text-[8px] sm:text-[9px] font-bold">{board.usbLabel}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {board.rightPins.map((pin) => renderPinButton(pin, 'right'))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-4 mt-4 border-t border-slate-200 text-[11px] text-slate-600">
              {Object.values(CATEGORY_COLOR).map((entry) => (
                <span key={entry.label} className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${entry.dot}`} aria-hidden="true" />
                  <span>{entry.label}</span>
                </span>
              ))}
              <span className="inline-flex items-center gap-1">
                <TriangleAlert className="w-3 h-3 text-amber-600" aria-hidden="true" />
                <span>Caution</span>
              </span>
            </div>
          </div>

          {/* Selected Pin Inspector & Board Cheat Sheet */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Pin {selectedPin.num} · {selectedPin.chipName || CATEGORY_COLOR[selectedPin.category].label}
                  </p>
                  <h3 className="font-mono text-2xl font-bold text-[#1F2328] mt-0.5">
                    {selectedPin.label}
                  </h3>
                </div>
                <span className="font-mono text-xs font-semibold text-[#075985] bg-[#F0F9FF] border border-[#075985]/20 rounded-lg px-2.5 py-1">
                  {selectedPin.voltage}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">Functions</p>
                <p className="font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {selectedPin.functions.join('  ·  ')}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">Bench Notes</p>
                <p className="text-sm text-slate-600 leading-relaxed">{selectedPin.note}</p>
              </div>

              {selectedPin.warning && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
                  <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong>Watch out:</strong> {selectedPin.warning}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#1F2328]">
                {board.name} Quick Cheat Sheet
              </h4>
              <p className="text-xs text-slate-600">{board.subtitle}</p>
              <dl className="space-y-2 pt-1 text-xs">
                {board.quickTips.map((tip) => (
                  <div key={tip.title} className="flex flex-col gap-0.5 border-t border-slate-200/80 pt-2">
                    <dt className="font-semibold text-slate-900">{tip.title}</dt>
                    <dd className="font-mono text-[11px] text-slate-600">{tip.detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Full-size zoom viewer for phone pinch-zoom */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`${board.name} full-size pinout`}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#111827] border-b border-slate-700 shrink-0">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{board.name} Pinout</p>
              <p className="text-[11px] text-slate-400 truncate">Pinch or scroll to zoom · {board.imageCredit}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={board.imageUrl}
                download
                className="inline-flex items-center gap-1 rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save</span>
              </a>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close full-size pinout"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
            <img
              src={board.imageUrl}
              alt={board.imageAlt}
              referrerPolicy="no-referrer"
              className="max-w-none w-[1200px] sm:w-full max-h-none bg-white rounded-lg p-2"
            />
          </div>
        </div>
      )}
    </section>
  );
};
