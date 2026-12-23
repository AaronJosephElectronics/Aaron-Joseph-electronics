import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Search } from 'lucide-react';
import { ARDUINO_I2C_SCANNER_SKETCH, I2C_DEVICES, I2cDeviceInfo } from '../utils/componentFinderData';

type I2cFilter = 'All' | I2cDeviceInfo['category'];

const CATEGORIES: I2cFilter[] = [
  'All',
  'Display',
  'Environment',
  'Motion & Distance',
  'ADC & Power',
  'GPIO, Clock & Memory',
];

export const I2cFinderPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<I2cFilter>('All');
  const [copiedSketch, setCopiedSketch] = useState(false);

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return I2C_DEVICES.filter((dev) => {
      if (category !== 'All' && dev.category !== category) return false;
      if (!q) return true;
      const haystack = [
        dev.name,
        dev.defaultAddress,
        ...dev.alternateAddresses,
        dev.category,
        dev.notes,
        dev.pinsHint,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, category]);

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(ARDUINO_I2C_SCANNER_SKETCH);
      setCopiedSketch(true);
      window.setTimeout(() => setCopiedSketch(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-900">I²C Address &amp; Sensor Finder</h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Look up any I²C hex address (like <code className="font-mono">0x3C</code>, <code className="font-mono">0x76</code>, <code className="font-mono">0x27</code>) or search by module name to see pins, voltage safety, and address conflicts.
          </p>
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 0x3C, BME280, OLED, LCD..."
            aria-label="Search I2C address or module"
            className="w-full h-10 pl-9 pr-3 text-xs rounded-lg border border-slate-300 bg-[#F6F7F9] text-slate-900"
          />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-[#075985] text-white border-[#075985]'
                : 'bg-[#F6F7F9] text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            {cat}
          </button>
        ))}

        <div className="ml-auto flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
          <span>Quick Hex:</span>
          {['0x3C', '0x76', '0x27', '0x68', '0x48'].map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                setCategory('All');
                setQuery(hex);
              }}
              className="px-2 py-0.5 font-mono rounded bg-slate-100 hover:bg-[#F0F9FF] text-[#075985] border border-slate-200"
            >
              {hex}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Matching I2C Devices */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredDevices.map((dev) => (
            <div
              key={dev.id}
              className="p-4 rounded-xl bg-[#F6F7F9] border border-slate-200 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">{dev.name}</h4>
                  <span className="px-2 py-0.5 rounded bg-[#075985] text-white font-mono text-xs font-bold shrink-0">
                    {dev.defaultAddress}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-slate-600 font-mono">
                    Alt: {dev.alternateAddresses.join(', ')}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span
                    className={`font-semibold ${
                      dev.voltage.includes('3.3V only')
                        ? 'text-amber-700'
                        : dev.voltage.includes('5V (')
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {dev.voltage}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-snug">{dev.pinsHint}</p>
                <p className="text-xs text-slate-500 leading-snug">{dev.notes}</p>
              </div>

              {dev.conflictWarning && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{dev.conflictWarning}</span>
                </div>
              )}
            </div>
          ))}

          {filteredDevices.length === 0 && (
            <div className="sm:col-span-2 p-6 rounded-xl bg-[#F6F7F9] border border-slate-200 text-xs text-slate-600">
              No I²C device matched <strong>{query}</strong>. Upload the scanner sketch on the right to see every connected address in Serial Monitor.
            </div>
          )}
        </div>

        {/* Copyable ESP32 / Arduino I2C Scanner Sketch */}
        <div className="lg:col-span-4 rounded-xl bg-[#111318] border border-slate-800 p-4 text-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-white">ESP32 / Arduino I²C Scanner</p>
              <p className="text-[11px] text-slate-400">ESP32: GPIO21 SDA · GPIO22 SCL</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopySketch()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#075985] hover:bg-[#0C4A6E] text-white text-xs font-semibold shrink-0"
            >
              {copiedSketch ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSketch ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <pre className="p-3 rounded-lg bg-[#05070A] border border-slate-800 text-[11px] font-mono text-sky-100 overflow-x-auto leading-relaxed">
            {ARDUINO_I2C_SCANNER_SKETCH}
          </pre>
        </div>
      </div>
    </div>
  );
};
