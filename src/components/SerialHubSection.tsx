import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  Check,
  Copy,
  Download,
  Plug,
  RotateCcw,
  Send,
  Terminal,
  Trash2,
  Usb,
  Wifi,
} from 'lucide-react';
import { HubTransport, LineEnding, useSerialHub } from '../context/SerialHubContext';
import { SerialGraphPlotter } from './SerialGraphPlotter';

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
const QUICK_COMMANDS = ['PING', 'STATUS', 'ON', 'OFF', 'HELP'];

export const SerialHubSection: React.FC = () => {
  const {
    activeTransport,
    setActiveTransport,
    usbSupported,
    webSerialSupported,
    webUsbSupported,
    usbApiMode,
    setUsbApiMode,
    usbConnected,
    usbBaud,
    setUsbBaud,
    usbStatus,
    connectUsb,
    disconnectUsb,
    resetUsbBoard,
    bleSupported,
    bleConnected,
    bleDeviceName,
    bleStatus,
    connectBle,
    disconnectBle,
    wifiConnected,
    wifiUrl,
    setWifiUrl,
    wifiMode,
    setWifiMode,
    wifiStatus,
    connectWifi,
    disconnectWifi,
    anyConnected,
    connectedLabel,
    logs,
    clearLogs,
    sendMessage,
  } = useSerialHub();

  const [txInput, setTxInput] = useState('');
  const [lineEnding, setLineEnding] = useState<LineEnding>('\n');
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedLog, setCopiedLog] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState<'monitor' | 'plotter'>('monitor');
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoScroll && logs.length > 0 && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleSend = async (e?: React.FormEvent, overrideMsg?: string) => {
    if (e) e.preventDefault();
    const msg = (overrideMsg ?? txInput).trim();
    if (!msg) return;
    await sendMessage(msg, lineEnding);
    if (overrideMsg === undefined) setTxInput('');
  };

  const formatLogText = () =>
    logs
      .map((entry) => {
        const ts = showTimestamps ? `[${entry.time}] ` : '';
        return `${ts}[${entry.transport.toUpperCase()} ${entry.direction.toUpperCase()}] ${entry.text}`;
      })
      .join('\n');

  const handleCopyLog = async () => {
    const text = formatLogText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLog(true);
      setTimeout(() => setCopiedLog(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadLog = () => {
    const text = formatLogText();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `serial-monitor-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: HubTransport; label: string; connected: boolean; icon: React.ReactNode }> = [
    {
      id: 'usb',
      label: 'USB Serial Hub',
      connected: usbConnected,
      icon: <Usb className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'ble',
      label: 'BLE Serial Hub',
      connected: bleConnected,
      icon: <Bluetooth className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'wifi',
      label: 'Wi-Fi Serial Hub',
      connected: wifiConnected,
      icon: <Wifi className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  return (
    <section id="hubs" className="py-16 lg:py-20 bg-breadboard-grid border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              USB, BLE &amp; Wi-Fi <strong className="font-bold">Serial Hubs</strong>
            </h2>
            <p className="text-base text-slate-600 mt-2 max-w-2xl">
              Connect Arduino, ESP32, ESP8266, or Raspberry Pi Pico boards directly from your browser and inspect messages in one shared Serial Monitor.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-medium shrink-0 ${
              anyConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            <Plug className="w-4 h-4" aria-hidden="true" />
            <span>{connectedLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Connection Hub Switcher */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50">
              {tabs.map((tab) => {
                const active = activeTransport === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTransport(tab.id)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 py-3.5 text-xs font-semibold border-b-2 transition-colors ${
                      active
                        ? 'bg-white text-[#075985] border-[#075985]'
                        : 'text-slate-600 border-transparent hover:text-[#1F2328] hover:bg-slate-100'
                    }`}
                  >
                    {tab.icon}
                    <span className="truncate">{tab.id.toUpperCase()} Hub</span>
                    {tab.connected && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-label="Connected" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-6 space-y-5">
              {activeTransport === 'usb' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#1F2328]">USB Serial Hub</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Talk over a USB or Android OTG data cable using Web Serial on desktop or WebUSB on Android Chrome (CP210x, CH340/CH341, FTDI, and CDC boards).
                    </p>
                  </div>

                  {webSerialSupported && webUsbSupported && (
                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        USB Connection Mode
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setUsbApiMode('webusb')}
                          disabled={usbConnected}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                            usbApiMode === 'webusb'
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          WebUSB OTG
                        </button>
                        <button
                          type="button"
                          onClick={() => setUsbApiMode('serial')}
                          disabled={usbConnected}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                            usbApiMode === 'serial'
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          Web Serial
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="usb-baud-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Baud Rate
                    </label>
                    <select
                      id="usb-baud-select"
                      value={usbBaud}
                      onChange={(e) => setUsbBaud(Number(e.target.value))}
                      disabled={usbConnected}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1F2328] disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                    >
                      {BAUD_RATES.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate} baud
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {!usbConnected ? (
                      <button
                        type="button"
                        onClick={() => void connectUsb({ filterMode: 'serial-chips' })}
                        disabled={!usbSupported}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <Usb className="w-4 h-4" aria-hidden="true" />
                        <span>Connect USB Device</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void resetUsbBoard()}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/30 rounded-lg transition-colors"
                          title="Pulse ESP32 EN pin to restart sketch"
                        >
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                          <span>Reset (EN)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void disconnectUsb()}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1F2328] hover:bg-slate-700 rounded-lg transition-colors"
                        >
                          <span>Disconnect USB</span>
                        </button>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                    {usbStatus}
                  </p>

                  {!usbConnected && (
                    <details className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg">
                      <summary className="px-3 py-2 font-semibold text-[#1F2328] cursor-pointer select-none">
                        ESP32 not showing up?
                      </summary>
                      <div className="px-3 pb-3 pt-1 space-y-2 border-t border-slate-200">
                        <ol className="list-decimal list-inside space-y-1">
                          <li>Force stop your other Serial Monitor app and tap Clear defaults so Android releases the ESP32.</li>
                          <li>Unplug and replug the OTG cable, then allow USB access if Android asks.</li>
                          <li>
                            Try scanning{' '}
                            <button
                              type="button"
                              onClick={() => void connectUsb({ filterMode: 'all' })}
                              disabled={!webUsbSupported}
                              className="text-[#075985] font-semibold underline disabled:opacity-50"
                            >
                              all unfiltered USB devices
                            </button>
                            {webSerialSupported && webUsbSupported ? ' or switch between WebUSB OTG and Web Serial above.' : '.'}
                          </li>
                          <li>If it is still missing, open <code className="bg-white px-1 py-0.5 rounded border border-slate-200">chrome://usb-internals</code> → Devices to check whether Chrome itself sees the board.</li>
                        </ol>
                      </div>
                    </details>
                  )}
                </div>
              )}

              {activeTransport === 'ble' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#1F2328]">BLE Serial Hub</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Connect wirelessly to ESP32 or nRF52 boards running the Nordic UART Service (NUS).
                    </p>
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                    <p>
                      <strong className="text-[#1F2328]">Service UUID:</strong> 6E400001-B5A3-F393-E0A9-E50E24DCCA9E
                    </p>
                    {bleDeviceName && (
                      <p>
                        <strong className="text-[#1F2328]">Device:</strong> {bleDeviceName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {!bleConnected ? (
                      <button
                        type="button"
                        onClick={() => void connectBle()}
                        disabled={!bleSupported}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <Bluetooth className="w-4 h-4" aria-hidden="true" />
                        <span>Pair BLE Device</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void disconnectBle()}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1F2328] hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <span>Disconnect BLE</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                    {bleStatus}
                  </p>
                </div>
              )}

              {activeTransport === 'wifi' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#1F2328]">Wi-Fi Serial Hub</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Send and receive commands over your local Wi-Fi network using WebSocket or HTTP POST.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWifiMode('ws');
                        if (wifiUrl.startsWith('http')) setWifiUrl('ws://192.168.4.1:81/');
                      }}
                      disabled={wifiConnected}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        wifiMode === 'ws'
                          ? 'bg-[#1F2328] text-white border-[#1F2328]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      WebSocket (ws://)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWifiMode('http');
                        if (wifiUrl.startsWith('ws')) setWifiUrl('http://192.168.4.1/cmd');
                      }}
                      disabled={wifiConnected}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        wifiMode === 'http'
                          ? 'bg-[#1F2328] text-white border-[#1F2328]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      HTTP POST
                    </button>
                  </div>

                  <div>
                    <label htmlFor="wifi-url-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Board Endpoint URL
                    </label>
                    <input
                      id="wifi-url-input"
                      type="url"
                      value={wifiUrl}
                      onChange={(e) => setWifiUrl(e.target.value)}
                      disabled={wifiConnected}
                      placeholder={wifiMode === 'ws' ? 'ws://192.168.4.1:81/' : 'http://192.168.4.1/cmd'}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1F2328] disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {!wifiConnected ? (
                      <button
                        type="button"
                        onClick={() => void connectWifi()}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
                      >
                        <Wifi className="w-4 h-4" aria-hidden="true" />
                        <span>{wifiMode === 'ws' ? 'Connect WebSocket' : 'Save HTTP Endpoint'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={disconnectWifi}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1F2328] hover:bg-slate-700 rounded-lg transition-colors"
                      >
                        <span>Disconnect Wi-Fi</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                    {wifiStatus}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
                Tip: Open the <a href="#codes" className="text-[#075985] font-semibold hover:underline">Example Codes</a> section for ready-to-flash USB, BLE, and Wi-Fi sketches.
              </div>
            </div>
          </div>

          {/* Right: Shared Serial Monitor & Live Graph Plotter */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg" role="tablist" aria-label="Serial output view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightPanelTab === 'monitor'}
                  onClick={() => setRightPanelTab('monitor')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    rightPanelTab === 'monitor'
                      ? 'bg-white text-[#1F2328] shadow-xs'
                      : 'text-slate-600 hover:text-[#1F2328]'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                  <span>Monitor</span>
                  <span className="text-[11px] font-normal text-slate-500">({logs.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightPanelTab === 'plotter'}
                  onClick={() => setRightPanelTab('plotter')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    rightPanelTab === 'plotter'
                      ? 'bg-white text-[#1F2328] shadow-xs'
                      : 'text-slate-600 hover:text-[#1F2328]'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                  <span>Graph Plotter</span>
                </button>
              </div>

              {rightPanelTab === 'monitor' && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showTimestamps}
                      onChange={(e) => setShowTimestamps(e.target.checked)}
                      className="rounded border-slate-300 text-[#075985] focus:ring-[#075985]"
                    />
                    <span>Time</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoScroll}
                      onChange={(e) => setAutoScroll(e.target.checked)}
                      className="rounded border-slate-300 text-[#075985] focus:ring-[#075985]"
                    />
                    <span>Auto-scroll</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleCopyLog()}
                    disabled={logs.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded-md"
                  >
                    {copiedLog ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLog ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadLog}
                    disabled={logs.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save .txt</span>
                  </button>

                  <button
                    type="button"
                    onClick={clearLogs}
                    disabled={logs.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              )}
            </div>

            {rightPanelTab === 'plotter' ? (
              <SerialGraphPlotter logs={logs} />
            ) : (
              <div
                ref={logContainerRef}
                className="h-[290px] overflow-y-auto bg-[#1F2328] text-slate-100 p-4 text-xs leading-relaxed space-y-1 font-mono"
              >
                {logs.length === 0 ? (
                  <p className="text-slate-400 font-sans">
                    No messages yet. Connect a board using USB, BLE, or Wi-Fi on the left, then send a command or switch to Graph Plotter to chart numeric sensor data.
                  </p>
                ) : (
                  logs.map((entry) => {
                    const dirColor =
                      entry.direction === 'tx'
                        ? 'text-sky-300'
                        : entry.direction === 'rx'
                          ? 'text-emerald-300'
                          : 'text-amber-300';
                    return (
                      <div key={entry.id} className="break-words whitespace-pre-wrap">
                        {showTimestamps && <span className="text-slate-500 mr-2">{entry.time}</span>}
                        <span className={`font-semibold mr-2 ${dirColor}`}>
                          [{entry.transport.toUpperCase()} {entry.direction.toUpperCase()}]
                        </span>
                        <span>{entry.text}</span>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Quick commands + TX input */}
            <div className="p-4 bg-white border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 mr-1">Quick send:</span>
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => void handleSend(undefined, cmd)}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => void handleSend(e)} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={txInput}
                  onChange={(e) => setTxInput(e.target.value)}
                  placeholder="Type a command to send to your microcontroller..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
                />

                <select
                  aria-label="Line ending"
                  value={lineEnding}
                  onChange={(e) => setLineEnding(e.target.value as LineEnding)}
                  className="px-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg text-slate-700"
                >
                  <option value={'\n'}>NL (\n)</option>
                  <option value={'\r\n'}>CRLF (\r\n)</option>
                  <option value={''}>No ending</option>
                </select>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
