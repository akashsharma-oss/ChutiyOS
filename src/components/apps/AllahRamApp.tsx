import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  BellRing,
  Clock,
  Flag,
  Globe2,
  Hourglass,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { playAlarmChime } from '../../utils/audio';

interface AllahRamAppProps {
  volume: number;
  onLog: (subsystem: 'KERNEL' | 'LVGL' | 'WLROOTS', message: string) => void;
  onToast: (msg: string) => void;
}

type ClockTab = 'alarm' | 'world' | 'stopwatch' | 'timer';
type AlarmTone = 'chime' | 'bell' | 'beep';

interface AlarmEntry {
  id: string;
  hour24: number;
  minute: number;
  label: string;
  days: number[]; // 0=Sun..6=Sat
  enabled: boolean;
  tone: AlarmTone;
}

interface WorldCity {
  id: string;
  city: string;
  region: string;
  timeZone: string;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const INITIAL_ALARMS: AlarmEntry[] = [
  {
    id: 'al_1',
    hour24: 5,
    minute: 30,
    label: 'Subah Chai & Wakeup',
    days: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    tone: 'chime',
  },
  {
    id: 'al_2',
    hour24: 7,
    minute: 15,
    label: 'Papa Attendance Call',
    days: [1, 2, 3, 4, 5],
    enabled: true,
    tone: 'bell',
  },
  {
    id: 'al_3',
    hour24: 9,
    minute: 0,
    label: 'Beat Sharma Ji Target',
    days: [1, 2, 3, 4, 5, 6],
    enabled: false,
    tone: 'beep',
  },
  {
    id: 'al_4',
    hour24: 23,
    minute: 30,
    label: 'Hostel Maggi Break',
    days: [0, 1, 2, 3, 4, 5, 6],
    enabled: false,
    tone: 'chime',
  },
];

const WORLD_CITIES: WorldCity[] = [
  { id: 'del', city: 'New Delhi', region: 'India · IST', timeZone: 'Asia/Kolkata' },
  { id: 'mak', city: 'Makkah', region: 'Saudi Arabia · AST', timeZone: 'Asia/Riyadh' },
  { id: 'dxb', city: 'Dubai', region: 'UAE · GST', timeZone: 'Asia/Dubai' },
  { id: 'lon', city: 'London', region: 'UK · GMT/BST', timeZone: 'Europe/London' },
  { id: 'tyo', city: 'Tokyo', region: 'Japan · JST', timeZone: 'Asia/Tokyo' },
];

function format12h(hour24: number, minute: number): { time: string; period: 'AM' | 'PM' } {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return {
    time: `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    period,
  };
}

function formatDaysSummary(days: number[]): string {
  if (days.length === 7) return 'Every day';
  if (days.length === 0) return 'Once';
  if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d))) return 'Weekdays';
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days.map((d) => names[d]).join(', ');
}

function formatStopwatch(ms: number): { main: string; centis: string } {
  const totalCs = Math.floor(ms / 10);
  const centis = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60) % 60;
  const hr = Math.floor(totalSec / 3600);
  const prefix = hr > 0 ? `${String(hr).padStart(2, '0')}:` : '';
  return {
    main: `${prefix}${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`,
    centis: String(centis).padStart(2, '0'),
  };
}

export const AllahRamApp: React.FC<AllahRamAppProps> = ({ volume, onLog, onToast }) => {
  const [tab, setTab] = useState<ClockTab>('alarm');
  const [now, setNow] = useState<Date>(() => new Date());
  const [use24h, setUse24h] = useState<boolean>(false);

  // Alarms State
  const [alarms, setAlarms] = useState<AlarmEntry[]>(INITIAL_ALARMS);
  const [addOpen, setAddOpen] = useState<boolean>(false);
  const [newHour, setNewHour] = useState<number>(6);
  const [newMinute, setNewMinute] = useState<number>(30);
  const [newLabel, setNewLabel] = useState<string>('Morning Wakeup');
  const [newDays, setNewDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [newTone, setNewTone] = useState<AlarmTone>('chime');

  // Ringing Alarm Overlay
  const [ringingAlert, setRingingAlert] = useState<{
    title: string;
    subtitle: string;
    tone: AlarmTone;
  } | null>(null);
  const lastTriggeredMinuteRef = useRef<string>('');

  // Stopwatch State
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [swElapsedMs, setSwElapsedMs] = useState<number>(0);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swStartRef = useRef<number>(0);
  const swBaseRef = useRef<number>(0);

  // Timer State
  const [timerInitialSec, setTimerInitialSec] = useState<number>(180); // 3 min default (Maggi)
  const [timerLeftSec, setTimerLeftSec] = useState<number>(180);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // 1-second wall-clock ticker + RTC alarm match
  useEffect(() => {
    const id = setInterval(() => {
      const current = new Date();
      setNow(current);
      const hh = current.getHours();
      const mm = current.getMinutes();
      const ss = current.getSeconds();
      const day = current.getDay();
      const minuteKey = `${current.getFullYear()}-${current.getMonth()}-${current.getDate()}-${hh}:${mm}`;

      if (ss === 0 && lastTriggeredMinuteRef.current !== minuteKey) {
        const matched = alarms.find(
          (a) =>
            a.enabled &&
            a.hour24 === hh &&
            a.minute === mm &&
            (a.days.length === 0 || a.days.includes(day))
        );
        if (matched) {
          lastTriggeredMinuteRef.current = minuteKey;
          setRingingAlert({
            title: matched.label || 'Allah Ram',
            subtitle: `${format12h(hh, mm).time} ${format12h(hh, mm).period} · RTC Alarm`,
            tone: matched.tone,
          });
          onLog('KERNEL', `RTC wake alarm fired: ${matched.label}`);
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [alarms, onLog]);

  // Chime loop while ringing overlay is open
  useEffect(() => {
    if (!ringingAlert) return;
    playAlarmChime(volume, ringingAlert.tone);
    const id = setInterval(() => {
      playAlarmChime(volume, ringingAlert.tone);
    }, 1800);
    return () => clearInterval(id);
  }, [ringingAlert, volume]);

  // Stopwatch RAF loop
  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now();
    let rafId = 0;
    const step = (ts: number) => {
      setSwElapsedMs(swBaseRef.current + (ts - swStartRef.current));
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [swRunning]);

  // Countdown Timer loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerLeftSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setRingingAlert({
            title: 'Timer Complete',
            subtitle: `${Math.floor(timerInitialSec / 60)}m ${timerInitialSec % 60}s countdown finished`,
            tone: 'bell',
          });
          onLog('LVGL', 'Allah Ram countdown timer finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerInitialSec, onLog]);

  const toggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const next = !a.enabled;
        onLog('KERNEL', `RTC alarm ${next ? 'armed' : 'disabled'}: ${a.label}`);
        return { ...a, enabled: next };
      })
    );
  };

  const deleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    onToast('Alarm deleted');
  };

  const handleSaveNewAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    const created: AlarmEntry = {
      id: `al_${Date.now()}`,
      hour24: newHour,
      minute: newMinute,
      label: newLabel.trim() || 'Allah Ram',
      days: newDays,
      enabled: true,
      tone: newTone,
    };
    setAlarms((prev) => [created, ...prev]);
    setAddOpen(false);
    const fmt = format12h(newHour, newMinute);
    onToast(`Alarm set for ${fmt.time} ${fmt.period}`);
    onLog('LVGL', `Scheduled alarm ${fmt.time} ${fmt.period} (${created.label})`);
  };

  const handleSnooze = () => {
    const snoozeDate = new Date(Date.now() + 5 * 60 * 1000);
    const sh = snoozeDate.getHours();
    const sm = snoozeDate.getMinutes();
    setAlarms((prev) => [
      {
        id: `snooze_${Date.now()}`,
        hour24: sh,
        minute: sm,
        label: `Snooze · ${ringingAlert?.title || 'Alarm'}`,
        days: [],
        enabled: true,
        tone: ringingAlert?.tone || 'chime',
      },
      ...prev,
    ]);
    setRingingAlert(null);
    onToast('Snoozed for 5 minutes');
  };

  const activeAlarmCount = alarms.filter((a) => a.enabled).length;

  // Analog Clock angles for World Clock tab
  const secDeg = now.getSeconds() * 6;
  const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hrDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;

  const swDisplay = formatStopwatch(swElapsedMs);
  const lapDeltas = useMemo(() => {
    return swLaps.map((total, idx) => {
      const prev = idx === swLaps.length - 1 ? 0 : swLaps[idx + 1];
      return { lapNum: swLaps.length - idx, split: total - prev, total };
    });
  }, [swLaps]);

  const timerPct = timerInitialSec > 0 ? (timerLeftSec / timerInitialSec) * 100 : 0;
  const timerRadius = 64;
  const timerCirc = 2 * Math.PI * timerRadius;
  const timerDashOffset = timerCirc * (1 - timerPct / 100);

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100 relative">
      {/* Top App Bar */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-700 flex items-center justify-center text-white shrink-0">
            <AlarmClock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">Allah Ram</div>
            <div className="text-[10px] font-mono text-indigo-300 tabular-nums">
              {activeAlarmCount} armed · 4.8 MB RSS
            </div>
          </div>
        </div>

        {tab === 'alarm' && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() =>
                setRingingAlert({
                  title: 'Subah Chai & Wakeup',
                  subtitle: 'Manual Test Ring · RTC Chime',
                  tone: 'chime',
                })
              }
              title="Test alarm chime"
              className="px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-medium text-slate-200 whitespace-nowrap"
            >
              Test
            </button>
            <button
              onClick={() => setAddOpen(true)}
              aria-label="Add alarm"
              className="w-8 h-8 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white flex items-center justify-center transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}

        {tab === 'world' && (
          <button
            onClick={() => setUse24h((v) => !v)}
            className="px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-mono text-slate-200 whitespace-nowrap"
          >
            {use24h ? '24H' : '12H'}
          </button>
        )}
      </div>

      {/* Main Content Viewport */}
      <div className="flex-1 overflow-y-auto p-3.5 os-scroll">
        {/* TAB 1: ALARM */}
        {tab === 'alarm' && (
          <div className="space-y-3">
            {/* Next Up Banner */}
            <div className="rounded-2xl bg-[#151A25] border border-white/10 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-400">Local System Time</div>
                <div className="text-2xl font-display font-bold text-white tabular-nums mt-0.5">
                  {now.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: !use24h,
                  })}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-indigo-300 font-medium">
                  {activeAlarmCount > 0 ? `${activeAlarmCount} active` : 'All off'}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
              </div>
            </div>

            {/* Alarms List */}
            <div className="space-y-2">
              {alarms.map((alarm) => {
                const f12 = format12h(alarm.hour24, alarm.minute);
                return (
                  <div
                    key={alarm.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      alarm.enabled
                        ? 'bg-[#151A25] border-indigo-500/35'
                        : 'bg-[#121620] border-white/5 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl font-display font-semibold text-white tabular-nums">
                            {use24h
                              ? `${String(alarm.hour24).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`
                              : f12.time}
                          </span>
                          {!use24h && (
                            <span className="text-xs font-mono text-indigo-300">{f12.period}</span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-slate-200 mt-0.5">
                          {alarm.label}
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5">
                          {formatDaysSummary(alarm.days)} · Tone: {alarm.tone}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => deleteAlarm(alarm.id)}
                          aria-label={`Delete ${alarm.label}`}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => toggleAlarm(alarm.id)}
                          role="switch"
                          aria-checked={alarm.enabled}
                          aria-label={`Toggle ${alarm.label}`}
                          className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                            alarm.enabled ? 'bg-indigo-500 justify-end' : 'bg-slate-700 justify-start'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: WORLD CLOCK */}
        {tab === 'world' && (
          <div className="space-y-4">
            {/* Analog + Digital Dial */}
            <div className="rounded-2xl bg-[#151A25] border border-white/10 p-4 flex flex-col items-center">
              <svg viewBox="0 0 120 120" className="w-28 h-28" aria-label="Analog clock">
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="#0B0E14"
                  stroke="#334155"
                  strokeWidth="2.5"
                />
                {Array.from({ length: 12 }).map((_, i) => {
                  const ang = (i * 30 * Math.PI) / 180;
                  const x1 = 60 + Math.sin(ang) * 44;
                  const y1 = 60 - Math.cos(ang) * 44;
                  const x2 = 60 + Math.sin(ang) * 49;
                  const y2 = 60 - Math.cos(ang) * 49;
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={i % 3 === 0 ? '#818CF8' : '#64748B'}
                      strokeWidth={i % 3 === 0 ? '2' : '1.2'}
                      strokeLinecap="round"
                    />
                  );
                })}
                {/* Hour Hand */}
                <line
                  x1="60"
                  y1="60"
                  x2="60"
                  y2="30"
                  stroke="#F8FAFC"
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform={`rotate(${hrDeg} 60 60)`}
                />
                {/* Minute Hand */}
                <line
                  x1="60"
                  y1="60"
                  x2="60"
                  y2="20"
                  stroke="#CBD5E1"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  transform={`rotate(${minDeg} 60 60)`}
                />
                {/* Second Hand */}
                <line
                  x1="60"
                  y1="68"
                  x2="60"
                  y2="16"
                  stroke="#F59E0B"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  transform={`rotate(${secDeg} 60 60)`}
                />
                <circle cx="60" cy="60" r="3.2" fill="#F59E0B" />
              </svg>

              <div className="text-2xl font-display font-bold text-white tabular-nums mt-2">
                {now.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: !use24h,
                })}
              </div>
              <div className="text-[11px] text-slate-400">
                {now.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
            </div>

            {/* World Cities */}
            <div className="space-y-2">
              {WORLD_CITIES.map((c) => {
                const cityTime = now.toLocaleTimeString('en-US', {
                  timeZone: c.timeZone,
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: !use24h,
                });
                const cityDay = now.toLocaleDateString('en-US', {
                  timeZone: c.timeZone,
                  weekday: 'short',
                  day: 'numeric',
                });
                return (
                  <div
                    key={c.id}
                    className="rounded-xl bg-[#151A25] border border-white/10 px-3.5 py-2.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{c.city}</div>
                      <div className="text-[10.5px] text-slate-400">
                        {c.region} · {cityDay}
                      </div>
                    </div>
                    <div className="text-base font-mono font-bold text-indigo-300 tabular-nums">
                      {cityTime}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: STOPWATCH */}
        {tab === 'stopwatch' && (
          <div className="flex flex-col h-full justify-between space-y-4">
            <div className="rounded-2xl bg-[#151A25] border border-white/10 p-6 text-center mt-2">
              <div className="text-[11px] text-slate-400 mb-1">Elapsed Time</div>
              <div className="font-mono font-bold text-white tabular-nums flex items-baseline justify-center">
                <span className="text-4xl">{swDisplay.main}</span>
                <span className="text-xl text-indigo-400 ml-1">.{swDisplay.centis}</span>
              </div>

              <div className="flex items-center justify-center gap-3 mt-5">
                <button
                  onClick={() => {
                    if (swRunning) {
                      swBaseRef.current = swElapsedMs;
                      setSwRunning(false);
                    } else {
                      setSwRunning(true);
                    }
                  }}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                    swRunning
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                  }`}
                >
                  {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{swRunning ? 'Pause' : swElapsedMs > 0 ? 'Resume' : 'Start'}</span>
                </button>

                {swRunning ? (
                  <button
                    onClick={() => setSwLaps((prev) => [swElapsedMs, ...prev])}
                    className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Lap</span>
                  </button>
                ) : (
                  <button
                    disabled={swElapsedMs === 0}
                    onClick={() => {
                      swBaseRef.current = 0;
                      setSwElapsedMs(0);
                      setSwLaps([]);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-white font-semibold text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 os-scroll">
              {lapDeltas.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-6">
                  Tap Lap while running to record splits.
                </div>
              ) : (
                lapDeltas.map((lap) => {
                  const sFmt = formatStopwatch(lap.split);
                  const tFmt = formatStopwatch(lap.total);
                  return (
                    <div
                      key={lap.lapNum}
                      className="rounded-xl bg-[#151A25] border border-white/5 px-3 py-2 flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <span className="text-slate-400">Lap {String(lap.lapNum).padStart(2, '0')}</span>
                      <span className="text-indigo-300">
                        +{sFmt.main}.{sFmt.centis}
                      </span>
                      <span className="text-white font-semibold">
                        {tFmt.main}.{tFmt.centis}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TIMER */}
        {tab === 'timer' && (
          <div className="flex flex-col items-center justify-between h-full py-2 space-y-4">
            {/* Circular Progress Ring */}
            <div className="relative flex items-center justify-center mt-2">
              <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={timerRadius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={timerRadius}
                  fill="none"
                  stroke={timerLeftSec <= 10 && timerRunning ? '#F59E0B' : '#6366F1'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={timerCirc}
                  strokeDashoffset={timerDashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-mono font-bold text-white tabular-nums">
                  {String(Math.floor(timerLeftSec / 60)).padStart(2, '0')}:
                  {String(timerLeftSec % 60).padStart(2, '0')}
                </span>
                <span className="text-[10.5px] text-slate-400 mt-0.5">
                  {timerRunning ? 'Counting down' : 'Ready'}
                </span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="w-full space-y-2">
              <div className="text-[11px] text-slate-400 text-center">Quick Presets</div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '1m', sec: 60 },
                  { label: '3m Chai', sec: 180 },
                  { label: '5m', sec: 300 },
                  { label: '10m', sec: 600 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerInitialSec(preset.sec);
                      setTimerLeftSec(preset.sec);
                    }}
                    className={`py-2 px-1 rounded-xl border text-[11px] font-semibold transition-colors ${
                      timerInitialSec === preset.sec
                        ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                        : 'bg-[#151A25] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fine Adjust & Controls */}
            <div className="w-full space-y-2.5">
              {!timerRunning && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      const next = Math.max(15, timerLeftSec - 30);
                      setTimerInitialSec(next);
                      setTimerLeftSec(next);
                    }}
                    className="py-2 rounded-xl bg-[#151A25] border border-white/10 text-xs font-mono text-slate-300 hover:text-white"
                  >
                    -30s
                  </button>
                  <button
                    onClick={() => {
                      const next = Math.min(3599, timerLeftSec + 30);
                      setTimerInitialSec(next);
                      setTimerLeftSec(next);
                    }}
                    className="py-2 rounded-xl bg-[#151A25] border border-white/10 text-xs font-mono text-slate-300 hover:text-white"
                  >
                    +30s
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  disabled={timerLeftSec === 0}
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`flex-1 py-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                    timerRunning
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                  }`}
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
                </button>
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerLeftSec(timerInitialSec);
                  }}
                  aria-label="Reset timer"
                  className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Thumb Navigation Bar */}
      <div className="grid grid-cols-4 bg-[#151A25] border-t border-white/10 shrink-0">
        {(
          [
            { id: 'alarm', label: 'Alarm', icon: <AlarmClock className="w-4 h-4" /> },
            { id: 'world', label: 'World', icon: <Globe2 className="w-4 h-4" /> },
            { id: 'stopwatch', label: 'Stopwatch', icon: <Clock className="w-4 h-4" /> },
            { id: 'timer', label: 'Timer', icon: <Hourglass className="w-4 h-4" /> },
          ] as Array<{ id: ClockTab; label: string; icon: React.ReactNode }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ADD ALARM SHEET */}
      {addOpen && (
        <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-end">
          <form
            onSubmit={handleSaveNewAlarm}
            className="w-full rounded-t-3xl bg-[#151A25] border-t border-white/15 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">New Allah Ram</span>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/10 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10.5px] text-slate-400 block mb-1">Hour (0–23)</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={newHour}
                  onChange={(e) => setNewHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm font-mono text-white text-center tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10.5px] text-slate-400 block mb-1">Minute (0–59)</label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={newMinute}
                  onChange={(e) =>
                    setNewMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                  }
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm font-mono text-white text-center tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="text-[10.5px] text-slate-400 block mb-1">Label</label>
              <input
                type="text"
                maxLength={40}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Alarm label..."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10.5px] text-slate-400 block mb-1.5">Repeat Days</label>
              <div className="grid grid-cols-7 gap-1">
                {DAY_LABELS.map((dLabel, idx) => {
                  const active = newDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setNewDays((prev) =>
                          prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()
                        )
                      }
                      className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-indigo-500 text-white'
                          : 'bg-[#0B0E14] border border-white/10 text-slate-400'
                      }`}
                    >
                      {dLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10.5px] text-slate-400 block mb-1.5">Alarm Tone</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['chime', 'bell', 'beep'] as AlarmTone[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setNewTone(t);
                      playAlarmChime(volume, t);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-medium capitalize border ${
                      newTone === t
                        ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                        : 'bg-[#0B0E14] border-white/10 text-slate-400'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold"
            >
              Save Alarm
            </button>
          </form>
        </div>
      )}

      {/* RINGING ALARM / TIMER MODAL */}
      {ringingAlert && (
        <div className="absolute inset-0 z-40 bg-gradient-to-b from-indigo-950/95 via-[#0E121A]/95 to-black/95 backdrop-blur-md p-6 flex flex-col justify-between text-center">
          <div className="mt-10 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 mx-auto flex items-center justify-center">
              <BellRing className="w-8 h-8" />
            </div>
            <div className="text-xs font-mono text-indigo-300">{ringingAlert.subtitle}</div>
            <h2 className="text-2xl font-display font-bold text-white">{ringingAlert.title}</h2>
          </div>

          <div className="space-y-2.5 mb-4">
            <button
              onClick={handleSnooze}
              className="w-full py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
            >
              Snooze 5 Minutes
            </button>
            <button
              onClick={() => setRingingAlert(null)}
              className="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
