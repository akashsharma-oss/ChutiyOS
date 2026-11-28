import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useDragControls } from 'motion/react';
import {
  AlarmClock,
  BatteryCharging,
  Bluetooth,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Coins,
  Cpu,
  Film,
  Flashlight,
  FolderOpen,
  Globe,
  Images,
  Lock,
  MapPin,
  MessageSquare,
  Music,
  Newspaper,
  Pause,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  Power,
  Search,
  Settings,
  Signal,
  Sun,
  Tv,
  Unlock,
  Volume2,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import {
  AppId,
  CalendarEvent,
  CallRecord,
  CapturedPhoto,
  ChatThread,
  CpuGovernor,
  MemoryPressureLevel,
  MemoryPressurePhase,
  MemoryPressureReport,
  MusicTrack,
  OsProcess,
  PowerState,
  QuickSettingsState,
  TorchMode,
  UpiTransaction,
} from '../types/os';
import { APP_PROCESS_TEMPLATES, TOTAL_RAM_MB } from '../data/initialOsData';
import { CameraApp } from './apps/CameraApp';
import { ChugliApp } from './apps/ChugliApp';
import { DaatApp } from './apps/DaatApp';
import { AukaatApp } from './apps/AukaatApp';
import { PaisaUdaoApp } from './apps/PaisaUdaoApp';
import { PaisaKamaoApp } from './apps/PaisaKamaoApp';
import { RoshniApp } from './apps/RoshniApp';
import { SangeetApp } from './apps/SangeetApp';
import { UskiYaadeinApp } from './apps/UskiYaadeinApp';
import { IndradevApp } from './apps/IndradevApp';
import { TareekhApp } from './apps/TareekhApp';
import { ManzilApp } from './apps/ManzilApp';
import { AlmiraApp } from './apps/AlmiraApp';
import { MujraApp } from './apps/MujraApp';
import { UtubeApp } from './apps/UtubeApp';
import { DoordarshanApp } from './apps/DoordarshanApp';
import { AkhwarApp } from './apps/AkhwarApp';
import { ChaiMeCheeniApp, ChaiMeCheeniLogo } from './apps/ChaiMeCheeniApp';
import { SabjiApp, SabjiLogo } from './apps/SabjiApp';
import { AllahRamApp } from './apps/AllahRamApp';

const WALLPAPER_URL = '/src/assets/images/chutiyos_wallpaper_1795349605646.jpg';

const APP_META: Record<AppId, { name: string; subtitle: string; gradient: string; icon: React.ReactNode }> = {
  camera: {
    name: 'Uski woh Aankhein',
    subtitle: 'Camera',
    gradient: 'from-rose-500 to-rose-700',
    icon: <Camera className="w-6 h-6 text-white" />,
  },
  chugli: {
    name: 'Chugli',
    subtitle: 'Messages',
    gradient: 'from-sky-500 to-blue-700',
    icon: <MessageSquare className="w-6 h-6 text-white" />,
  },
  daat: {
    name: 'Baap ki Daat',
    subtitle: 'Dialer',
    gradient: 'from-emerald-500 to-green-700',
    icon: <Phone className="w-6 h-6 text-white" />,
  },
  aukaat: {
    name: 'Aukaat',
    subtitle: 'System',
    gradient: 'from-slate-500 to-slate-700',
    icon: <Settings className="w-6 h-6 text-white" />,
  },
  paisa_udao: {
    name: 'Paisa Udao',
    subtitle: 'UPI Pay',
    gradient: 'from-amber-500 to-orange-700',
    icon: <Wallet className="w-6 h-6 text-white" />,
  },
  paisa_kamao: {
    name: 'Paisa Kamao',
    subtitle: 'UPI Earn',
    gradient: 'from-teal-500 to-emerald-700',
    icon: <Coins className="w-6 h-6 text-white" />,
  },
  roshni: {
    name: 'Roshni',
    subtitle: 'Torch',
    gradient: 'from-yellow-400 to-amber-600',
    icon: <Flashlight className="w-6 h-6 text-slate-950" />,
  },
  sangeet: {
    name: 'Sangeet',
    subtitle: 'Music',
    gradient: 'from-pink-500 to-rose-700',
    icon: <Music className="w-6 h-6 text-white" />,
  },
  uski_yaadein: {
    name: 'Uski Yaadein',
    subtitle: 'Gallery',
    gradient: 'from-fuchsia-500 to-purple-700',
    icon: <Images className="w-6 h-6 text-white" />,
  },
  indradev: {
    name: 'Indradev',
    subtitle: 'Weather',
    gradient: 'from-sky-400 to-indigo-600',
    icon: <CloudSun className="w-6 h-6 text-white" />,
  },
  tareekh: {
    name: 'Tareekh pe Tareekh',
    subtitle: 'Calendar',
    gradient: 'from-orange-500 to-red-700',
    icon: <CalendarDays className="w-6 h-6 text-white" />,
  },
  manzil: {
    name: 'Manzil',
    subtitle: 'Maps',
    gradient: 'from-cyan-500 to-blue-700',
    icon: <MapPin className="w-6 h-6 text-white" />,
  },
  almira: {
    name: 'Almira',
    subtitle: 'Files',
    gradient: 'from-amber-500 to-yellow-700',
    icon: <FolderOpen className="w-6 h-6 text-white" />,
  },
  mujra: {
    name: 'Mujra',
    subtitle: 'Social',
    gradient: 'from-pink-500 to-orange-600',
    icon: <Film className="w-6 h-6 text-white" />,
  },
  utube: {
    name: 'uTube',
    subtitle: 'Videos',
    gradient: 'from-red-500 to-rose-700',
    icon: <Tv className="w-6 h-6 text-white" />,
  },
  doordarshan: {
    name: 'Doordarshan',
    subtitle: 'Browser',
    gradient: 'from-sky-500 to-indigo-700',
    icon: <Globe className="w-6 h-6 text-white" />,
  },
  akhwar: {
    name: 'Akhwar',
    subtitle: 'News',
    gradient: 'from-emerald-500 to-teal-700',
    icon: <Newspaper className="w-6 h-6 text-white" />,
  },
  chai_cheeni: {
    name: 'Chai me Cheeni',
    subtitle: 'AI Chat',
    gradient: 'from-[#10A37F] to-[#0D8A6B]',
    icon: <ChaiMeCheeniLogo className="w-7 h-7 text-white" />,
  },
  sabji: {
    name: 'Sabji',
    subtitle: 'Battle Royale',
    gradient: 'from-amber-400 via-orange-600 to-stone-900',
    icon: <SabjiLogo className="w-8 h-8" />,
  },
  allah_ram: {
    name: 'Allah Ram',
    subtitle: 'Clock',
    gradient: 'from-indigo-500 to-blue-700',
    icon: <AlarmClock className="w-6 h-6 text-white" />,
  },
};

interface PhoneEmulatorProps {
  powerState: PowerState;
  activeApp: AppId | null;
  bootProgress: number;
  bootStepText: string;
  processes: OsProcess[];
  usedRamMb: number;
  usedStorageMb: number;
  cpuLoadPct: number;
  governor: CpuGovernor;
  pressureLevel: MemoryPressureLevel;
  pressurePhase: MemoryPressurePhase;
  lastPressureReport: MemoryPressureReport | null;
  quickSettings: QuickSettingsState;
  incomingCallFrom: string | null;
  activeCallTarget: string | null;
  photos: CapturedPhoto[];
  threads: ChatThread[];
  callLogs: CallRecord[];
  upiBalance: number;
  upiTransactions: UpiTransaction[];
  claimedBountyIds: string[];
  torchBrightness: number;
  torchMode: TorchMode;
  sangeetTracks: MusicTrack[];
  sangeetTrackId: string;
  sangeetPlaying: boolean;
  sangeetProgressSec: number;
  sangeetRepeatOne: boolean;
  calendarEvents: CalendarEvent[];
  toastMessage: string | null;
  onUnlock: () => void;
  onLockToggle: () => void;
  onOpenApp: (app: AppId) => void;
  onGoHome: () => void;
  onOpenRecents: () => void;
  onBack: () => void;
  onKillProcess: (pid: number) => void;
  onChangeGovernor: (gov: CpuGovernor) => void;
  onSimulatePressure: (level: 'warning' | 'critical') => void;
  onSpawnBackgroundApps: () => void;
  onResetPressure: () => void;
  onReboot: () => void;
  onUpdateQuickSettings: (patch: Partial<QuickSettingsState>) => void;
  onAnswerIncoming: () => void;
  onDeclineIncoming: () => void;
  onStartCall: (name: string, number: string) => void;
  onEndCall: (duration: string) => void;
  onCapturePhoto: (photo: CapturedPhoto) => void;
  onDeletePhoto: (id: string) => void;
  onToggleFavoritePhoto: (id: string) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onReceiveReply: (threadId: string, text: string) => void;
  onMarkRead: (threadId: string) => void;
  onCreateThread: (name: string) => string;
  onUpiSpend: (counterparty: string, upiId: string, amount: number, note: string) => void;
  onUpiEarn: (counterparty: string, amount: number, note: string, bountyId?: string) => void;
  onChangeTorchBrightness: (level: number) => void;
  onChangeTorchMode: (mode: TorchMode) => void;
  onSangeetSelectTrack: (trackId: string) => void;
  onSangeetTogglePlay: () => void;
  onSangeetNext: () => void;
  onSangeetPrev: () => void;
  onSangeetToggleRepeat: () => void;
  onSangeetSeek: (sec: number) => void;
  onAddCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onToggleCalendarEvent: (id: string) => void;
  onDeleteCalendarEvent: (id: string) => void;
  onLog: (subsystem: 'KERNEL' | 'WLROOTS' | 'LVGL' | 'V4L2' | 'RIL' | 'SQLITE', message: string) => void;
  onToast: (msg: string) => void;
}

export const PhoneEmulator: React.FC<PhoneEmulatorProps> = ({
  powerState,
  activeApp,
  bootProgress,
  bootStepText,
  processes,
  usedRamMb,
  usedStorageMb,
  cpuLoadPct,
  governor,
  pressureLevel,
  pressurePhase,
  lastPressureReport,
  quickSettings,
  incomingCallFrom,
  activeCallTarget,
  photos,
  threads,
  callLogs,
  upiBalance,
  upiTransactions,
  claimedBountyIds,
  torchBrightness,
  torchMode,
  sangeetTracks,
  sangeetTrackId,
  sangeetPlaying,
  sangeetProgressSec,
  sangeetRepeatOne,
  calendarEvents,
  toastMessage,
  onUnlock,
  onLockToggle,
  onOpenApp,
  onGoHome,
  onOpenRecents,
  onBack,
  onKillProcess,
  onChangeGovernor,
  onSimulatePressure,
  onSpawnBackgroundApps,
  onResetPressure,
  onReboot,
  onUpdateQuickSettings,
  onAnswerIncoming,
  onDeclineIncoming,
  onStartCall,
  onEndCall,
  onCapturePhoto,
  onDeletePhoto,
  onToggleFavoritePhoto,
  onSendMessage,
  onReceiveReply,
  onMarkRead,
  onCreateThread,
  onUpiSpend,
  onUpiEarn,
  onChangeTorchBrightness,
  onChangeTorchMode,
  onSangeetSelectTrack,
  onSangeetTogglePlay,
  onSangeetNext,
  onSangeetPrev,
  onSangeetToggleRepeat,
  onSangeetSeek,
  onAddCalendarEvent,
  onToggleCalendarEvent,
  onDeleteCalendarEvent,
  onLog,
  onToast,
}) => {
  const [shadeOpen, setShadeOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState('');
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const drawerDragControls = useDragControls();
  const swipeStartYRef = React.useRef<number | null>(null);
  const swipeActiveRef = React.useRef<boolean>(false);
  const [volumeHudVisible, setVolumeHudVisible] = useState(false);
  const [torchPulseOn, setTorchPulseOn] = useState(true);
  const [clockText, setClockText] = useState(() => new Date().toTimeString().slice(0, 5));
  const [dateText, setDateText] = useState(() =>
    new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  );

  // Close drawer whenever leaving home screen
  useEffect(() => {
    if (powerState !== 'home') {
      setDrawerOpen(false);
      setDrawerSearch('');
      setDragOffsetY(0);
    }
  }, [powerState]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      setClockText(now.toTimeString().slice(0, 5));
      setDateText(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!quickSettings.flashlight || torchMode === 'steady') {
      setTorchPulseOn(true);
      return;
    }
    const ms = torchMode === 'strobe' ? 160 : 420;
    const id = setInterval(() => {
      setTorchPulseOn((p) => !p);
    }, ms);
    return () => clearInterval(id);
  }, [quickSettings.flashlight, torchMode]);

  const adjustVolume = (delta: number) => {
    const next = Math.max(0, Math.min(100, quickSettings.volume + delta));
    onUpdateQuickSettings({ volume: next });
    setVolumeHudVisible(true);
    setTimeout(() => setVolumeHudVisible(false), 1600);
  };

  const totalUnread = threads.reduce((acc, t) => acc + t.unread, 0);
  const userProcesses = processes.filter((p) => !p.isKernel && p.appId);
  const torchLit = quickSettings.flashlight && powerState !== 'booting' && torchPulseOn;

  const openAppDrawer = () => {
    setDrawerOpen(true);
    setDragOffsetY(0);
    onLog('LVGL', 'App Drawer opened via upward dock gesture');
  };

  const closeAppDrawer = () => {
    setDrawerOpen(false);
    setDrawerSearch('');
    setDragOffsetY(0);
  };

  const handleHomePointerDown = (e: React.PointerEvent) => {
    if (drawerOpen) return;
    swipeStartYRef.current = e.clientY;
    swipeActiveRef.current = true;
  };

  const handleHomePointerMove = (e: React.PointerEvent) => {
    if (drawerOpen || !swipeActiveRef.current || swipeStartYRef.current === null) return;
    const dy = e.clientY - swipeStartYRef.current;
    if (dy < 0) {
      setDragOffsetY(Math.max(-140, dy));
    }
  };

  const handleHomePointerEnd = (e: React.PointerEvent) => {
    if (!swipeActiveRef.current || swipeStartYRef.current === null) return;
    const dy = e.clientY - swipeStartYRef.current;
    swipeStartYRef.current = null;
    swipeActiveRef.current = false;
    setDragOffsetY(0);
    if (!drawerOpen && dy <= -34) {
      openAppDrawer();
    }
  };

  const sortedAppIds = (Object.keys(APP_META) as AppId[]).sort((a, b) =>
    APP_META[a].name.localeCompare(APP_META[b].name)
  );
  const filteredDrawerApps = sortedAppIds.filter((id) => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      APP_META[id].name.toLowerCase().includes(q) ||
      APP_META[id].subtitle.toLowerCase().includes(q)
    );
  });
  const homePinnedApps: AppId[] = ['indradev', 'paisa_udao', 'sangeet', 'uski_yaadein'];

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative flex items-center justify-center">
      {/* Roshni Flashlight Ambient Spill */}
      {torchLit && (
        <div
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-64 h-28 rounded-full bg-amber-300/35 blur-2xl transition-opacity"
          style={{ opacity: torchBrightness / 100 }}
        />
      )}

      {/* Physical Chassis */}
      <div className="relative w-[348px] sm:w-[366px] h-[724px] rounded-[42px] bg-[#141821] p-[10px] shadow-[0_30px_80px_rgba(0,0,0,0.75)] border border-white/15 select-none">
        {/* Hardware Side Buttons */}
        <button
          onClick={() => adjustVolume(15)}
          title="Volume Up"
          aria-label="Volume Up"
          className="absolute -right-[5px] top-[148px] w-[4px] h-11 rounded-r bg-slate-500 hover:bg-amber-400 transition-colors"
        />
        <button
          onClick={() => adjustVolume(-15)}
          title="Volume Down"
          aria-label="Volume Down"
          className="absolute -right-[5px] top-[202px] w-[4px] h-11 rounded-r bg-slate-500 hover:bg-amber-400 transition-colors"
        />
        <button
          onClick={onLockToggle}
          title="Power / Lock Screen"
          aria-label="Power or Lock"
          className="absolute -right-[5px] top-[272px] w-[4px] h-14 rounded-r bg-amber-500/80 hover:bg-amber-400 transition-colors"
        />

        {/* Inner Display Panel */}
        <div
          className="relative w-full h-full rounded-[33px] overflow-hidden bg-black flex flex-col border border-black"
          style={{ filter: `brightness(${quickSettings.brightness / 100})` }}
        >
          {/* Speaker Ear-piece / Front Camera Notch */}
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2">
            <span className="w-12 h-1 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#0A0D14] ring-1 ring-white/15" />
          </div>

          {/* BOOT SCREEN */}
          {powerState === 'booting' && (
            <div className="absolute inset-0 z-50 bg-[#07090F] flex flex-col items-center justify-center px-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center shadow-lg mb-5">
                <Cpu className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">ChutiyOS</h2>
              <p className="text-[11px] font-mono text-slate-400 mt-1">
                Non-Android Linux-Micro · C++20 / LVGL
              </p>

              <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-7">
                <div
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{ width: `${bootProgress}%` }}
                />
              </div>
              <p className="text-[10px] font-mono text-emerald-400 mt-3 h-4 truncate max-w-full">
                {bootStepText}
              </p>
            </div>
          )}

          {/* STATUS BAR */}
          {powerState !== 'booting' && (
            <button
              onClick={() => powerState !== 'locked' && setShadeOpen((s) => !s)}
              className="relative z-30 h-8 px-4 pt-1 flex items-center justify-between text-[11px] font-medium text-white bg-black/35 backdrop-blur-sm shrink-0 hover:bg-black/50 transition-colors"
              title="Tap to open Quick Settings"
            >
              <span className="font-mono tabular-nums">{clockText}</span>
              <div className="flex items-center gap-1.5 text-slate-200">
                {quickSettings.wifi && <Wifi className="w-3 h-3" />}
                {quickSettings.mobileData && <Signal className="w-3 h-3" />}
                <span className="flex items-center gap-0.5 font-mono text-[10px] tabular-nums">
                  <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                  88%
                </span>
              </div>
            </button>
          )}

          {/* MAIN VIEWPORT */}
          <div className="relative flex-1 overflow-hidden">
            {/* Wallpaper Backdrop for Lock / Home / Recents */}
            <img
              src={WALLPAPER_URL}
              alt="ChutiyOS Wallpaper"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-slate-950/35 to-slate-950/80" />

            {/* LOCK SCREEN */}
            {powerState === 'locked' && (
              <div className="relative z-10 h-full flex flex-col justify-between p-6 text-white">
                <div className="mt-8 text-center">
                  <div className="text-5xl font-display font-semibold tracking-tight tabular-nums">
                    {clockText}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">{dateText}</div>
                </div>

                {/* Lock Screen Notifications */}
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      onUnlock();
                      onOpenApp('daat');
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 hover:bg-black/70 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-rose-400">Baap ki Daat</span>
                      <span className="text-slate-400">Just now</span>
                    </div>
                    <p className="text-xs text-slate-100 mt-0.5">
                      14 Missed Calls from Papa — "Kahan ho?!"
                    </p>
                  </button>

                  {totalUnread > 0 && (
                    <button
                      onClick={() => {
                        onUnlock();
                        onOpenApp('chugli');
                      }}
                      className="w-full text-left p-3 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 hover:bg-black/70 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-sky-400">Chugli</span>
                        <span className="text-slate-400 tabular-nums">{totalUnread} unread</span>
                      </div>
                      <p className="text-xs text-slate-100 mt-0.5">
                        Pados Wali Aunty sent new mohalla updates
                      </p>
                    </button>
                  )}
                </div>

                <div className="flex flex-col items-center gap-2 pb-2">
                  <button
                    onClick={onUnlock}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-all active:scale-95"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock ChutiyOS</span>
                  </button>
                </div>
              </div>
            )}

            {/* HOME SCREEN */}
            {powerState === 'home' && (
              <div
                onPointerDown={handleHomePointerDown}
                onPointerMove={handleHomePointerMove}
                onPointerUp={handleHomePointerEnd}
                onPointerCancel={handleHomePointerEnd}
                className="relative z-10 h-full flex flex-col justify-between p-4 pb-3 touch-none overflow-hidden"
              >
                {/* Home Content Layer (scales down smoothly when App Drawer slides up) */}
                <motion.div
                  animate={{
                    scale: drawerOpen ? 0.95 : 1,
                    opacity: drawerOpen ? 0.35 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  className="h-full flex flex-col justify-between"
                >
                  {/* Clock & Live Resource Widget */}
                  <div className="space-y-3 mt-1">
                    <button
                      onClick={() => onOpenApp('aukaat')}
                      className="w-full text-left p-4 rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 hover:border-amber-400/40 transition-colors"
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-4xl font-display font-semibold text-white tabular-nums">
                          {clockText}
                        </span>
                        <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                          {usedRamMb.toFixed(0)} / {TOTAL_RAM_MB} MB
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-300">
                        <span>{dateText} · Wayland Shell</span>
                        <span className="font-mono text-amber-300 tabular-nums">
                          {cpuLoadPct.toFixed(1)}% · 1.1 GHz
                        </span>
                      </div>
                    </button>

                    {/* Quick Hint or Live Sangeet Mini Player */}
                    {sangeetPlaying ? (
                      <div className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/55 border border-rose-500/30 backdrop-blur-sm text-[11px] text-slate-100">
                        <button
                          onClick={() => onOpenApp('sangeet')}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left"
                        >
                          <Music className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span className="truncate font-medium">
                            {sangeetTracks.find((t) => t.id === sangeetTrackId)?.title}
                          </span>
                        </button>
                        <button
                          onClick={onSangeetTogglePlay}
                          aria-label="Pause Sangeet"
                          className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 ml-2"
                        >
                          {sangeetPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShadeOpen(true)}
                        className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm text-[11px] text-slate-200 hover:bg-white/15 transition-colors"
                      >
                        <span>Tap status bar for Quick Settings</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Decluttered Pinned Essentials Row */}
                  <div className="mt-auto mb-4">
                    <div className="grid grid-cols-4 gap-3">
                      {homePinnedApps.map((appId) => {
                        const meta = APP_META[appId];
                        return (
                          <button
                            key={appId}
                            onClick={() => onOpenApp(appId)}
                            className="flex flex-col items-center group active:scale-90 transition-transform"
                          >
                            <div
                              className={`w-[52px] h-[52px] rounded-2xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shadow-lg ring-1 ring-white/20 group-hover:brightness-110`}
                            >
                              {meta.icon}
                            </div>
                            <span className="mt-1.5 text-[11px] font-medium text-white text-center leading-tight line-clamp-2 drop-shadow">
                              {meta.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Upward Swipe Handle + Android-like Bottom Dock */}
                  <motion.div
                    animate={{ y: dragOffsetY < 0 ? dragOffsetY * 0.35 : 0 }}
                    transition={
                      dragOffsetY < 0
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="space-y-2"
                  >
                    <button
                      onClick={openAppDrawer}
                      className="w-full flex flex-col items-center justify-center gap-0.5 py-1 text-slate-300/90 hover:text-white transition-colors"
                      title="Swipe up from dock or tap to open App Drawer"
                    >
                      <ChevronUp className="w-4 h-4 animate-bounce" />
                      <span className="text-[10px] font-medium tracking-wide drop-shadow">
                        Swipe up for all apps
                      </span>
                    </button>

                    <div className="bg-black/50 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-2.5 flex items-center justify-around">
                      {(['daat', 'chugli', 'camera', 'aukaat'] as AppId[]).map((appId) => {
                        const meta = APP_META[appId];
                        const badge =
                          appId === 'chugli' && totalUnread > 0
                            ? totalUnread
                            : appId === 'daat'
                            ? 14
                            : null;
                        return (
                          <button
                            key={appId}
                            onClick={() => onOpenApp(appId)}
                            title={meta.name}
                            className="relative active:scale-90 transition-transform"
                          >
                            <div
                              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shadow-md`}
                            >
                              {meta.icon}
                            </div>
                            {badge !== null && (
                              <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 border border-slate-950 text-[9px] font-bold text-white flex items-center justify-center tabular-nums">
                                {badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>

                {/* FULL-SCREEN APP DRAWER OVERLAY (FRAMER MOTION SLIDE-UP) */}
                <AnimatePresence>
                  {drawerOpen && (
                    <motion.div
                      key="chutiyos-app-drawer"
                      initial={{ y: '100%', opacity: 0.92 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: '100%', opacity: 0.85 }}
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 35,
                        mass: 0.82,
                      }}
                      drag="y"
                      dragControls={drawerDragControls}
                      dragListener={false}
                      dragConstraints={{ top: 0, bottom: 320 }}
                      dragElastic={{ top: 0.04, bottom: 0.35 }}
                      dragSnapToOrigin
                      onDragEnd={(_, info) => {
                        if (info.offset.y > 72 || info.velocity.y > 420) {
                          closeAppDrawer();
                        }
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute inset-0 z-25 bg-[#0B0E16]/95 backdrop-blur-xl flex flex-col will-change-transform"
                    >
                      {/* Drawer Swipe-Down Handle & Header */}
                      <div
                        onPointerDown={(e) => drawerDragControls.start(e)}
                        className="pt-2.5 pb-2 px-4 flex flex-col items-center gap-2 border-b border-white/10 cursor-grab active:cursor-grabbing touch-none"
                      >
                        <div className="w-10 h-1 rounded-full bg-white/30" />
                        <div className="w-full flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            All Apps ({sortedAppIds.length})
                          </span>
                          <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={closeAppDrawer}
                            className="text-[11px] text-slate-300 hover:text-white px-2 py-0.5 rounded-md bg-white/10"
                          >
                            Close
                          </button>
                        </div>

                        {/* Search Bar */}
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          className="relative w-full"
                        >
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={drawerSearch}
                            onChange={(e) => setDrawerSearch(e.target.value)}
                            placeholder="Search ChutiyOS apps..."
                            className="w-full bg-[#151A26] border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>

                      {/* All Apps Grid */}
                      <div className="flex-1 overflow-y-auto p-4 os-scroll">
                        {filteredDrawerApps.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                            No app matching "{drawerSearch}"
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-x-2.5 gap-y-4">
                            {filteredDrawerApps.map((appId, idx) => {
                              const meta = APP_META[appId];
                              const proc = APP_PROCESS_TEMPLATES[appId];
                              const badge =
                                appId === 'chugli' && totalUnread > 0
                                  ? totalUnread
                                  : appId === 'daat'
                                  ? 14
                                  : null;

                              return (
                                <motion.button
                                  key={appId}
                                  initial={{ opacity: 0, y: 12 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.16,
                                    delay: Math.min(idx * 0.015, 0.12),
                                  }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => {
                                    closeAppDrawer();
                                    onOpenApp(appId);
                                  }}
                                  className="flex flex-col items-center group"
                                >
                                  <div className="relative">
                                    <div
                                      className={`w-[50px] h-[50px] rounded-2xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shadow-lg ring-1 ring-white/15 group-hover:brightness-110`}
                                    >
                                      {meta.icon}
                                    </div>
                                    {badge !== null && (
                                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-slate-950 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                                        {badge}
                                      </span>
                                    )}
                                  </div>
                                  <span className="mt-1.5 text-[10.5px] font-medium text-white text-center leading-tight line-clamp-2">
                                    {meta.name}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-400 tabular-nums mt-0.5">
                                    {proc.ramMb.toFixed(1)}M
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* ACTIVE APP WINDOW */}
            {powerState === 'app' && activeApp && (
              <div className="relative z-20 h-full w-full bg-[#0E121A]">
                {activeApp === 'camera' && (
                  <CameraApp
                    photos={photos}
                    volume={quickSettings.volume}
                    onCapture={onCapturePhoto}
                    onDeletePhoto={onDeletePhoto}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'chugli' && (
                  <ChugliApp
                    threads={threads}
                    volume={quickSettings.volume}
                    onSendMessage={onSendMessage}
                    onReceiveReply={onReceiveReply}
                    onMarkRead={onMarkRead}
                    onCreateThread={onCreateThread}
                    onLog={(sub, msg) => onLog(sub, msg)}
                  />
                )}
                {activeApp === 'daat' && (
                  <DaatApp
                    callLogs={callLogs}
                    volume={quickSettings.volume}
                    activeCallTarget={activeCallTarget}
                    onStartCall={onStartCall}
                    onEndCall={onEndCall}
                    onLog={(sub, msg) => onLog(sub, msg)}
                  />
                )}
                {activeApp === 'aukaat' && (
                  <AukaatApp
                    processes={processes}
                    usedRamMb={usedRamMb}
                    usedStorageMb={usedStorageMb}
                    cpuLoadPct={cpuLoadPct}
                    governor={governor}
                    pressureLevel={pressureLevel}
                    pressurePhase={pressurePhase}
                    lastPressureReport={lastPressureReport}
                    onChangeGovernor={onChangeGovernor}
                    onKillProcess={onKillProcess}
                    onSimulatePressure={onSimulatePressure}
                    onSpawnBackgroundApps={onSpawnBackgroundApps}
                    onResetPressure={onResetPressure}
                    onReboot={onReboot}
                  />
                )}
                {activeApp === 'paisa_udao' && (
                  <PaisaUdaoApp
                    balance={upiBalance}
                    transactions={upiTransactions}
                    volume={quickSettings.volume}
                    onSpend={onUpiSpend}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'paisa_kamao' && (
                  <PaisaKamaoApp
                    balance={upiBalance}
                    transactions={upiTransactions}
                    claimedBountyIds={claimedBountyIds}
                    volume={quickSettings.volume}
                    onEarn={onUpiEarn}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'roshni' && (
                  <RoshniApp
                    torchOn={quickSettings.flashlight}
                    torchBrightness={torchBrightness}
                    torchMode={torchMode}
                    volume={quickSettings.volume}
                    onToggleTorch={() =>
                      onUpdateQuickSettings({ flashlight: !quickSettings.flashlight })
                    }
                    onChangeBrightness={onChangeTorchBrightness}
                    onChangeMode={onChangeTorchMode}
                    onLog={(sub, msg) => onLog(sub, msg)}
                  />
                )}
                {activeApp === 'sangeet' && (
                  <SangeetApp
                    tracks={sangeetTracks}
                    currentTrackId={sangeetTrackId}
                    isPlaying={sangeetPlaying}
                    progressSec={sangeetProgressSec}
                    repeatOne={sangeetRepeatOne}
                    volume={quickSettings.volume}
                    onSelectTrack={onSangeetSelectTrack}
                    onTogglePlay={onSangeetTogglePlay}
                    onNext={onSangeetNext}
                    onPrev={onSangeetPrev}
                    onToggleRepeat={onSangeetToggleRepeat}
                    onSeek={onSangeetSeek}
                  />
                )}
                {activeApp === 'uski_yaadein' && (
                  <UskiYaadeinApp
                    photos={photos}
                    onToggleFavorite={onToggleFavoritePhoto}
                    onDeletePhoto={onDeletePhoto}
                    onOpenCamera={() => onOpenApp('camera')}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'indradev' && (
                  <IndradevApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'tareekh' && (
                  <TareekhApp
                    events={calendarEvents}
                    onAddEvent={onAddCalendarEvent}
                    onToggleEvent={onToggleCalendarEvent}
                    onDeleteEvent={onDeleteCalendarEvent}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'manzil' && (
                  <ManzilApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'almira' && (
                  <AlmiraApp
                    photos={photos}
                    threads={threads}
                    calendarEvents={calendarEvents}
                    usedStorageMb={usedStorageMb}
                    onDeletePhoto={onDeletePhoto}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'mujra' && (
                  <MujraApp
                    photos={photos}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'utube' && (
                  <UtubeApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'doordarshan' && (
                  <DoordarshanApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'akhwar' && (
                  <AkhwarApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'chai_cheeni' && (
                  <ChaiMeCheeniApp
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'sabji' && (
                  <SabjiApp
                    volume={quickSettings.volume}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
                {activeApp === 'allah_ram' && (
                  <AllahRamApp
                    volume={quickSettings.volume}
                    onLog={(sub, msg) => onLog(sub, msg)}
                    onToast={onToast}
                  />
                )}
              </div>
            )}

            {/* RECENTS / TASK SWITCHER */}
            {powerState === 'recents' && (
              <div className="relative z-20 h-full bg-black/70 backdrop-blur-md p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-white">Running C++ Surfaces</span>
                  <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                    {userProcesses.length} Active
                  </span>
                </div>

                {userProcesses.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 px-4">
                    <p className="text-sm font-medium text-slate-200">No background apps</p>
                    <p className="text-xs text-slate-400 mt-1">
                      RAM is sitting cleanly at idle footprint ({usedRamMb.toFixed(1)} MB).
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto space-y-2.5 os-scroll">
                    {userProcesses.map((proc) => {
                      const meta = proc.appId ? APP_META[proc.appId] : null;
                      return (
                        <div
                          key={proc.pid}
                          className="rounded-2xl bg-[#151A25] border border-white/15 p-3 flex items-center justify-between gap-3"
                        >
                          <button
                            onClick={() => proc.appId && onOpenApp(proc.appId)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            {meta && (
                              <div
                                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shrink-0`}
                              >
                                {meta.icon}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{proc.name}</div>
                              <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                                PID {proc.pid} · {proc.ramMb.toFixed(1)} MB RSS
                                {proc.state === 'suspended' && (
                                  <span className="text-amber-300"> · SUSPENDED</span>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            onClick={() => onKillProcess(proc.pid)}
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/30 text-slate-300 hover:text-rose-200 flex items-center justify-center shrink-0"
                            title="Close app and reclaim RAM"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {userProcesses.length > 0 && (
                  <button
                    onClick={() => userProcesses.forEach((p) => onKillProcess(p.pid))}
                    className="mt-3 w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors"
                  >
                    Clear All & Reclaim RAM
                  </button>
                )}
              </div>
            )}

            {/* QUICK SETTINGS SHADE */}
            {shadeOpen && powerState !== 'booting' && powerState !== 'locked' && (
              <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-md flex flex-col justify-between p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Quick Settings</span>
                    <button
                      onClick={() => setShadeOpen(false)}
                      className="text-xs text-slate-300 hover:text-white px-2 py-1 rounded-md bg-white/10"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onUpdateQuickSettings({ wifi: !quickSettings.wifi })}
                      className={`p-3 rounded-xl flex items-center gap-2.5 text-xs font-medium border transition-colors ${
                        quickSettings.wifi
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-[#151A25] border-white/10 text-slate-300'
                      }`}
                    >
                      <Wifi className="w-4 h-4 shrink-0" />
                      <span>Wi-Fi {quickSettings.wifi ? 'On' : 'Off'}</span>
                    </button>

                    <button
                      onClick={() => onUpdateQuickSettings({ mobileData: !quickSettings.mobileData })}
                      className={`p-3 rounded-xl flex items-center gap-2.5 text-xs font-medium border transition-colors ${
                        quickSettings.mobileData
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-[#151A25] border-white/10 text-slate-300'
                      }`}
                    >
                      <Signal className="w-4 h-4 shrink-0" />
                      <span>4G LTE</span>
                    </button>

                    <button
                      onClick={() => onUpdateQuickSettings({ bluetooth: !quickSettings.bluetooth })}
                      className={`p-3 rounded-xl flex items-center gap-2.5 text-xs font-medium border transition-colors ${
                        quickSettings.bluetooth
                          ? 'bg-indigo-600 border-indigo-400 text-white'
                          : 'bg-[#151A25] border-white/10 text-slate-300'
                      }`}
                    >
                      <Bluetooth className="w-4 h-4 shrink-0" />
                      <span>Bluetooth</span>
                    </button>

                    <button
                      onClick={() => onUpdateQuickSettings({ flashlight: !quickSettings.flashlight })}
                      className={`p-3 rounded-xl flex items-center gap-2.5 text-xs font-medium border transition-colors ${
                        quickSettings.flashlight
                          ? 'bg-amber-500 border-amber-300 text-slate-950 font-semibold'
                          : 'bg-[#151A25] border-white/10 text-slate-300'
                      }`}
                    >
                      <Flashlight className="w-4 h-4 shrink-0" />
                      <span>Roshni</span>
                    </button>
                  </div>

                  {/* Brightness Slider */}
                  <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        Display Brightness
                      </span>
                      <span className="font-mono tabular-nums">{quickSettings.brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={100}
                      value={quickSettings.brightness}
                      onChange={(e) => onUpdateQuickSettings({ brightness: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setShadeOpen(false);
                      onLockToggle();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock</span>
                  </button>
                  <button
                    onClick={() => {
                      setShadeOpen(false);
                      onReboot();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-medium text-rose-200 flex items-center justify-center gap-1.5"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>Reboot</span>
                  </button>
                </div>
              </div>
            )}

            {/* INCOMING CALL OVERLAY ("Baap ki Daat") */}
            {incomingCallFrom && powerState !== 'booting' && (
              <div className="absolute inset-0 z-40 bg-gradient-to-b from-[#450A0A]/95 via-[#1C080C]/95 to-black/95 backdrop-blur-md p-6 flex flex-col justify-between text-center">
                <div className="mt-10">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
                    Incoming Call · Baap ki Daat
                  </div>
                  <div className="text-3xl font-display font-bold text-white mt-3">
                    {incomingCallFrom}
                  </div>
                  <p className="text-xs text-amber-200 mt-2">
                    "Phone uthao warna ghar aake batata hu!"
                  </p>
                </div>

                <div className="flex items-center justify-around mb-8">
                  <button
                    onClick={onDeclineIncoming}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <span className="w-14 h-14 rounded-full bg-rose-600 group-hover:bg-rose-500 flex items-center justify-center shadow-lg">
                      <PhoneOff className="w-6 h-6 text-white" />
                    </span>
                    <span className="text-xs text-slate-300">Decline</span>
                  </button>

                  <button
                    onClick={onAnswerIncoming}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <span className="w-14 h-14 rounded-full bg-emerald-600 group-hover:bg-emerald-500 flex items-center justify-center shadow-lg">
                      <PhoneIncoming className="w-6 h-6 text-white" />
                    </span>
                    <span className="text-xs text-slate-300">Answer</span>
                  </button>
                </div>
              </div>
            )}

            {/* VOLUME HUD */}
            {volumeHudVisible && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 z-40 bg-black/80 border border-white/15 rounded-2xl px-2.5 py-3 flex flex-col items-center gap-2">
                <Volume2 className="w-4 h-4 text-amber-400" />
                <div className="w-1.5 h-24 bg-slate-800 rounded-full overflow-hidden flex items-end">
                  <div
                    className="w-full bg-amber-400 transition-all"
                    style={{ height: `${quickSettings.volume}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-white tabular-nums">{quickSettings.volume}</span>
              </div>
            )}

            {/* TOAST NOTIFICATION */}
            {toastMessage && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-40 bg-black/85 border border-white/15 text-white text-[11px] font-medium px-3.5 py-1.5 rounded-full whitespace-nowrap shadow-lg">
                {toastMessage}
              </div>
            )}
          </div>

          {/* ANDROID-STYLE 3-BUTTON NAVIGATION BAR */}
          {powerState !== 'booting' && (
            <div className="h-10 bg-black/95 border-t border-white/10 flex items-center justify-around px-6 shrink-0 z-30">
              <button
                onClick={() => {
                  setShadeOpen(false);
                  if (drawerOpen) {
                    closeAppDrawer();
                    return;
                  }
                  onBack();
                }}
                aria-label="Back"
                className="w-12 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 active:scale-90 transition-all"
              >
                <span className="w-0 h-0 border-y-[5px] border-y-transparent border-r-[8px] border-r-current" />
              </button>

              <button
                onClick={() => {
                  setShadeOpen(false);
                  closeAppDrawer();
                  onGoHome();
                }}
                aria-label="Home"
                className="w-12 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 active:scale-90 transition-all"
              >
                <span className="w-3.5 h-3.5 rounded-full border-2 border-current" />
              </button>

              <button
                onClick={() => {
                  setShadeOpen(false);
                  closeAppDrawer();
                  onOpenRecents();
                }}
                aria-label="Recents"
                className="w-12 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 active:scale-90 transition-all"
              >
                <span className="w-3.5 h-3.5 rounded-[3px] border-2 border-current" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    </MotionConfig>
  );
};
