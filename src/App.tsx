import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppId,
  CalendarEvent,
  CallRecord,
  CapturedPhoto,
  ChatThread,
  CpuGovernor,
  KernelLogEntry,
  MemoryPressureLevel,
  MemoryPressurePhase,
  MemoryPressureReport,
  OsProcess,
  PowerState,
  QuickSettingsState,
  TorchMode,
  UpiTransaction,
} from './types/os';
import {
  APP_PROCESS_TEMPLATES,
  BASE_OS_STORAGE_MB,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_CALL_LOGS,
  INITIAL_CHATS,
  INITIAL_PHOTOS,
  INITIAL_PROCESSES,
  INITIAL_UPI_BALANCE,
  INITIAL_UPI_TRANSACTIONS,
  SANGEET_TRACKS,
  TOTAL_RAM_MB,
} from './data/initialOsData';
import { PhoneEmulator } from './components/PhoneEmulator';
import { WorkbenchPanel } from './components/WorkbenchPanel';
import { playRingPulse, playSangeetNote } from './utils/audio';

const BOOT_STEPS = [
  { progress: 18, text: '[0.08s] Booting Linux-Micro 6.6 (1.1 GHz ARM)' },
  { progress: 44, text: '[0.21s] Mounted 4096 MB eMMC squashfs + overlay' },
  { progress: 72, text: '[0.48s] Started wlroots-micro Wayland compositor' },
  { progress: 92, text: '[0.74s] Loaded LVGL C++20 shell (ART/JVM: 0 MB)' },
  { progress: 100, text: '[0.90s] Ready — 162 MB RAM used' },
];

export default function App() {
  const bootStartRef = useRef<number>(Date.now());
  const nextPidRef = useRef<number>(301);

  const [mobileView, setMobileView] = useState<'phone' | 'workbench'>('phone');
  const [powerState, setPowerState] = useState<PowerState>('booting');
  const [activeApp, setActiveApp] = useState<AppId | null>(null);
  const [bootProgress, setBootProgress] = useState(10);
  const [bootStepText, setBootStepText] = useState(BOOT_STEPS[0].text);

  const [processes, setProcesses] = useState<OsProcess[]>(INITIAL_PROCESSES);
  const [governor, setGovernor] = useState<CpuGovernor>('balanced');
  const [cacheMb, setCacheMb] = useState<number>(4.0);
  const [pressureLevel, setPressureLevel] = useState<MemoryPressureLevel>('nominal');
  const [pressurePhase, setPressurePhase] = useState<MemoryPressurePhase>('idle');
  const [pressureSpikeMb, setPressureSpikeMb] = useState<number>(0);
  const [lastPressureReport, setLastPressureReport] = useState<MemoryPressureReport | null>(null);
  const pressureTimerRef = useRef<number | null>(null);
  const processesRef = useRef<OsProcess[]>(processes);
  processesRef.current = processes;
  const cacheMbRef = useRef<number>(cacheMb);
  cacheMbRef.current = cacheMb;
  const [quickSettings, setQuickSettings] = useState<QuickSettingsState>({
    wifi: true,
    mobileData: true,
    bluetooth: false,
    flashlight: false,
    powerSaver: false,
    brightness: 95,
    volume: 75,
  });

  const [photos, setPhotos] = useState<CapturedPhoto[]>(INITIAL_PHOTOS);
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_CHATS);
  const [callLogs, setCallLogs] = useState<CallRecord[]>(INITIAL_CALL_LOGS);

  const [upiBalance, setUpiBalance] = useState<number>(INITIAL_UPI_BALANCE);
  const [upiTransactions, setUpiTransactions] = useState<UpiTransaction[]>(INITIAL_UPI_TRANSACTIONS);
  const [claimedBountyIds, setClaimedBountyIds] = useState<string[]>([]);
  const [torchBrightness, setTorchBrightness] = useState<number>(90);
  const [torchMode, setTorchMode] = useState<TorchMode>('steady');

  const [sangeetTrackId, setSangeetTrackId] = useState<string>(SANGEET_TRACKS[0].id);
  const [sangeetPlaying, setSangeetPlaying] = useState<boolean>(false);
  const [sangeetProgressSec, setSangeetProgressSec] = useState<number>(0);
  const [sangeetRepeatOne, setSangeetRepeatOne] = useState<boolean>(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(INITIAL_CALENDAR_EVENTS);

  const [incomingCallFrom, setIncomingCallFrom] = useState<string | null>(null);
  const [activeCallTarget, setActiveCallTarget] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const [logs, setLogs] = useState<KernelLogEntry[]>([
    { id: 'l1', uptime: '0.08s', subsystem: 'KERNEL', message: 'Linux-Micro 6.6 ARMv8-A initialized (1024 MB LPDDR3)' },
    { id: 'l2', uptime: '0.24s', subsystem: 'KERNEL', message: 'Mounted 4096 MB eMMC flash (420 MB OS footprint)' },
    { id: 'l3', uptime: '0.51s', subsystem: 'WLROOTS', message: 'DRM/KMS mode 720x1480@60Hz bound to /dev/dri/card0' },
    { id: 'l4', uptime: '0.79s', subsystem: 'LVGL', message: 'C++20 native shell mounted · ART/Dalvik disabled' },
  ]);

  const appendLog = useCallback(
    (subsystem: KernelLogEntry['subsystem'], message: string) => {
      const elapsed = ((Date.now() - bootStartRef.current) / 1000).toFixed(2) + 's';
      setLogs((prev) => [
        { id: `log_${Date.now()}_${Math.random()}`, uptime: elapsed, subsystem, message },
        ...prev.slice(0, 49),
      ]);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Run Boot Sequence
  const runBootSequence = useCallback(() => {
    if (pressureTimerRef.current) {
      clearTimeout(pressureTimerRef.current);
      pressureTimerRef.current = null;
    }
    bootStartRef.current = Date.now();
    setPowerState('booting');
    setActiveApp(null);
    setIncomingCallFrom(null);
    setActiveCallTarget(null);
    setProcesses(INITIAL_PROCESSES);
    setCacheMb(4.0);
    setPressureLevel('nominal');
    setPressurePhase('idle');
    setPressureSpikeMb(0);
    setLastPressureReport(null);
    setBootProgress(12);
    setBootStepText(BOOT_STEPS[0].text);

    const timers: number[] = [];
    BOOT_STEPS.forEach((step, index) => {
      const t = window.setTimeout(() => {
        setBootProgress(step.progress);
        setBootStepText(step.text);
        if (index === BOOT_STEPS.length - 1) {
          window.setTimeout(() => {
            setPowerState('locked');
          }, 260);
        }
      }, index * 320);
      timers.push(t);
    });

    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const cleanup = runBootSequence();
    return () => {
      cleanup();
      if (pressureTimerRef.current) {
        clearTimeout(pressureTimerRef.current);
      }
    };
  }, [runBootSequence]);

  // Incoming call ringtone pulse
  useEffect(() => {
    if (!incomingCallFrom) return;
    playRingPulse(quickSettings.volume);
    const interval = setInterval(() => {
      playRingPulse(quickSettings.volume);
    }, 1600);
    return () => clearInterval(interval);
  }, [incomingCallFrom, quickSettings.volume]);

  // Sangeet Web Audio melody sequencer + progress ticker
  useEffect(() => {
    if (!sangeetPlaying || powerState === 'booting') return;
    const track = SANGEET_TRACKS.find((t) => t.id === sangeetTrackId) || SANGEET_TRACKS[0];
    let noteIdx = 0;
    const beatMs = Math.round((60 / track.bpm) * 1000);

    playSangeetNote(track.notes[0], quickSettings.volume, track.waveform, (beatMs / 1000) * 0.9);
    const noteTimer = setInterval(() => {
      noteIdx = (noteIdx + 1) % track.notes.length;
      playSangeetNote(track.notes[noteIdx], quickSettings.volume, track.waveform, (beatMs / 1000) * 0.9);
    }, beatMs);

    const secTimer = setInterval(() => {
      setSangeetProgressSec((prev) => {
        if (prev + 1 >= track.durationSec) {
          if (sangeetRepeatOne) return 0;
          const curIdx = SANGEET_TRACKS.findIndex((t) => t.id === track.id);
          const nextTrack = SANGEET_TRACKS[(curIdx + 1) % SANGEET_TRACKS.length];
          setSangeetTrackId(nextTrack.id);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => {
      clearInterval(noteTimer);
      clearInterval(secTimer);
    };
  }, [sangeetPlaying, sangeetTrackId, sangeetRepeatOne, powerState, quickSettings.volume]);

  // Compute live hardware telemetry
  const usedRamMb = useMemo(() => {
    const procSum = processes.reduce((acc, p) => acc + p.ramMb, 0);
    return procSum + cacheMb + pressureSpikeMb;
  }, [processes, cacheMb, pressureSpikeMb]);

  const usedStorageMb = useMemo(() => {
    const photoMb = photos.reduce((acc, p) => acc + p.sizeKb / 1024, 0);
    const msgCount = threads.reduce((acc, t) => acc + t.messages.length, 0);
    const dbMb = 0.12 + msgCount * 0.002 + calendarEvents.length * 0.001;
    return BASE_OS_STORAGE_MB + photoMb + dbMb;
  }, [photos, threads, calendarEvents]);

  const cpuLoadPct = useMemo(() => {
    const raw = processes.reduce(
      (acc, p) => acc + (p.state === 'running' ? p.cpuPct : p.state === 'sleeping' ? p.cpuPct * 0.25 : 0),
      0
    );
    const govScale = governor === 'powersave' ? 1.25 : governor === 'balanced' ? 1.0 : 0.85;
    return Math.min(98, raw * govScale);
  }, [processes, governor]);

  // App lifecycle handlers
  const handleOpenApp = (appId: AppId) => {
    if (powerState === 'booting') return;
    setActiveApp(appId);
    setPowerState('app');

    const tpl = APP_PROCESS_TEMPLATES[appId];
    const wasSuspended = processesRef.current.some((p) => p.appId === appId && p.state === 'suspended');

    setProcesses((prev) => {
      const exists = prev.find((p) => p.appId === appId);
      if (exists) {
        return prev.map((p) =>
          p.appId === appId
            ? { ...p, ramMb: tpl.ramMb, cpuPct: tpl.cpuPct, state: 'running' }
            : !p.isKernel && p.state === 'running'
            ? { ...p, state: 'sleeping' }
            : p
        );
      }
      const newPid = nextPidRef.current++;
      const updated = prev.map((p) =>
        !p.isKernel && p.state === 'running' ? { ...p, state: 'sleeping' as const } : p
      );
      return [
        ...updated,
        {
          pid: newPid,
          name: tpl.name,
          binary: tpl.binary,
          appId: tpl.appId,
          ramMb: tpl.ramMb,
          cpuPct: tpl.cpuPct,
          isKernel: false,
          state: 'running',
        },
      ];
    });

    const appTitle = tpl.name;
    if (wasSuspended) {
      appendLog('KERNEL', `SIGCONT resumed "${appTitle}" from zram0 (${tpl.ramMb.toFixed(1)} MB)`);
    }
    appendLog('WLROOTS', `wl_surface::map("${appTitle}") -> 60Hz DRM commit`);
  };

  const handleGoHome = () => {
    if (powerState === 'booting' || powerState === 'locked') return;
    setPowerState('home');
    setActiveApp(null);
    setProcesses((prev) =>
      prev.map((p) => (!p.isKernel && p.state === 'running' ? { ...p, state: 'sleeping' } : p))
    );
    appendLog('LVGL', 'Returned to native C++ Home Launcher');
  };

  const handleBack = () => {
    if (powerState === 'app' || powerState === 'recents') {
      handleGoHome();
    }
  };

  const handleOpenRecents = () => {
    if (powerState === 'booting' || powerState === 'locked') return;
    setPowerState((prev) => (prev === 'recents' ? 'home' : 'recents'));
    appendLog('WLROOTS', 'Opened surface switcher overview');
  };

  const handleKillProcess = (pid: number) => {
    const target = processes.find((p) => p.pid === pid);
    if (!target || target.isKernel) return;
    setProcesses((prev) => prev.filter((p) => p.pid !== pid));
    if (target.appId === 'sangeet') {
      setSangeetPlaying(false);
    }
    if (target.appId === activeApp) {
      setActiveApp(null);
      setPowerState('home');
    }
    appendLog('KERNEL', `SIGKILL PID ${pid} (${target.name}) · freed ${target.ramMb.toFixed(1)} MB`);
    showToast(`Closed ${target.name} (+${target.ramMb.toFixed(0)} MB free)`);
  };

  const handleChangeGovernor = (gov: CpuGovernor) => {
    setGovernor(gov);
    appendLog('KERNEL', `cpufreq scaling_governor -> "${gov}"`);
    showToast(`CPU Governor: ${gov}`);
  };

  const handleDropCache = () => {
    setCacheMb(0.8);
    appendLog('KERNEL', 'echo 3 > /proc/sys/vm/drop_caches (reclaimed pagecache)');
    showToast('Page cache cleared');
  };

  const handleSpawnBackgroundApps = () => {
    const candidates: AppId[] = ['camera', 'chugli', 'sangeet', 'uski_yaadein', 'paisa_udao'];
    const spawnedNames: string[] = [];

    setProcesses((prev) => {
      const next = [...prev];
      for (const appId of candidates) {
        if (spawnedNames.length >= 3) break;
        if (!next.some((p) => p.appId === appId)) {
          const tpl = APP_PROCESS_TEMPLATES[appId];
          next.push({
            pid: nextPidRef.current++,
            name: tpl.name,
            binary: tpl.binary,
            appId: tpl.appId,
            ramMb: tpl.ramMb,
            cpuPct: tpl.cpuPct,
            isKernel: false,
            state: 'sleeping',
          });
          spawnedNames.push(tpl.name);
        }
      }
      return next;
    });

    if (spawnedNames.length > 0) {
      appendLog('WLROOTS', `Preloaded ${spawnedNames.length} background surfaces (${spawnedNames.join(', ')})`);
      showToast(`Loaded ${spawnedNames.length} background apps`);
    } else {
      showToast('Background apps already resident');
    }
  };

  const handleSimulateMemoryPressure = (level: 'warning' | 'critical') => {
    if (pressurePhase === 'spiking') return;
    if (pressureTimerRef.current) {
      clearTimeout(pressureTimerRef.current);
    }

    const baseProcSum = processesRef.current.reduce((acc, p) => acc + p.ramMb, 0);
    const currentTotal = baseProcSum + cacheMbRef.current;
    const targetPeak = level === 'critical' ? 948 : 772;
    const spikeMb = Math.max(120, Number((targetPeak - currentTotal).toFixed(1)));
    const peakRamMb = currentTotal + spikeMb;

    setPressureLevel(level);
    setPressurePhase('spiking');
    setPressureSpikeMb(spikeMb);

    appendLog(
      'KERNEL',
      `PSI memory pressure: ${level === 'critical' ? 'FULL OOM' : 'LOW MEM'} (${peakRamMb.toFixed(0)} / ${TOTAL_RAM_MB} MB)`
    );
    appendLog('WLROOTS', `Dispatching MEM_PRESSURE_${level.toUpperCase()} to C++20 shell`);

    pressureTimerRef.current = window.setTimeout(() => {
      const prevProcs = processesRef.current;
      const prevCache = cacheMbRef.current;
      const nextCache = level === 'critical' ? 0.2 : 0.5;
      const zramRatio = level === 'critical' ? 0.32 : 0.45;
      const compositorTrim = level === 'critical' ? 0.78 : 0.9;

      const suspendedNames: string[] = [];
      let procSavedMb = 0;

      const compactedProcs: OsProcess[] = prevProcs.map((proc) => {
        // Suspend sleeping user apps (never suspend foreground active Aukaat or core init/compositor)
        const isOptionalDaemon =
          proc.isKernel && (proc.name === 'tinyalsa-audiod' || proc.name === 'sqlite3-wal-daemon');
        const shouldSuspendUser = !proc.isKernel && proc.state === 'sleeping';
        const shouldSuspend = shouldSuspendUser || (level === 'critical' && isOptionalDaemon && proc.state === 'sleeping');

        if (shouldSuspend) {
          const shrunkRam = Math.max(1.4, Number((proc.ramMb * zramRatio).toFixed(1)));
          procSavedMb += proc.ramMb - shrunkRam;
          suspendedNames.push(proc.name);
          return {
            ...proc,
            ramMb: shrunkRam,
            cpuPct: 0,
            state: 'suspended',
          };
        }

        // Compact compositor / LVGL offscreen glyph & texture slab caches
        if (proc.name === 'wlroots-compositor' || proc.name === 'lvgl-shell-daemon') {
          const trimmed = Number((proc.ramMb * compositorTrim).toFixed(1));
          procSavedMb += proc.ramMb - trimmed;
          return { ...proc, ramMb: trimmed };
        }

        return proc;
      });

      const cacheSavedMb = Math.max(0, prevCache - nextCache);
      const compactedMb = Number((procSavedMb + cacheSavedMb).toFixed(1));
      const newProcSum = compactedProcs.reduce((acc, p) => acc + p.ramMb, 0);
      const finalRamMb = Number((newProcSum + nextCache).toFixed(1));
      const reclaimedMb = Number((peakRamMb - finalRamMb).toFixed(1));

      setProcesses(compactedProcs);
      setCacheMb(nextCache);
      setPressureSpikeMb(0);
      setPressurePhase('mitigated');
      setLastPressureReport({
        level,
        timestamp: new Date().toTimeString().slice(0, 5),
        peakRamMb,
        finalRamMb,
        reclaimedMb,
        suspendedCount: suspendedNames.length,
        suspendedNames,
        compactedMb,
      });

      if (suspendedNames.length > 0) {
        appendLog('KERNEL', `SIGSTOP suspended ${suspendedNames.length} bg tasks -> zram0 (${suspendedNames.join(', ')})`);
      }
      appendLog(
        'LVGL',
        `kcompactd + drop_caches freed ${reclaimedMb.toFixed(1)} MB (RAM now ${finalRamMb.toFixed(1)} MB)`
      );
      showToast(`Compacted ${compactedMb.toFixed(1)} MB · ${suspendedNames.length} suspended`);
    }, 650);
  };

  const handleResetMemoryPressure = () => {
    if (pressureTimerRef.current) {
      clearTimeout(pressureTimerRef.current);
      pressureTimerRef.current = null;
    }
    setPressureLevel('nominal');
    setPressurePhase('idle');
    setPressureSpikeMb(0);
    setCacheMb(4.0);
    setLastPressureReport(null);

    setProcesses((prev) =>
      prev.map((proc) => {
        if (proc.appId) {
          const tpl = APP_PROCESS_TEMPLATES[proc.appId];
          return {
            ...proc,
            ramMb: tpl.ramMb,
            cpuPct: tpl.cpuPct,
            state: proc.appId === activeApp ? 'running' : 'sleeping',
          };
        }
        const initialKernel = INITIAL_PROCESSES.find((kp) => kp.pid === proc.pid);
        if (initialKernel) {
          return { ...initialKernel };
        }
        return proc;
      })
    );

    appendLog('KERNEL', 'SIGCONT restored suspended tasks · memory pressure nominal');
    showToast('Memory pressure cleared');
  };

  const handleLockToggle = () => {
    if (powerState === 'booting') return;
    if (powerState === 'locked') {
      setPowerState('home');
      appendLog('WLROOTS', 'Display woken · DRM CRTC enabled');
    } else {
      setPowerState('locked');
      setActiveApp(null);
      appendLog('WLROOTS', 'Display locked · entering low-power WFI');
    }
  };

  const handleTriggerIncomingCall = () => {
    if (powerState === 'booting') return;
    setIncomingCallFrom('Papa');
    appendLog('RIL', 'RING +CLIP: "Papa" (+91 98100 00001) on /dev/ttyUSB_RIL');
  };

  const handleAnswerIncoming = () => {
    const caller = incomingCallFrom || 'Papa';
    setIncomingCallFrom(null);
    setPowerState('app');
    handleOpenApp('daat');
    setActiveCallTarget(caller);
    appendLog('RIL', `ATA answered call from ${caller} · TinyALSA PCM active`);
  };

  const handleDeclineIncoming = () => {
    const caller = incomingCallFrom || 'Papa';
    setIncomingCallFrom(null);
    const nowStr = new Date().toTimeString().slice(0, 5);
    setCallLogs((prev) => [
      {
        id: `c_${Date.now()}`,
        name: caller,
        number: '+91 98100 00001',
        type: 'missed',
        time: nowStr,
        duration: '00:00',
        note: 'Declined (Risky!)',
      },
      ...prev,
    ]);
    appendLog('RIL', `ATH declined call from ${caller}`);
    showToast('Declined call from Papa');
  };

  const handleStartCall = (name: string, number: string) => {
    setActiveCallTarget(name);
    appendLog('RIL', `ATD${number}; -> voice route enabled`);
  };

  const handleEndCall = (duration: string) => {
    const target = activeCallTarget || 'Papa';
    setActiveCallTarget(null);
    const nowStr = new Date().toTimeString().slice(0, 5);
    setCallLogs((prev) => [
      {
        id: `c_${Date.now()}`,
        name: target,
        number: '+91 98100 00001',
        type: 'outgoing',
        time: nowStr,
        duration,
      },
      ...prev,
    ]);
    appendLog('RIL', `ATH call ended (${duration})`);
  };

  const handleSendMessage = (threadId: string, text: string) => {
    const nowStr = new Date().toTimeString().slice(0, 5);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: [...t.messages, { id: `m_${Date.now()}`, sender: 'out', text, time: nowStr }],
            }
          : t
      )
    );
  };

  const handleReceiveReply = (threadId: string, text: string) => {
    const nowStr = new Date().toTimeString().slice(0, 5);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unread: activeApp === 'chugli' ? 0 : t.unread + 1,
              messages: [...t.messages, { id: `m_${Date.now()}_r`, sender: 'in', text, time: nowStr }],
            }
          : t
      )
    );
  };

  const handleMarkRead = (threadId: string) => {
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)));
  };

  const handleCreateThread = (name: string) => {
    const id = `thread_${Date.now()}`;
    const initials = name
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    setThreads((prev) => [
      {
        id,
        name,
        relation: 'Local SMS Thread',
        initials: initials || 'CH',
        accentColor: '#0284C7',
        unread: 0,
        messages: [],
      },
      ...prev,
    ]);
    return id;
  };

  const handleUpiSpend = (counterparty: string, upiId: string, amount: number, note: string) => {
    const nowStr = new Date().toTimeString().slice(0, 5);
    setUpiBalance((prev) => Math.max(0, prev - amount));
    setUpiTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        app: 'Paisa Udao',
        direction: 'debit',
        counterparty,
        upiId,
        amount,
        note,
        time: nowStr,
      },
      ...prev,
    ]);
  };

  const handleUpiEarn = (counterparty: string, amount: number, note: string, bountyId?: string) => {
    const nowStr = new Date().toTimeString().slice(0, 5);
    setUpiBalance((prev) => prev + amount);
    if (bountyId) {
      setClaimedBountyIds((prev) => (prev.includes(bountyId) ? prev : [...prev, bountyId]));
    }
    setUpiTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        app: 'Paisa Kamao',
        direction: 'credit',
        counterparty,
        upiId: 'chutiyos@upi',
        amount,
        note,
        time: nowStr,
      },
      ...prev,
    ]);
  };

  const handleToggleFavoritePhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p))
    );
  };

  const handleSangeetSelectTrack = (trackId: string) => {
    setSangeetTrackId(trackId);
    setSangeetProgressSec(0);
    setSangeetPlaying(true);
    const t = SANGEET_TRACKS.find((x) => x.id === trackId);
    if (t) appendLog('LVGL', `Sangeet PCM playing "${t.title}"`);
  };

  const handleSangeetNext = () => {
    const idx = SANGEET_TRACKS.findIndex((t) => t.id === sangeetTrackId);
    const next = SANGEET_TRACKS[(idx + 1) % SANGEET_TRACKS.length];
    handleSangeetSelectTrack(next.id);
  };

  const handleSangeetPrev = () => {
    const idx = SANGEET_TRACKS.findIndex((t) => t.id === sangeetTrackId);
    const prev = SANGEET_TRACKS[(idx - 1 + SANGEET_TRACKS.length) % SANGEET_TRACKS.length];
    handleSangeetSelectTrack(prev.id);
  };

  const handleAddCalendarEvent = (ev: Omit<CalendarEvent, 'id'>) => {
    setCalendarEvents((prev) => [{ ...ev, id: `cal_${Date.now()}` }, ...prev]);
  };

  const handleToggleCalendarEvent = (id: string) => {
    setCalendarEvents((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, done: !ev.done } : ev))
    );
  };

  const handleDeleteCalendarEvent = (id: string) => {
    setCalendarEvents((prev) => prev.filter((ev) => ev.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#0E121A]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            ChutiyOS
          </a>

          {/* Zone 2: Clean single-line text nav links (max 5) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              onClick={() => handleOpenApp('camera')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Uski woh Aankhein
            </button>
            <button
              onClick={() => handleOpenApp('chugli')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Chugli
            </button>
            <button
              onClick={() => handleOpenApp('daat')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Baap ki Daat
            </button>
            <button
              onClick={() => handleOpenApp('paisa_udao')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Paisa Udao
            </button>
            <button
              onClick={() => handleOpenApp('paisa_kamao')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Paisa Kamao
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={handleTriggerIncomingCall}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Simulate Call
            </button>
          </div>
        </div>
      </header>

      {/* Mobile View Switcher (below header on small screens) */}
      <div className="lg:hidden px-4 pt-4">
        <div className="grid grid-cols-2 p-1 bg-[#121620] border border-white/10 rounded-xl">
          <button
            onClick={() => setMobileView('phone')}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mobileView === 'phone' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            Phone Simulator
          </button>
          <button
            onClick={() => setMobileView('workbench')}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mobileView === 'workbench' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            C++ & Telemetry
          </button>
        </div>
      </div>

      {/* Main Two-Zone Simulation Workbench */}
      <main
        id="top"
        className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col lg:flex-row items-start gap-8 lg:gap-10"
      >
        {/* Left Zone: Interactive Handheld OS Simulator */}
        <section
          className={`w-full lg:w-[390px] shrink-0 flex flex-col items-center ${
            mobileView === 'phone' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <PhoneEmulator
            powerState={powerState}
            activeApp={activeApp}
            bootProgress={bootProgress}
            bootStepText={bootStepText}
            processes={processes}
            usedRamMb={usedRamMb}
            usedStorageMb={usedStorageMb}
            cpuLoadPct={cpuLoadPct}
            governor={governor}
            pressureLevel={pressureLevel}
            pressurePhase={pressurePhase}
            lastPressureReport={lastPressureReport}
            quickSettings={quickSettings}
            incomingCallFrom={incomingCallFrom}
            activeCallTarget={activeCallTarget}
            photos={photos}
            threads={threads}
            callLogs={callLogs}
            upiBalance={upiBalance}
            upiTransactions={upiTransactions}
            claimedBountyIds={claimedBountyIds}
            torchBrightness={torchBrightness}
            torchMode={torchMode}
            sangeetTracks={SANGEET_TRACKS}
            sangeetTrackId={sangeetTrackId}
            sangeetPlaying={sangeetPlaying}
            sangeetProgressSec={sangeetProgressSec}
            sangeetRepeatOne={sangeetRepeatOne}
            calendarEvents={calendarEvents}
            toastMessage={toastMessage}
            onUnlock={() => {
              setPowerState('home');
              appendLog('LVGL', 'Screen unlocked -> Home launcher active');
            }}
            onLockToggle={handleLockToggle}
            onOpenApp={handleOpenApp}
            onGoHome={handleGoHome}
            onOpenRecents={handleOpenRecents}
            onBack={handleBack}
            onKillProcess={handleKillProcess}
            onChangeGovernor={handleChangeGovernor}
            onSimulatePressure={handleSimulateMemoryPressure}
            onSpawnBackgroundApps={handleSpawnBackgroundApps}
            onResetPressure={handleResetMemoryPressure}
            onReboot={runBootSequence}
            onUpdateQuickSettings={(patch) => setQuickSettings((prev) => ({ ...prev, ...patch }))}
            onAnswerIncoming={handleAnswerIncoming}
            onDeclineIncoming={handleDeclineIncoming}
            onStartCall={handleStartCall}
            onEndCall={handleEndCall}
            onCapturePhoto={(photo) => setPhotos((prev) => [photo, ...prev])}
            onDeletePhoto={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
            onToggleFavoritePhoto={handleToggleFavoritePhoto}
            onSendMessage={handleSendMessage}
            onReceiveReply={handleReceiveReply}
            onMarkRead={handleMarkRead}
            onCreateThread={handleCreateThread}
            onUpiSpend={handleUpiSpend}
            onUpiEarn={handleUpiEarn}
            onChangeTorchBrightness={setTorchBrightness}
            onChangeTorchMode={setTorchMode}
            onSangeetSelectTrack={handleSangeetSelectTrack}
            onSangeetTogglePlay={() => setSangeetPlaying((p) => !p)}
            onSangeetNext={handleSangeetNext}
            onSangeetPrev={handleSangeetPrev}
            onSangeetToggleRepeat={() => setSangeetRepeatOne((r) => !r)}
            onSangeetSeek={(sec) => setSangeetProgressSec(sec)}
            onAddCalendarEvent={handleAddCalendarEvent}
            onToggleCalendarEvent={handleToggleCalendarEvent}
            onDeleteCalendarEvent={handleDeleteCalendarEvent}
            onLog={appendLog}
            onToast={showToast}
          />
        </section>

        {/* Right Zone: Hardware Telemetry, Controls & C++20/LVGL Source */}
        <section
          className={`flex-1 min-w-0 w-full space-y-5 ${
            mobileView === 'workbench' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              Non-Android C++20 Mobile OS Simulation
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Interactive hardware simulation of ChutiyOS running a native Wayland + LVGL shell on
              <span className="text-slate-200 font-medium"> 1 GB RAM</span>,
              <span className="text-slate-200 font-medium"> 4 GB eMMC storage</span>, and a
              <span className="text-slate-200 font-medium"> 1.1 GHz processor</span>. Open any app on the
              handset to observe live memory allocation, kernel events, and the corresponding C++20 implementation.
            </p>
          </div>

          <WorkbenchPanel
            activeApp={activeApp}
            processes={processes}
            usedRamMb={usedRamMb}
            usedStorageMb={usedStorageMb}
            cpuLoadPct={cpuLoadPct}
            governor={governor}
            logs={logs}
            onTriggerIncomingCall={handleTriggerIncomingCall}
            onChangeGovernor={handleChangeGovernor}
            onReboot={runBootSequence}
            onDropCache={handleDropCache}
          />
        </section>
      </main>
    </div>
  );
}
