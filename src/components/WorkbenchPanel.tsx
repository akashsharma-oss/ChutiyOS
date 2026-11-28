import React, { useEffect, useState } from 'react';
import { Check, Copy, Cpu, HardDrive, MemoryStick, PhoneIncoming, RotateCcw, Terminal, Trash2 } from 'lucide-react';
import { AppId, CpuGovernor, KernelLogEntry, OsProcess } from '../types/os';
import { CPP_SOURCE_FILES } from '../data/cppSources';
import { MAX_CPU_MHZ, TOTAL_RAM_MB, TOTAL_STORAGE_MB } from '../data/initialOsData';

interface WorkbenchPanelProps {
  activeApp: AppId | null;
  processes: OsProcess[];
  usedRamMb: number;
  usedStorageMb: number;
  cpuLoadPct: number;
  governor: CpuGovernor;
  logs: KernelLogEntry[];
  onTriggerIncomingCall: () => void;
  onChangeGovernor: (gov: CpuGovernor) => void;
  onReboot: () => void;
  onDropCache: () => void;
}

export const WorkbenchPanel: React.FC<WorkbenchPanelProps> = ({
  activeApp,
  processes,
  usedRamMb,
  usedStorageMb,
  cpuLoadPct,
  governor,
  logs,
  onTriggerIncomingCall,
  onChangeGovernor,
  onReboot,
  onDropCache,
}) => {
  const [activeTab, setActiveTab] = useState<'telemetry' | 'cpp'>('telemetry');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('src/main.cpp');
  const [copied, setCopied] = useState(false);

  // Sync highlighted C++ file whenever the user opens a native app inside the phone
  useEffect(() => {
    if (!activeApp) return;
    const match = CPP_SOURCE_FILES.find((f) => f.appId === activeApp);
    if (match) {
      setSelectedFilePath(match.path);
    }
  }, [activeApp]);

  const currentFile =
    CPP_SOURCE_FILES.find((f) => f.path === selectedFilePath) || CPP_SOURCE_FILES[0];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const freeRamMb = TOTAL_RAM_MB - usedRamMb;
  const freeStorageMb = TOTAL_STORAGE_MB - usedStorageMb;
  const ramPct = Math.min(100, (usedRamMb / TOTAL_RAM_MB) * 100);
  const storagePct = Math.min(100, (usedStorageMb / TOTAL_STORAGE_MB) * 100);
  const activeMhz = governor === 'powersave' ? 600 : governor === 'balanced' ? 920 : MAX_CPU_MHZ;

  return (
    <div className="flex flex-col gap-5">
      {/* Live Hardware Telemetry Strip (4-column KPI row) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#121620] border border-white/10 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Memory</span>
            <MemoryStick className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-lg font-display font-semibold text-white tabular-nums">
            {usedRamMb.toFixed(0)} <span className="text-xs font-normal text-slate-400">/ 1024 MB</span>
          </div>
          <div className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
            {freeRamMb.toFixed(0)} MB free
          </div>
        </div>

        <div className="bg-[#121620] border border-white/10 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Flash Storage</span>
            <HardDrive className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="mt-1.5 text-lg font-display font-semibold text-white tabular-nums">
            {usedStorageMb.toFixed(0)} <span className="text-xs font-normal text-slate-400">/ 4096 MB</span>
          </div>
          <div className="text-[11px] text-sky-400 mt-0.5 tabular-nums">
            {(freeStorageMb / 1024).toFixed(2)} GB free
          </div>
        </div>

        <div className="bg-[#121620] border border-white/10 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Processor</span>
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-1.5 text-lg font-display font-semibold text-white tabular-nums">
            {(activeMhz / 1000).toFixed(2)} <span className="text-xs font-normal text-slate-400">GHz</span>
          </div>
          <div className="text-[11px] text-amber-300 mt-0.5 tabular-nums">
            {cpuLoadPct.toFixed(1)}% active load
          </div>
        </div>

        <div className="bg-[#121620] border border-white/10 rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Compositor</span>
            <Terminal className="w-3.5 h-3.5 text-slate-300" />
          </div>
          <div className="mt-1.5 text-lg font-display font-semibold text-white tabular-nums">
            60 <span className="text-xs font-normal text-slate-400">FPS</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Wayland + LVGL C++20
          </div>
        </div>
      </div>

      {/* Interactive Hardware & Simulation Controls */}
      <div className="bg-[#121620] border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onTriggerIncomingCall}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <PhoneIncoming className="w-3.5 h-3.5" />
            <span>Trigger Baap ki Daat Call</span>
          </button>

          <button
            onClick={onDropCache}
            className="px-3.5 py-2 rounded-lg bg-[#1A202E] hover:bg-[#232B3D] border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Drop Page Cache</span>
          </button>

          <button
            onClick={onReboot}
            className="px-3.5 py-2 rounded-lg bg-[#1A202E] hover:bg-[#232B3D] border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Cold Reboot</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0B0E14] border border-white/10 rounded-lg">
          {(['powersave', 'balanced', 'performance'] as CpuGovernor[]).map((g) => (
            <button
              key={g}
              onClick={() => onChangeGovernor(g)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                governor === g ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Workbench View Switcher */}
      <div className="bg-[#121620] border border-white/10 rounded-xl overflow-hidden flex flex-col">
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-4 bg-[#151A26]">
          <div className="flex items-center gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
            <button
              onClick={() => setActiveTab('telemetry')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'telemetry'
                  ? 'bg-[#1F2737] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Architecture & Kernel Stream
            </button>
            <button
              onClick={() => setActiveTab('cpp')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'cpp'
                  ? 'bg-[#1F2737] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              C++20 / LVGL Source
            </button>
          </div>

          <span className="hidden sm:inline text-xs text-slate-400">
            {activeTab === 'cpp' ? currentFile.path : `${processes.length} active tasks`}
          </span>
        </div>

        {activeTab === 'telemetry' ? (
          <div className="p-4 space-y-5">
            {/* Memory & Storage Comparison */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-200">
                    ChutiyOS RAM Footprint vs. Stock Android (1024 MB Budget)
                  </span>
                  <span className="font-mono text-emerald-400 tabular-nums">
                    {ramPct.toFixed(1)}% utilized
                  </span>
                </div>
                <div className="h-3 bg-[#0B0E14] rounded-full overflow-hidden border border-white/10 flex">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${ramPct}%` }}
                    title="ChutiyOS Live RAM"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>ChutiyOS Native C++20: {usedRamMb.toFixed(1)} MB</span>
                  <span>Stock Android ART/GMS Baseline: ~780 MB</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-200">
                    eMMC Flash Allocation (4096 MB Total)
                  </span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {storagePct.toFixed(1)}% utilized
                  </span>
                </div>
                <div className="h-3 bg-[#0B0E14] rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${storagePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>Kernel + Buildroot + Apps: {usedStorageMb.toFixed(1)} MB</span>
                  <span>Available User Flash: {(freeStorageMb / 1024).toFixed(2)} GB</span>
                </div>
              </div>
            </div>

            {/* Live Kernel & Wayland Event Log */}
            <div className="border border-white/10 rounded-xl bg-[#0A0D12] overflow-hidden">
              <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between bg-[#0F131B]">
                <span className="text-xs font-medium text-slate-300">Kernel & Compositor Log (dmesg)</span>
                <span className="text-[11px] font-mono text-slate-500">live stream</span>
              </div>
              <div className="h-56 overflow-y-auto p-3 space-y-1.5 font-mono text-[11px] os-scroll">
                {logs.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-slate-500 shrink-0 tabular-nums">[{entry.uptime}]</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        entry.subsystem === 'KERNEL'
                          ? 'text-emerald-400'
                          : entry.subsystem === 'V4L2'
                          ? 'text-rose-400'
                          : entry.subsystem === 'RIL'
                          ? 'text-amber-400'
                          : entry.subsystem === 'SQLITE'
                          ? 'text-sky-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {entry.subsystem}
                    </span>
                    <span className="text-slate-300 break-words">{entry.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col">
            {/* File Selector Strip */}
            <div className="flex items-center gap-1.5 px-3 py-2.5 border-b border-white/10 bg-[#0F131B] overflow-x-auto os-scroll">
              {CPP_SOURCE_FILES.map((file) => {
                const isSelected = file.path === currentFile.path;
                const isAppActive = file.appId && file.appId === activeApp;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFilePath(file.path)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : isAppActive
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#171C28] text-slate-300 hover:bg-[#1F2636]'
                    }`}
                  >
                    <span>{file.title}</span>
                  </button>
                );
              })}
            </div>

            {/* File Summary + Copy Button */}
            <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-3 bg-[#10141D]">
              <p className="text-xs text-slate-300 truncate">{currentFile.summary}</p>
              <button
                onClick={handleCopyCode}
                className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Viewport */}
            <pre className="p-4 bg-[#090C11] text-slate-200 font-mono text-xs leading-relaxed overflow-x-auto max-h-[420px] os-scroll">
              <code>{currentFile.code}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
