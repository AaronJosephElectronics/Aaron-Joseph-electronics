import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Download,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import {
  BuildSubsystem,
  PART_ONE_PARTS,
  POWER_SIDE_PARTS,
  filterWiringBySubsystem,
  formatPartOneWiringText,
  formatPowerSidePartsText,
} from '../utils/buildPartsData';
import {
  BLE_NORDIC_UART,
  EXTENDED_FIRMWARE_PINS,
  FIRMWARE_ASSET_URL,
  FIRMWARE_BLE_COMMANDS,
  FIRMWARE_BLE_DEVICE_NAME,
  FIRMWARE_BOOKMARKS,
  FIRMWARE_DOWNLOAD_NAME,
  FIRMWARE_VERSION_LABEL,
  extractFirmwareSlice,
  findFirmwareBookmarkLine,
} from '../utils/firmwareGuideData';
import { useLanguage } from '../context/LanguageContext';

type BuildGuideTab = 'parts' | 'code' | 'ble';

interface HardwareModuleCard {
  id: 'esp32' | 'st7735' | 'keypad-4x4' | 'ky023';
  title: string;
  specs: string;
  pinSummary: string;
  filterTarget: BuildSubsystem;
}

const PART_ONE_HARDWARE_CARDS: HardwareModuleCard[] = [
  {
    id: 'esp32',
    title: 'ESP32-WROOM DevKit V1',
    specs: '30 Pins · Wokwi Model',
    pinSummary: '2×15 Header · 3.3 V GPIO Logic',
    filterTarget: 'all',
  },
  {
    id: 'st7735',
    title: 'ST7735 1.8" SPI TFT',
    specs: '128×160 Color · 8-Pin SPI',
    pinSummary: 'SCK 18 · MOSI 23 · CS 4 · DC 16 · RST 17',
    filterTarget: 'tft',
  },
  {
    id: 'keypad-4x4',
    title: '4×4 Membrane Keypad',
    specs: '16 Keys · 8-Pin Ribbon',
    pinSummary: 'Rows 32/33/21/22 · Cols 13/14/25/26',
    filterTarget: 'keypad',
  },
  {
    id: 'ky023',
    title: 'KY-023 Dual-Axis Joystick',
    specs: '5 Pins · Wire to 3V3',
    pinSummary: 'VRX GPIO34 · VRY GPIO35 · SW GPIO27',
    filterTarget: 'joystick',
  },
];

const SUBSYSTEM_FILTERS: { id: BuildSubsystem; label: string }[] = [
  { id: 'all', label: 'All (6)' },
  { id: 'tft', label: 'ST7735 TFT' },
  { id: 'keypad', label: '4×4 Keypad' },
  { id: 'joystick', label: 'KY-023 Joystick' },
];

export const HowToMakeSection: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<BuildGuideTab>('parts');
  const [subsystem, setSubsystem] = useState<BuildSubsystem>('all');
  const [copiedWiring, setCopiedWiring] = useState(false);
  const [copiedPowerList, setCopiedPowerList] = useState(false);

  // Firmware code state
  const [firmwareCode, setFirmwareCode] = useState<string | null>(null);
  const [loadingCode, setLoadingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [activeBookmarkId, setActiveBookmarkId] = useState<string>(FIRMWARE_BOOKMARKS[0].id);
  const [windowStartLine, setWindowStartLine] = useState(1);
  const [showFullSource, setShowFullSource] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUuid, setCopiedUuid] = useState<string | null>(null);

  const wiringRows = useMemo(() => filterWiringBySubsystem(subsystem), [subsystem]);

  const loadFirmware = async (signal?: AbortSignal) => {
    setLoadingCode(true);
    setCodeError(null);
    try {
      const response = await fetch(FIRMWARE_ASSET_URL, { signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      setFirmwareCode(text);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setCodeError('Could not load the ESP32 firmware source file. Use the download link or retry.');
      }
    } finally {
      setLoadingCode(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'code' || firmwareCode !== null) return;
    let active = true;
    const fetchInitial = async () => {
      setLoadingCode(true);
      setCodeError(null);
      try {
        const response = await fetch(FIRMWARE_ASSET_URL);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const text = await response.text();
        if (active) {
          setFirmwareCode(text);
        }
      } catch {
        if (active) {
          setCodeError('Could not load the ESP32 firmware source file. Use the download link or retry.');
        }
      } finally {
        if (active) {
          setLoadingCode(false);
        }
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, [activeTab, firmwareCode]);

  const totalLines = useMemo(() => {
    if (!firmwareCode) return 0;
    return firmwareCode.split('\n').length;
  }, [firmwareCode]);

  const codeSlice = useMemo(() => {
    if (!firmwareCode) return null;
    if (showFullSource) {
      return {
        startLine: 1,
        endLine: totalLines,
        totalLines,
        snippet: firmwareCode,
      };
    }
    return extractFirmwareSlice(firmwareCode, windowStartLine, 140);
  }, [firmwareCode, showFullSource, totalLines, windowStartLine]);

  const handleBookmarkClick = (bookmarkId: string, marker: string) => {
    setActiveBookmarkId(bookmarkId);
    setShowFullSource(false);
    if (firmwareCode) {
      setWindowStartLine(findFirmwareBookmarkLine(firmwareCode, marker));
    }
  };

  const handleCopyWiring = async () => {
    try {
      await navigator.clipboard.writeText(formatPartOneWiringText());
      setCopiedWiring(true);
      window.setTimeout(() => setCopiedWiring(false), 2000);
    } catch {
      setCopiedWiring(false);
    }
  };

  const handleCopyPowerList = async () => {
    try {
      await navigator.clipboard.writeText(formatPowerSidePartsText());
      setCopiedPowerList(true);
      window.setTimeout(() => setCopiedPowerList(false), 2000);
    } catch {
      setCopiedPowerList(false);
    }
  };

  const handleCopyCode = async () => {
    if (!firmwareCode) return;
    try {
      await navigator.clipboard.writeText(firmwareCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUuid(key);
      window.setTimeout(() => setCopiedUuid(null), 1800);
    } catch {
      setCopiedUuid(null);
    }
  };

  return (
    <section id="how-to-make" className="py-16 lg:py-20 border-b border-slate-200 bg-[#F6F7F9]">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">
              {t.howToMake.kicker}
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance'  }}
            >
              {t.howToMake.heading}
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-lg">{t.howToMake.subtitle}</p>
        </div>

        {/* Top-Level Tab Bar */}
        <div
          role="tablist"
          aria-label="How to Make sections"
          className="inline-flex flex-wrap gap-2 p-1 rounded-xl bg-slate-200/80 border border-slate-300/70 mb-8"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'parts'}
            onClick={() => setActiveTab('parts')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'parts'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            <span>{t.howToMake.tabs.parts}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'code'}
            onClick={() => setActiveTab('code')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'code'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.howToMake.tabs.code}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ble'}
            onClick={() => setActiveTab('ble')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              activeTab === 'ble'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bluetooth className="w-4 h-4" aria-hidden="true" />
            <span>{t.howToMake.tabs.ble}</span>
          </button>
        </div>

        {/* TAB 1: PART 1 PARTS & WIRING */}
        {activeTab === 'parts' && (
          <div className="space-y-6">
            {/* Safety Notice Banner */}
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-amber-950">
                    Part 1 USB-Only Bench Setup Safety
                  </p>
                  <p className="text-xs sm:text-sm text-amber-900 mt-0.5">
                    Unplug USB before connecting or moving wires. Always wire the KY-023 joystick{' '}
                    <span className="font-semibold">+5V pin → 3V3</span> (not 5 V) so analog signals stay
                    safe for ESP32 3.3 V GPIO inputs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyWiring}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedWiring ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedWiring ? 'Wiring Copied' : 'Copy Part 1 List'}</span>
              </button>
            </div>

            {/* Part 1 Core Hardware Modules (Names & Specs) */}
            <div className="space-y-3" data-testid="hardware-modules-gallery">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {t.howToMake.hardwareGalleryTitle}
                </h3>
                <p className="text-xs text-slate-500">{t.howToMake.hardwareGallerySubtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {PART_ONE_HARDWARE_CARDS.map((card, idx) => {
                  const isActive = subsystem === card.filterTarget;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSubsystem(card.filterTarget)}
                      aria-pressed={isActive}
                      data-testid={`hardware-card-${card.id}`}
                      className={`text-left rounded-xl border bg-white p-4 transition-colors flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95D16] ${
                        isActive ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-semibold text-[#D95D16]">
                            0{idx + 1}
                          </span>
                          <span className="text-[11px] text-slate-500">{card.specs}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">
                          {card.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                        {card.pinSummary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Part 1 Bill of Materials */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Part 1 Components
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Core USB-powered desktop &amp; UI bench kit</p>
                  </div>
                  <span className="text-xs text-slate-500">5 items</span>
                </div>

                <ol className="divide-y divide-slate-200">
                  {PART_ONE_PARTS.map((part, index) => (
                    <li key={part.id} className="px-5 py-4 flex items-start gap-3.5">
                      <span className="text-xs font-semibold text-[#D95D16] pt-0.5 shrink-0">
                        0{index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">{part.name}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{part.notes}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600">
                    Ready to flash? Load the ESP32 V14 firmware next.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('code')}
                    className="text-xs font-semibold text-[#D95D16] hover:text-[#B94B0C] whitespace-nowrap shrink-0"
                  >
                    View Firmware Code →
                  </button>
                </div>
              </div>

              {/* Right Column: Filterable ESP32 GPIO Wiring Table */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        ESP32 GPIO Wiring Map
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Matches pins configured inside {FIRMWARE_VERSION_LABEL}</p>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">
                      {wiringRows.length} groups
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter wiring by subsystem">
                    {SUBSYSTEM_FILTERS.map((filter) => (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => setSubsystem(filter.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                          subsystem === filter.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-200">
                  {wiringRows.map((row) => (
                    <div key={row.id} className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <h4 className="text-sm font-semibold text-slate-900">{row.partLabel}</h4>
                        <span className="text-xs text-slate-600">{row.connectionsText}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                        {row.pins.map((pin) => (
                          <div
                            key={`${row.id}-${pin.signal}`}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600">{pin.signal}</span>
                            <span className="text-xs font-semibold text-slate-900">
                              {pin.gpio}
                            </span>
                          </div>
                        ))}
                      </div>

                      {row.caution && (
                        <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                          {row.caution}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Power-Side Parts List */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Power-Side Parts List
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prototype input, regulation, divider, relay, and physical cutoff components
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-500">8 items</span>
                  <button
                    type="button"
                    onClick={handleCopyPowerList}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                  >
                    {copiedPowerList ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPowerList ? 'Power List Copied' : 'Copy Power List'}</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5 w-12">#</th>
                      <th className="py-3 px-5 sm:w-[38%]">Part</th>
                      <th className="py-3 px-5">What it was for</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                    {POWER_SIDE_PARTS.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={item.disconnectedWarning ? 'bg-amber-50/70' : 'bg-white'}
                      >
                        <td className="py-3.5 px-5 text-xs font-semibold text-[#D95D16] align-top">
                          0{idx + 1}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-900 align-top">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{item.part}</span>
                            {item.disconnectedWarning && (
                              <span className="text-[11px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded">
                                Leave disconnected
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className={`py-3.5 px-5 leading-relaxed align-top ${
                            item.disconnectedWarning ? 'text-amber-950 font-medium' : 'text-slate-600'
                          }`}
                        >
                          {item.purpose}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ESP32 FIRMWARE CODE */}
        {activeTab === 'code' && (
          <div className="rounded-xl border border-slate-800 bg-[#111318] text-slate-100 overflow-hidden">
            {/* Code Header Bar */}
            <div className="px-5 py-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <Cpu className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {FIRMWARE_VERSION_LABEL} — Single-File ESP32 Firmware
                  </h3>
                  {totalLines > 0 && (
                    <span className="text-xs text-slate-400">
                      {totalLines.toLocaleString()} lines · C++ / Arduino
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Includes ST7735 driver, Aaron Joseph Electronics boot logo, 22 apps, ADC sensing, BLE UART, and Port City.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  disabled={!firmwareCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#1C212C] hover:bg-slate-700 disabled:opacity-50 border border-slate-700 rounded-lg transition-colors"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied Full Code' : 'Copy Full Code'}</span>
                </button>

                <a
                  href={FIRMWARE_ASSET_URL}
                  download={FIRMWARE_DOWNLOAD_NAME}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#D95D16] hover:bg-[#B94B0C] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download .cpp</span>
                </a>
              </div>
            </div>

            {/* Section Bookmark Navigation */}
            <div className="px-5 py-3 bg-[#151820] border-b border-slate-800 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">
                  Jump to section:
                </span>
                {FIRMWARE_BOOKMARKS.map((bookmark) => (
                  <button
                    key={bookmark.id}
                    type="button"
                    onClick={() => handleBookmarkClick(bookmark.id, bookmark.marker)}
                    className={`px-2.5 py-1 text-xs rounded border transition-colors ${
                      !showFullSource && activeBookmarkId === bookmark.id
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/50'
                        : 'bg-[#1B1F2A] text-slate-300 border-slate-700/80 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {bookmark.label}
                  </button>
                ))}
              </div>

              {/* Active section note + Pagination controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
                <p>
                  {
                    FIRMWARE_BOOKMARKS.find((b) => b.id === activeBookmarkId)?.summary
                  }
                </p>

                {firmwareCode && codeSlice && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-300">
                      Lines {codeSlice.startLine}–{codeSlice.endLine} / {codeSlice.totalLines}
                    </span>
                    {!showFullSource && (
                      <>
                        <button
                          type="button"
                          onClick={() => setWindowStartLine((prev) => Math.max(1, prev - 140))}
                          disabled={windowStartLine <= 1}
                          aria-label="Previous 140 firmware lines"
                          className="p-1.5 rounded border border-slate-700 hover:bg-slate-800 disabled:opacity-40 text-slate-200"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowStartLine((prev) => Math.min(Math.max(1, totalLines - 139), prev + 140))
                          }
                          disabled={codeSlice.endLine >= totalLines}
                          aria-label="Next 140 firmware lines"
                          className="p-1.5 rounded border border-slate-700 hover:bg-slate-800 disabled:opacity-40 text-slate-200"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowFullSource((prev) => !prev)}
                      className="px-2.5 py-1 rounded border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px]"
                    >
                      {showFullSource ? 'Paged View' : 'Show Full File'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Firmware Source Body */}
            <div className="p-0">
              {loadingCode && (
                <div className="p-10 text-center text-sm text-slate-400">
                  Loading {FIRMWARE_VERSION_LABEL} C++ source...
                </div>
              )}

              {codeError && (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-rose-300">{codeError}</p>
                  <button
                    type="button"
                    onClick={() => void loadFirmware()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Loading Firmware</span>
                  </button>
                </div>
              )}

              {!loadingCode && !codeError && codeSlice && (
                <div className="max-h-[500px] overflow-auto bg-[#0D1017] p-4 sm:p-5">
                  <pre className="text-xs leading-relaxed font-mono text-slate-200 whitespace-pre">
                    <code>{codeSlice.snippet}</code>
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BLE & PINOUT REFERENCE */}
        {activeTab === 'ble' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Nordic UART BLE Details & Commands */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  BLE Nordic UART Service ({FIRMWARE_BLE_DEVICE_NAME})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Phone / Web Bluetooth commands terminated by newline (<span>\n</span>)
                </p>
              </div>

              <div className="p-5 border-b border-slate-200 bg-slate-50 space-y-2.5">
                {[
                  { key: 'svc', label: 'Service UUID', value: BLE_NORDIC_UART.serviceUuid },
                  { key: 'rx', label: 'RX Write UUID', value: BLE_NORDIC_UART.rxCharacteristicUuid },
                  { key: 'tx', label: 'TX Notify UUID', value: BLE_NORDIC_UART.txCharacteristicUuid },
                ].map((entry) => (
                  <div
                    key={entry.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5"
                  >
                    <span className="text-xs font-medium text-slate-600">{entry.label}</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <code className="text-xs font-mono text-slate-900 truncate">{entry.value}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(entry.key, entry.value)}
                        aria-label={`Copy ${entry.label}`}
                        className="p-1 text-slate-500 hover:text-slate-900 shrink-0"
                      >
                        {copiedUuid === entry.key ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-slate-200">
                {FIRMWARE_BLE_COMMANDS.map((item) => (
                  <div key={item.command} className="p-4 sm:px-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                      <code className="text-xs font-mono font-semibold text-[#D95D16]">{item.command}</code>
                      <span className="text-[11px] text-slate-500">{item.responseExample}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.purpose}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Extended Firmware GPIOs + Flash Notes */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">
                    Additional V14 Firmware Pins
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sensing &amp; relay pins used beyond the Part 1 USB-only setup
                  </p>
                </div>

                <div className="divide-y divide-slate-200">
                  {EXTENDED_FIRMWARE_PINS.map((pin) => (
                    <div key={pin.gpio} className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-slate-900">{pin.subsystem}</span>
                        <span className="text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                          {pin.gpio} · {pin.signal}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{pin.notes}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Arduino IDE / Flashing Summary
                </h3>
                <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
                  <li>
                    <strong className="text-slate-900">Board target:</strong> ESP32 Dev Module (classic ESP32 with ADC1,
                    SPI, BLE, and NVS <code className="font-mono">Preferences</code>).
                  </li>
                  <li>
                    <strong className="text-slate-900">Libraries:</strong> Built into Arduino-ESP32 core (
                    <code className="font-mono">SPI.h</code>, <code className="font-mono">Preferences.h</code>,{' '}
                    <code className="font-mono">BLEDevice.h</code>, <code className="font-mono">esp_adc_cal.h</code>).
                  </li>
                  <li>
                    <strong className="text-slate-900">Startup note:</strong> Leave the joystick centered during the
                    first 100 ms after reset so <code className="font-mono">setup()</code> records resting{' '}
                    <code className="font-mono">centerX / centerY</code>.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
