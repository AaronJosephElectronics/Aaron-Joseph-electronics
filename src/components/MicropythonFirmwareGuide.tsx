import React from 'react';
import { ExternalLink, Info } from 'lucide-react';

interface MicropythonFirmwareGuideProps {
  selectedOffset: string;
  onSelectOffset: (offsetHex: string) => void;
  compact?: boolean;
}

const OFFICIAL_MICROPYTHON_BUILDS = [
  {
    id: 'esp32',
    label: 'ESP32 / NodeMCU-32S',
    offset: '0x1000',
    url: 'https://micropython.org/download/ESP32_GENERIC/',
  },
  {
    id: 'esp32s3',
    label: 'ESP32-S3 DevKitC',
    offset: '0x0',
    url: 'https://micropython.org/download/ESP32_GENERIC_S3/',
  },
  {
    id: 'esp32c3',
    label: 'ESP32-C3 SuperMini / DevKit',
    offset: '0x0',
    url: 'https://micropython.org/download/ESP32_GENERIC_C3/',
  },
] as const;

export const MicropythonFirmwareGuide: React.FC<MicropythonFirmwareGuideProps> = ({
  selectedOffset,
  onSelectOffset,
  compact = false,
}) => {
  return (
    <div
      className={`rounded-xl border border-sky-200 bg-[#F0F9FF] text-slate-800 ${
        compact ? 'p-3 space-y-2' : 'p-4 space-y-2.5'
      }`}
    >
      <div className="flex items-start gap-2">
        <Info className="w-4 h-4 text-[#075985] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-bold text-[#075985]">
            Only have an .ino file? Two ways to upload:
          </p>
          <p className="text-slate-700">
            <strong>1. Direct Upload from Browser (1-time setup):</strong> Download the official
            free <strong>MicroPython .bin</strong> below and flash it once here. After that, your
            <code className="mx-1 rounded bg-white px-1 border border-sky-200">.ino</code> sketches
            convert and upload directly over USB OTG or Wi-Fi OTA with no extra tools.
          </p>
          <p className="text-slate-700">
            <strong>2. Native Arduino C++:</strong> In Arduino IDE, use{' '}
            <strong>Sketch → Export Compiled Binary</strong> to generate a{' '}
            <code className="rounded bg-white px-1 border border-sky-200">.bin</code> file, or tap{' '}
            <strong>Save .ino</strong> and upload directly in ArduinoDroid / Arduino IDE.
          </p>
          <p className="text-slate-700">
            <strong>Tip after switching from Arduino:</strong> Check{' '}
            <strong>Erase entire flash</strong> once when flashing MicroPython so old Arduino
            partitions don&apos;t block boot, then tap the board&apos;s <strong>EN/RST</strong>{' '}
            button once after flashing finishes.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
        {OFFICIAL_MICROPYTHON_BUILDS.map((board) => {
          const isOffsetActive = selectedOffset.toLowerCase() === board.offset.toLowerCase();
          return (
            <div
              key={board.id}
              className="rounded-lg bg-white border border-sky-200/90 p-2.5 flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-xs font-bold text-[#1F2328]">{board.label}</p>
                <button
                  type="button"
                  onClick={() => onSelectOffset(board.offset)}
                  className={`mt-1 text-[11px] font-mono font-semibold underline-offset-2 ${
                    isOffsetActive
                      ? 'text-emerald-700'
                      : 'text-[#075985] hover:underline'
                  }`}
                >
                  {isOffsetActive
                    ? `Offset set: ${board.offset}`
                    : `Use offset ${board.offset}`}
                </button>
              </div>
              <a
                href={board.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-md bg-[#075985] hover:bg-[#0C4A6E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>Get .bin</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
};
