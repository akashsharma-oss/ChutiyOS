export type AppId =
  | 'camera'
  | 'chugli'
  | 'daat'
  | 'aukaat'
  | 'paisa_udao'
  | 'paisa_kamao'
  | 'roshni'
  | 'sangeet'
  | 'uski_yaadein'
  | 'indradev'
  | 'tareekh'
  | 'manzil'
  | 'almira'
  | 'mujra'
  | 'utube'
  | 'doordarshan'
  | 'akhwar'
  | 'chai_cheeni'
  | 'sabji'
  | 'allah_ram';

export type PowerState = 'booting' | 'locked' | 'home' | 'app' | 'recents';

export type CpuGovernor = 'powersave' | 'balanced' | 'performance';

export type MemoryPressureLevel = 'nominal' | 'warning' | 'critical';

export type MemoryPressurePhase = 'idle' | 'spiking' | 'mitigated';

export interface MemoryPressureReport {
  level: Exclude<MemoryPressureLevel, 'nominal'>;
  timestamp: string;
  peakRamMb: number;
  finalRamMb: number;
  reclaimedMb: number;
  suspendedCount: number;
  suspendedNames: string[];
  compactedMb: number;
}

export type TorchMode = 'steady' | 'strobe' | 'sos';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  notes: number[];
  waveform: OscillatorType;
  accent: string;
}

export interface UpiTransaction {
  id: string;
  app: 'Paisa Udao' | 'Paisa Kamao';
  direction: 'debit' | 'credit';
  counterparty: string;
  upiId: string;
  amount: number;
  note: string;
  time: string;
}

export interface OsProcess {
  pid: number;
  name: string;
  binary: string;
  appId?: AppId;
  ramMb: number;
  cpuPct: number;
  isKernel: boolean;
  state: 'running' | 'sleeping' | 'suspended';
}

export interface ChatMessage {
  id: string;
  sender: 'in' | 'out';
  text: string;
  time: string;
  reaction?: string;
}

export interface ChatThread {
  id: string;
  name: string;
  relation: string;
  initials: string;
  accentColor: string;
  unread: number;
  messages: ChatMessage[];
}

export interface CallRecord {
  id: string;
  name: string;
  number: string;
  type: 'missed' | 'incoming' | 'outgoing';
  time: string;
  duration: string;
  note?: string;
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  filterName: string;
  timestamp: string;
  sizeKb: number;
  caption?: string;
  favorite?: boolean;
}

export interface KernelLogEntry {
  id: string;
  uptime: string;
  subsystem: 'KERNEL' | 'WLROOTS' | 'LVGL' | 'V4L2' | 'RIL' | 'SQLITE';
  message: string;
}

export interface QuickSettingsState {
  wifi: boolean;
  mobileData: boolean;
  bluetooth: boolean;
  flashlight: boolean;
  powerSaver: boolean;
  brightness: number; // 30 - 100
  volume: number; // 0 - 100
}

export interface CalendarEvent {
  id: string;
  dateKey: string; // YYYY-MM-DD
  title: string;
  time: string;
  category: 'hearing' | 'chai' | 'chugli' | 'tech';
  done?: boolean;
}

export interface CppSourceFile {
  path: string;
  title: string;
  appId?: AppId;
  summary: string;
  code: string;
}
