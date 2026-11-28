import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Database,
  Flame,
  HardDrive,
  Layers,
  MemoryStick,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  CpuGovernor,
  MemoryPressureLevel,
  MemoryPressurePhase,
  MemoryPressureReport,
  OsProcess,
} from '../../types/os';
import { MAX_CPU_MHZ, TOTAL_RAM_MB, TOTAL_STORAGE_MB } from '../../data/initialOsData';
import {
  INDEXEDDB_CACHE_LIMIT_BYTES,
  INDEXEDDB_CACHE_LIMIT_MB,
  StorageFootprintSnapshot,
  deleteIndexedDbDatabase,
  formatBytes,
  inspectStorageFootprint,
} from '../../utils/storageTelemetry';
import { RamBreakdownDonut } from './RamBreakdownDonut';

interface AukaatAppProps {
  processes: OsProcess[];
  usedRamMb: number;
  usedStorageMb: number;
  cpuLoadPct: number;
  governor: CpuGovernor;
  pressureLevel: MemoryPressureLevel;
  pressurePhase: MemoryPressurePhase;
  lastPressureReport: MemoryPressureReport | null;
  onChangeGovernor: (gov: CpuGovernor) => void;
  onKillProcess: (pid: number) => void;
  onSimulatePressure: (level: 'warning' | 'critical') => void;
  onSpawnBackgroundApps: () => void;
  onResetPressure: () => void;
  onReboot: () => void;
}

interface MemorySegments {
  stackMb: number;
  heapMb: number;
  textMb: number;
  heapPct: number;
  stackPct: number;
  textPct: number;
}

function getProcessSegments(proc: OsProcess): MemorySegments {
  // Realistic C++ native memory layout: compact fixed thread stack, dynamic heap, and .text/.rodata
  const stackRatio = proc.isKernel ? 0.045 : 0.065;
  const heapRatio = proc.appId === 'camera' ? 0.78 : proc.isKernel ? 0.68 : 0.64;
  const stackMb = Math.max(0.4, Number((proc.ramMb * stackRatio).toFixed(1)));
  const heapMb = Number((proc.ramMb * heapRatio).toFixed(1));
  const textMb = Math.max(0.4, Number((proc.ramMb - stackMb - heapMb).toFixed(1)));

  const total = stackMb + heapMb + textMb;
  return {
    stackMb,
    heapMb,
    textMb,
    stackPct: (stackMb / total) * 100,
    heapPct: (heapMb / total) * 100,
    textPct: (textMb / total) * 100,
  };
}

export const AukaatApp: React.FC<AukaatAppProps> = ({
  processes,
  usedRamMb,
  usedStorageMb,
  cpuLoadPct,
  governor,
  pressureLevel,
  pressurePhase,
  lastPressureReport,
  onChangeGovernor,
  onKillProcess,
  onSimulatePressure,
  onSpawnBackgroundApps,
  onResetPressure,
  onReboot,
}) => {
  const [storageSnapshot, setStorageSnapshot] = useState<StorageFootprintSnapshot | null>(null);
  const [scanningStorage, setScanningStorage] = useState<boolean>(true);

  const refreshStorageFootprint = useCallback(async () => {
    setScanningStorage(true);
    const snap = await inspectStorageFootprint();
    setStorageSnapshot(snap);
    setScanningStorage(false);
  }, []);

  useEffect(() => {
    void refreshStorageFootprint();
    const timer = window.setInterval(() => {
      void refreshStorageFootprint();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [refreshStorageFootprint]);

  const handlePurgeDatabase = async (dbName: string) => {
    await deleteIndexedDbDatabase(dbName);
    await refreshStorageFootprint();
  };

  const ramPct = Math.min(100, (usedRamMb / TOTAL_RAM_MB) * 100);
  const storagePct = Math.min(100, (usedStorageMb / TOTAL_STORAGE_MB) * 100);
  const activeClockMhz = governor === 'powersave' ? 600 : governor === 'balanced' ? 920 : MAX_CPU_MHZ;
  const suspendedCount = processes.filter((p) => p.state === 'suspended').length;
  const sleepingUserCount = processes.filter((p) => !p.isKernel && p.state === 'sleeping').length;

  const idbBytes = storageSnapshot?.indexedDbBytes ?? 0;
  const idbMb = idbBytes / (1024 * 1024);
  const idbPct = Math.min(100, (idbBytes / INDEXEDDB_CACHE_LIMIT_BYTES) * 100);
  const idbRemainingBytes = Math.max(0, INDEXEDDB_CACHE_LIMIT_BYTES - idbBytes);
  const idbOverCap = idbBytes > INDEXEDDB_CACHE_LIMIT_BYTES;
  const idbNearCap = !idbOverCap && idbPct >= 80;
  const idbBarColor = idbOverCap
    ? 'bg-rose-500'
    : idbNearCap
    ? 'bg-amber-500'
    : 'bg-cyan-400';

  const ramBarColor =
    ramPct >= 85 ? 'bg-rose-500' : ramPct >= 65 ? 'bg-amber-500' : 'bg-emerald-500';
  const ramTextColor =
    ramPct >= 85 ? 'text-rose-400' : ramPct >= 65 ? 'text-amber-300' : 'text-emerald-400';

  const top3Processes = [...processes]
    .sort((a, b) => b.ramMb - a.ramMb)
    .slice(0, 3);

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Aukaat</div>
          <div className="text-[10px] font-mono text-slate-400">
            ChutiyOS 1.0 · Non-Android C++20
          </div>
        </div>
        <button
          onClick={onReboot}
          className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reboot</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 os-scroll">
        {/* Hardware Budget Meters */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl p-3 space-y-2.5">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <MemoryStick className={`w-3.5 h-3.5 ${ramTextColor}`} />
                RAM (1 GB LPDDR3)
              </span>
              <span className={`font-mono tabular-nums ${ramTextColor}`}>
                {usedRamMb.toFixed(1)} / {TOTAL_RAM_MB} MB
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${ramBarColor}`}
                style={{ width: `${ramPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                <HardDrive className="w-3.5 h-3.5 text-sky-400" />
                Storage (4 GB eMMC)
              </span>
              <span className="font-mono text-sky-400 tabular-nums">
                {usedStorageMb.toFixed(0)} / {TOTAL_STORAGE_MB} MB
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-200"
                style={{ width: `${storagePct}%` }}
              />
            </div>
          </div>

          <div className="pt-1 border-t border-white/5 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Cpu className="w-3.5 h-3.5 text-amber-400" />
              Cortex-A53 ({activeClockMhz} MHz)
            </span>
            <span className="font-mono text-amber-300 tabular-nums">{cpuLoadPct.toFixed(1)}% load</span>
          </div>
        </div>

        {/* D3 RAM Usage Donut Chart by Category (System, Apps, Cache) */}
        <RamBreakdownDonut processes={processes} usedRamMb={usedRamMb} />

        {/* Storage Footprint Telemetry (IndexedDB 2 GB Limit + eMMC Breakdown) */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              Storage Footprint
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[9px] font-mono px-1.5 py-0.5 rounded border tabular-nums ${
                  idbOverCap
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : idbNearCap
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                }`}
              >
                {idbOverCap ? 'OVER 2 GB CAP' : idbNearCap ? 'NEAR 2 GB CAP' : 'WITHIN 2 GB CAP'}
              </span>
              <button
                onClick={() => void refreshStorageFootprint()}
                disabled={scanningStorage}
                title="Rescan IndexedDB footprint"
                aria-label="Rescan IndexedDB footprint"
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/15 disabled:opacity-50 text-slate-300 flex items-center justify-center transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${scanningStorage ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* 2 GB IndexedDB Cache Budget Bar */}
          <div>
            <div className="flex items-center justify-between text-[10.5px] mb-1">
              <span className="text-slate-300 font-medium">IndexedDB Caches</span>
              <span className="font-mono text-cyan-300 tabular-nums">
                {formatBytes(idbBytes)} / 2.00 GB
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${idbBarColor}`}
                style={{ width: `${Math.max(idbBytes > 0 ? 2 : 0, idbPct)}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[9.5px] font-mono text-slate-400 tabular-nums">
              <span>
                {idbMb.toFixed(2)} / {INDEXEDDB_CACHE_LIMIT_MB} MB ({idbPct.toFixed(2)}%)
              </span>
              <span>{formatBytes(idbRemainingBytes)} free</span>
            </div>
          </div>

          {/* Per-Source IndexedDB & Manzil Cache Status */}
          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/10 space-y-1.5 text-[10px]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-medium text-slate-200">Manzil Map Tiles (manzil-nav)</div>
                <div className="text-[9px] text-slate-400 leading-snug">
                  HTTP Cache-Control only · Google Maps ToS prohibits IndexedDB tile storage
                </div>
              </div>
              <span className="font-mono text-emerald-400 shrink-0 tabular-nums">0 B</span>
            </div>

            <div className="border-t border-white/5 pt-1.5 space-y-1">
              {!storageSnapshot ? (
                <div className="text-[9.5px] font-mono text-slate-400">
                  Scanning origin IndexedDB stores...
                </div>
              ) : storageSnapshot.databases.length === 0 ? (
                <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                  <span>
                    {storageSnapshot.databasesApiSupported
                      ? 'Active IndexedDB Stores (0 DBs)'
                      : 'IndexedDB Store Listing'}
                  </span>
                  <span className="tabular-nums">{formatBytes(idbBytes)}</span>
                </div>
              ) : (
                storageSnapshot.databases.map((db) => (
                  <div
                    key={db.name}
                    className="flex items-center justify-between gap-2 text-[9.5px] font-mono"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-200 truncate">{db.name}</div>
                      <div className="text-[8.5px] text-slate-500 tabular-nums">
                        {db.storeCount} stores · {db.recordCount} records
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-cyan-300 tabular-nums">
                        {formatBytes(db.estimatedBytes)}
                      </span>
                      <button
                        onClick={() => void handlePurgeDatabase(db.name)}
                        title={`Delete IndexedDB "${db.name}"`}
                        aria-label={`Delete IndexedDB ${db.name}`}
                        className="w-5 h-5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-white/5 pt-1.5 flex items-center justify-between text-[9px] font-mono text-slate-400 tabular-nums">
              <span>
                Origin Quota:{' '}
                {storageSnapshot?.estimateApiSupported
                  ? `${formatBytes(storageSnapshot.originUsageBytes)} / ${formatBytes(
                      storageSnapshot.originQuotaBytes
                    )}`
                  : 'Unavailable'}
              </span>
              <span>eMMC: {usedStorageMb.toFixed(0)} / {TOTAL_STORAGE_MB}M</span>
            </div>
          </div>
        </div>

        {/* Memory Pressure Simulation Tool */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              Memory Pressure Simulation
            </span>
            <span
              className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded border tabular-nums ${
                pressurePhase === 'spiking'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                  : pressureLevel !== 'nominal' || suspendedCount > 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {pressurePhase === 'spiking'
                ? 'PSI STALL...'
                : suspendedCount > 0
                ? `${suspendedCount} SUSPENDED`
                : 'PSI NOMINAL'}
            </span>
          </div>

          <div className="text-[10.5px] text-slate-400 leading-snug">
            Trigger a synthetic low-memory stall to watch the C++20 shell dispatch{' '}
            <span className="font-mono text-slate-200">SIGSTOP</span> &amp;{' '}
            <span className="font-mono text-slate-200">kcompactd</span>.
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onSimulatePressure('warning')}
              disabled={pressurePhase === 'spiking'}
              className="py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 border border-amber-500/30 text-[10.5px] font-semibold text-amber-300 flex items-center justify-center gap-1 transition-colors"
            >
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>Low Mem (75%)</span>
            </button>
            <button
              onClick={() => onSimulatePressure('critical')}
              disabled={pressurePhase === 'spiking'}
              className="py-1.5 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 border border-rose-500/30 text-[10.5px] font-semibold text-rose-300 flex items-center justify-center gap-1 transition-colors"
            >
              <Flame className="w-3 h-3 shrink-0" />
              <span>Critical OOM (92%)</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <button
              onClick={onSpawnBackgroundApps}
              disabled={pressurePhase === 'spiking'}
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#0E121A] hover:bg-white/10 disabled:opacity-50 border border-white/10 text-[10px] font-medium text-slate-200 flex items-center justify-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3 text-sky-400" />
              <span>
                {sleepingUserCount > 0
                  ? `BG Apps Loaded (${sleepingUserCount})`
                  : 'Load 3 BG Apps'}
              </span>
            </button>

            {(pressureLevel !== 'nominal' || suspendedCount > 0 || lastPressureReport !== null) && (
              <button
                onClick={onResetPressure}
                disabled={pressurePhase === 'spiking'}
                className="py-1.5 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300 flex items-center justify-center gap-1 transition-colors"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Resume</span>
              </button>
            )}
          </div>

          {/* Live C++ Shell Reaction Report */}
          {pressurePhase === 'spiking' && (
            <div className="p-2 rounded-lg bg-rose-950/40 border border-rose-500/30 text-[10px] font-mono text-rose-200">
              [kswapd0] Page allocation stall! Invoking wlroots OOM &amp; zram compaction...
            </div>
          )}

          {pressurePhase !== 'spiking' && lastPressureReport && (
            <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/10 space-y-1 text-[10px] font-mono">
              <div className="flex items-center justify-between text-slate-300">
                <span>
                  {lastPressureReport.level === 'critical' ? 'CRITICAL RECLAIM' : 'LOW-MEM RECLAIM'}
                </span>
                <span className="text-emerald-400 tabular-nums">
                  -{lastPressureReport.reclaimedMb.toFixed(1)} MB freed
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-400 tabular-nums">
                <span>SIGSTOP: {lastPressureReport.suspendedCount} procs</span>
                <span>zram/compact: {lastPressureReport.compactedMb.toFixed(1)} MB</span>
              </div>
              {lastPressureReport.suspendedNames.length > 0 && (
                <div className="text-[9.5px] text-amber-300 truncate">
                  Suspended: {lastPressureReport.suspendedNames.join(', ')}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Process Memory Map: Top 3 Processes (Stack vs Heap) */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Process Memory Map (Top 3)
            </span>
            <span className="text-[9px] font-mono text-slate-400">/proc/pid/smaps</span>
          </div>

          {/* Explicit Legend */}
          <div className="flex items-center gap-3 text-[10px] text-slate-400 pb-1 border-b border-white/5">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-amber-400" />
              Stack
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-sky-500" />
              Heap
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-slate-500" />
              .text / Shared
            </span>
          </div>

          <div className="space-y-2.5">
            {top3Processes.map((proc) => {
              const seg = getProcessSegments(proc);
              return (
                <div key={proc.pid} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white truncate pr-2">
                      {proc.name}
                    </span>
                    <span className="font-mono text-[10px] text-slate-300 tabular-nums shrink-0">
                      {proc.ramMb.toFixed(1)} MB
                    </span>
                  </div>

                  {/* Stacked Stack vs Heap Bar */}
                  <div className="h-2 rounded-full bg-[#0B0E14] overflow-hidden flex gap-px border border-white/5">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{ width: `${seg.stackPct}%` }}
                      title={`Stack: ${seg.stackMb} MB`}
                    />
                    <div
                      className="h-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${seg.heapPct}%` }}
                      title={`Heap: ${seg.heapMb} MB`}
                    />
                    <div
                      className="h-full bg-slate-500 transition-all duration-300"
                      style={{ width: `${seg.textPct}%` }}
                      title={`.text/Shared: ${seg.textMb} MB`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400 tabular-nums">
                    <span className="text-amber-300">Stack {seg.stackMb.toFixed(1)}M</span>
                    <span className="text-sky-300">Heap {seg.heapMb.toFixed(1)}M</span>
                    <span>.text {seg.textMb.toFixed(1)}M</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CPU Governor */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] font-medium text-slate-300 mb-2">CPU Scaling Governor</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['powersave', 'balanced', 'performance'] as CpuGovernor[]).map((g) => (
              <button
                key={g}
                onClick={() => onChangeGovernor(g)}
                className={`py-1.5 rounded-lg text-[10px] font-medium capitalize transition-colors ${
                  governor === g
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-[#0E121A] text-slate-300 hover:bg-white/10'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Native C++ Process Table */}
        <div className="bg-[#151A25] border border-white/10 rounded-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-200">Native C++ Processes</span>
            <span className="text-[10px] font-mono text-slate-400 tabular-nums">ART/JVM: 0 MB</span>
          </div>
          <div className="divide-y divide-white/5">
            {processes.map((proc) => (
              <div key={proc.pid} className="px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-100 truncate">
                      {proc.name}
                    </span>
                    <span
                      className={`text-[8.5px] font-mono px-1 py-0.2 rounded uppercase shrink-0 ${
                        proc.state === 'running'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : proc.state === 'suspended'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {proc.state === 'running'
                        ? 'RUN'
                        : proc.state === 'suspended'
                        ? 'SUSP'
                        : 'SLEEP'}
                    </span>
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 truncate tabular-nums">
                    PID {proc.pid} · {proc.binary}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                    {proc.ramMb.toFixed(1)}M
                  </span>
                  {!proc.isKernel && (
                    <button
                      onClick={() => onKillProcess(proc.pid)}
                      className="w-6 h-6 rounded-md bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 flex items-center justify-center"
                      title="SIGKILL process"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
