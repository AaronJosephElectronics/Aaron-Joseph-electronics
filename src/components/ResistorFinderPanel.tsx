import React, { useMemo, useState } from 'react';
import {
  RESISTOR_COLORS,
  calculate4BandResistor,
  calculate5BandResistor,
  findResistorBandsFromValue,
  parseResistanceInput,
} from '../utils/electronicsCalculators';

export const ResistorFinderPanel: React.FC = () => {
  const [resistorBands, setResistorBands] = useState<4 | 5>(4);
  const [band1, setBand1] = useState('brown');
  const [band2, setBand2] = useState('black');
  const [band3, setBand3] = useState('black');
  const [multiplier, setMultiplier] = useState('red');
  const [tolerance, setTolerance] = useState('gold');
  const [resValueQuery, setResValueQuery] = useState('1k');
  const [resLookupNotice, setResLookupNotice] = useState<string | null>(null);

  const resistorResult = useMemo(
    () =>
      resistorBands === 5
        ? calculate5BandResistor(band1, band2, band3, multiplier, tolerance)
        : calculate4BandResistor(band1, band2, multiplier, tolerance),
    [resistorBands, band1, band2, band3, multiplier, tolerance]
  );

  const applyReverseResistorValue = (raw: string, nextCount: 4 | 5 = resistorBands) => {
    setResValueQuery(raw);
    const parsed = parseResistanceInput(raw);
    if (!parsed) {
      setResLookupNotice('Enter a value like 220, 330, 1k, 4.7k, or 1M.');
      return;
    }
    const found = findResistorBandsFromValue(parsed, nextCount);
    if (!found) {
      setResLookupNotice('Value outside standard resistor band range.');
      return;
    }
    setBand1(found.band1);
    setBand2(found.band2);
    setBand3(found.band3);
    setMultiplier(found.multiplier);
    if (nextCount === 5 && (tolerance === 'gold' || tolerance === 'silver')) {
      setTolerance('brown');
    }
    setResLookupNotice(null);
  };

  const band1Color = RESISTOR_COLORS.find((c) => c.id === band1)?.hex ?? '#78350F';
  const band2Color = RESISTOR_COLORS.find((c) => c.id === band2)?.hex ?? '#18181B';
  const band3Color = RESISTOR_COLORS.find((c) => c.id === band3)?.hex ?? '#18181B';
  const multColor = RESISTOR_COLORS.find((c) => c.id === multiplier)?.hex ?? '#DC2626';
  const tolColor = RESISTOR_COLORS.find((c) => c.id === tolerance)?.hex ?? '#CA8A04';

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Through-Hole Resistor Color Code Finder
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Pick color bands to decode resistance, or type a target ohm value to look up the matching color stripes.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F6F7F9] border border-slate-200 rounded-lg self-start shrink-0">
          {([4, 5] as const).map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => {
                setResistorBands(count);
                const parsed = parseResistanceInput(resValueQuery);
                if (parsed) {
                  const found = findResistorBandsFromValue(parsed, count);
                  if (found) {
                    setBand1(found.band1);
                    setBand2(found.band2);
                    setBand3(found.band3);
                    setMultiplier(found.multiplier);
                  }
                }
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                resistorBands === count
                  ? 'bg-[#075985] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {count}-Band Resistor
            </button>
          ))}
        </div>
      </div>

      {/* Reverse Value Lookup + Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">ESP32 / Arduino presets:</span>
          {[
            { label: '220 Ω (LED)', val: '220' },
            { label: '330 Ω (WS2812B)', val: '330' },
            { label: '1 kΩ', val: '1k' },
            { label: '4.7 kΩ (I²C Pull-up)', val: '4.7k' },
            { label: '10 kΩ (Pull-down)', val: '10k' },
            { label: '100 kΩ', val: '100k' },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              onClick={() => applyReverseResistorValue(preset.val, resistorBands)}
              className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-[#F6F7F9] hover:bg-[#F0F9FF] hover:border-[#075985] text-slate-700 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyReverseResistorValue(resValueQuery, resistorBands);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <label htmlFor="res-reverse-find" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
            Value → Colors:
          </label>
          <input
            id="res-reverse-find"
            type="text"
            value={resValueQuery}
            onChange={(e) => setResValueQuery(e.target.value)}
            placeholder="220, 4.7k, 10k, 1M"
            className="w-36 sm:w-44 px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-[#F6F7F9] text-slate-900"
          />
          <button
            type="submit"
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
          >
            Find Colors
          </button>
        </form>
      </div>

      {resLookupNotice && <p className="text-xs text-rose-700">{resLookupNotice}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Visual Resistor Preview + Calculated Readout */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-xl bg-[#F6F7F9] border border-slate-200">
          <svg
            viewBox="0 0 320 100"
            className="w-full max-w-[280px] h-auto"
            role="img"
            aria-label={`${resistorBands}-band resistor preview`}
          >
            <line x1="10" y1="50" x2="70" y2="50" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
            <line x1="250" y1="50" x2="310" y2="50" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
            <rect
              x="65"
              y="24"
              width="190"
              height="52"
              rx="14"
              fill={resistorBands === 5 ? '#BFDBFE' : '#E7C9A9'}
              stroke={resistorBands === 5 ? '#60A5FA' : '#C29B70'}
              strokeWidth="2"
            />
            {resistorBands === 4 ? (
              <>
                <rect x="92" y="24" width="16" height="52" fill={band1Color} />
                <rect x="128" y="24" width="16" height="52" fill={band2Color} />
                <rect x="164" y="24" width="16" height="52" fill={multColor} />
                <rect x="214" y="24" width="16" height="52" fill={tolColor} />
              </>
            ) : (
              <>
                <rect x="85" y="24" width="14" height="52" fill={band1Color} />
                <rect x="115" y="24" width="14" height="52" fill={band2Color} />
                <rect x="145" y="24" width="14" height="52" fill={band3Color} />
                <rect x="175" y="24" width="14" height="52" fill={multColor} />
                <rect x="218" y="24" width="14" height="52" fill={tolColor} />
              </>
            )}
          </svg>

          <div className="mt-5 text-center space-y-1">
            <p className="text-xs text-slate-500">Calculated Resistance</p>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">
              {resistorResult.formatted}{' '}
              <span className="text-lg font-medium text-slate-500">{resistorResult.toleranceText}</span>
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Range: {resistorResult.minFormatted} – {resistorResult.maxFormatted}
            </p>
          </div>
        </div>

        {/* Color Pickers + Swatch Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="res-b1" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Band 1 (1st Digit)
            </label>
            <select
              id="res-b1"
              value={band1}
              onChange={(e) => setBand1(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
            >
              {RESISTOR_COLORS.filter((c) => c.digit !== null && c.digit > 0).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.digit})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {RESISTOR_COLORS.filter((c) => c.digit !== null && c.digit > 0).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} (${c.digit})`}
                  onClick={() => setBand1(c.id)}
                  className={`w-5 h-5 rounded border ${
                    band1 === c.id ? 'ring-2 ring-offset-1 ring-[#075985] border-slate-900' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="res-b2" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Band 2 (2nd Digit)
            </label>
            <select
              id="res-b2"
              value={band2}
              onChange={(e) => setBand2(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
            >
              {RESISTOR_COLORS.filter((c) => c.digit !== null).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.digit})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {RESISTOR_COLORS.filter((c) => c.digit !== null).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} (${c.digit})`}
                  onClick={() => setBand2(c.id)}
                  className={`w-5 h-5 rounded border ${
                    band2 === c.id ? 'ring-2 ring-offset-1 ring-[#075985] border-slate-900' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {resistorBands === 5 && (
            <div className="sm:col-span-2">
              <label htmlFor="res-b3" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Band 3 (3rd Digit)
              </label>
              <select
                id="res-b3"
                value={band3}
                onChange={(e) => setBand3(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                {RESISTOR_COLORS.filter((c) => c.digit !== null).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.digit})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {RESISTOR_COLORS.filter((c) => c.digit !== null).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={`${c.label} (${c.digit})`}
                    onClick={() => setBand3(c.id)}
                    className={`w-5 h-5 rounded border ${
                      band3 === c.id ? 'ring-2 ring-offset-1 ring-[#075985] border-slate-900' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="res-mult" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {resistorBands === 5 ? 'Band 4 (Multiplier)' : 'Band 3 (Multiplier)'}
            </label>
            <select
              id="res-mult"
              value={multiplier}
              onChange={(e) => setMultiplier(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
            >
              {RESISTOR_COLORS.filter((c) => c.multiplier !== null).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} (×{c.multiplier})
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {RESISTOR_COLORS.filter((c) => c.multiplier !== null).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} (×${c.multiplier})`}
                  onClick={() => setMultiplier(c.id)}
                  className={`w-5 h-5 rounded border ${
                    multiplier === c.id
                      ? 'ring-2 ring-offset-1 ring-[#075985] border-slate-900'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="res-tol" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {resistorBands === 5 ? 'Band 5 (Tolerance)' : 'Band 4 (Tolerance)'}
            </label>
            <select
              id="res-tol"
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
            >
              {RESISTOR_COLORS.filter((c) => c.tolerancePercent !== null).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} (±{c.tolerancePercent}%)
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {RESISTOR_COLORS.filter((c) => c.tolerancePercent !== null).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} (±${c.tolerancePercent}%)`}
                  onClick={() => setTolerance(c.id)}
                  className={`w-5 h-5 rounded border ${
                    tolerance === c.id
                      ? 'ring-2 ring-offset-1 ring-[#075985] border-slate-900'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
