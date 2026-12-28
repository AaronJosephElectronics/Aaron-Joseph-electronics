import React, { useState } from 'react';
import { CheckCircle2, Search, Usb, AlertTriangle } from 'lucide-react';
import {
  inspectAuthorizedUsbDevices,
  UsbConnectionDiagnostics,
} from '../utils/webUsbSerial';
import { UsbApiMode } from '../context/SerialHubContext';

interface UsbTroublePanelProps {
  webUsbSupported: boolean;
  webSerialSupported: boolean;
  usbApiMode: UsbApiMode;
  onChangeUsbApiMode: (mode: UsbApiMode) => void;
  onScanAllUsb?: () => void;
  scanAllLabel?: string;
  disabled?: boolean;
  compact?: boolean;
  defaultOpen?: boolean;
}

export const UsbTroublePanel: React.FC<UsbTroublePanelProps> = ({
  webUsbSupported,
  webSerialSupported,
  usbApiMode,
  onChangeUsbApiMode,
  onScanAllUsb,
  scanAllLabel = 'Show All USB Devices',
  disabled = false,
  compact = false,
  defaultOpen = false,
}) => {
  const [diag, setDiag] = useState<UsbConnectionDiagnostics | null>(null);
  const [checking, setChecking] = useState(false);

  const handleRunDiagnostics = async () => {
    setChecking(true);
    try {
      const result = await inspectAuthorizedUsbDevices();
      setDiag(result);
    } finally {
      setChecking(false);
    }
  };

  const innerContent = (
    <div className="space-y-2.5 text-xs text-slate-700">
      <div className="flex flex-wrap items-center gap-2">
        {webUsbSupported && webSerialSupported && (
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-300">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChangeUsbApiMode('webusb')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                usbApiMode === 'webusb'
                  ? 'bg-white text-[#075985] shadow-2xs'
                  : 'text-slate-600 hover:text-[#1F2328]'
              }`}
            >
              WebUSB OTG
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChangeUsbApiMode('serial')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                usbApiMode === 'serial'
                  ? 'bg-white text-[#075985] shadow-2xs'
                  : 'text-slate-600 hover:text-[#1F2328]'
              }`}
            >
              Web Serial
            </button>
          </div>
        )}

        {onScanAllUsb && webUsbSupported && (
          <button
            type="button"
            disabled={disabled}
            onClick={onScanAllUsb}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-md transition-colors"
          >
            <Usb className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{scanAllLabel}</span>
          </button>
        )}

        <button
          type="button"
          disabled={checking}
          onClick={() => void handleRunDiagnostics()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#1F2328] bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors"
        >
          <Search className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
          <span>{checking ? 'Checking...' : 'Check Chrome USB'}</span>
        </button>
      </div>

      {diag && (
        <div
          className={`rounded-lg border p-2.5 space-y-1.5 text-[11px] leading-relaxed ${
            diag.inIframe || !diag.isSecureContext || (!diag.hasWebUsb && !diag.hasWebSerial)
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : diag.authorizedUsbDevices.length > 0 || diag.authorizedSerialPorts.length > 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-start gap-1.5 font-semibold">
            {diag.inIframe || !diag.isSecureContext ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#075985] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{diag.summary}</span>
          </div>
          <div className="font-mono text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
            <span>HTTPS: {diag.isSecureContext ? 'OK' : 'NO'}</span>
            <span>Frame: {diag.inIframe ? 'PREVIEW (BLOCKED)' : 'OK'}</span>
            <span>WebUSB: {diag.hasWebUsb ? 'YES' : 'NO'}</span>
            <span>WebSerial: {diag.hasWebSerial ? 'YES' : 'NO'}</span>
          </div>
          {diag.authorizedUsbDevices.length > 0 && (
            <p className="font-mono text-[10px] text-emerald-900">
              WebUSB remembered:{' '}
              {diag.authorizedUsbDevices
                .map((d) => `${d.name} (${d.vendorId}:${d.productId})`)
                .join(', ')}
            </p>
          )}
          {diag.authorizedSerialPorts.length > 0 && (
            <p className="font-mono text-[10px] text-emerald-900">
              Serial ports remembered:{' '}
              {diag.authorizedSerialPorts
                .map((p) => `${p.vendorId}:${p.productId}`)
                .join(', ')}
            </p>
          )}
        </div>
      )}

      <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 leading-relaxed">
        <li>
          <strong className="text-[#1F2328]">Use a DATA USB cable</strong> — many charging cables have no data wires so Chrome shows an empty list.
        </li>
        <li>
          <strong className="text-[#1F2328]">On Android:</strong> turn <strong>OTG</strong> ON in phone Settings, allow USB access, and force-stop other apps (Serial USB Terminal / ArduinoDroid).
        </li>
        <li>
          <strong className="text-[#1F2328]">On PC / Laptop:</strong> install the <strong>CP2102</strong> or <strong>CH340</strong> driver for Web Serial, or switch between <strong>Web Serial</strong> and <strong>WebUSB OTG</strong> above. Always use the live HTTPS site (not a preview frame).
        </li>
      </ol>
    </div>
  );

  if (!compact) {
    return (
      <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3 space-y-2">
        <p className="text-xs font-bold text-[#1F2328]">
          ESP32 not showing in Chrome?
        </p>
        {innerContent}
      </div>
    );
  }

  return (
    <details
      open={defaultOpen}
      className="rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs"
    >
      <summary className="px-3 py-2 font-semibold text-[#1F2328] cursor-pointer select-none">
        ESP32 not showing in Chrome? (Fix USB detection)
      </summary>
      <div className="px-3 pb-3 pt-2 border-t border-slate-200">{innerContent}</div>
    </details>
  );
};
