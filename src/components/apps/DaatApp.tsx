import React, { useEffect, useState } from 'react';
import { Delete, Mic, MicOff, Phone, PhoneIncoming, PhoneMissed, PhoneOff, PhoneOutgoing, Volume2 } from 'lucide-react';
import { CallRecord } from '../../types/os';
import { BAAP_KI_DAAT_LINES, QUICK_CONTACTS } from '../../data/initialOsData';
import { playDtmfTone } from '../../utils/audio';

interface DaatAppProps {
  callLogs: CallRecord[];
  volume: number;
  activeCallTarget: string | null;
  onStartCall: (targetName: string, number: string) => void;
  onEndCall: (durationFormatted: string) => void;
  onLog: (subsystem: 'RIL' | 'LVGL', message: string) => void;
}

const KEYPAD_KEYS = [
  { digit: '1', sub: '' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
];

export const DaatApp: React.FC<DaatAppProps> = ({
  callLogs,
  volume,
  activeCallTarget,
  onStartCall,
  onEndCall,
  onLog,
}) => {
  const [tab, setTab] = useState<'keypad' | 'recents' | 'contacts'>('keypad');
  const [dialNumber, setDialNumber] = useState('');
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);

  useEffect(() => {
    if (!activeCallTarget) {
      setCallSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCallTarget]);

  const formatDuration = (sec: number) => {
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  if (activeCallTarget) {
    const quoteIdx = Math.floor(callSeconds / 4) % BAAP_KI_DAAT_LINES.length;
    return (
      <div className="flex flex-col justify-between h-full bg-gradient-to-b from-[#3B0A10] via-[#1C080C] to-[#0B0C10] text-white p-5">
        <div className="text-center mt-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
            TinyALSA PCM · Active Lecture
          </div>
          <div className="text-2xl font-display font-bold mt-2 text-white">{activeCallTarget}</div>
          <div className="text-sm font-mono text-rose-200/90 mt-1 tabular-nums">
            {formatDuration(callSeconds)}
          </div>
        </div>

        {/* Simulated Audio Waveform & Lecture Subtitle */}
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-1.5 h-8">
            {[0.4, 0.9, 0.6, 1, 0.75, 0.5, 0.85, 0.45].map((h, i) => (
              <span
                key={i}
                className="w-1 bg-rose-400/90 rounded-full transition-all duration-150"
                style={{
                  height: `${Math.max(6, ((callSeconds + i) % 3 === 0 ? h * 28 : h * 14))}px`,
                }}
              />
            ))}
          </div>

          <div className="bg-black/45 border border-rose-400/20 rounded-xl p-3.5 text-center">
            <p className="text-xs leading-relaxed text-amber-200 font-medium">
              {BAAP_KI_DAAT_LINES[quoteIdx]}
            </p>
          </div>
        </div>

        {/* Call Controls */}
        <div className="space-y-5 mb-2">
          <div className="grid grid-cols-2 gap-3 px-6">
            <button
              onClick={() => {
                setMuted((m) => !m);
                onLog('RIL', `Microphone ${!muted ? 'muted' : 'unmuted'}`);
              }}
              className={`py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px] border transition-colors ${
                muted
                  ? 'bg-white text-slate-950 border-white font-semibold'
                  : 'bg-white/10 text-slate-200 border-white/10 hover:bg-white/15'
              }`}
            >
              {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{muted ? 'Muted' : 'Mute'}</span>
            </button>

            <button
              onClick={() => {
                setSpeaker((s) => !s);
                onLog('RIL', `Audio route: ${!speaker ? 'Speakerphone' : 'Earpiece'}`);
              }}
              className={`py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px] border transition-colors ${
                speaker
                  ? 'bg-white text-slate-950 border-white font-semibold'
                  : 'bg-white/10 text-slate-200 border-white/10 hover:bg-white/15'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>Speaker</span>
            </button>
          </div>

          <div className="flex justify-center">
            <button
              onClick={() => onEndCall(formatDuration(callSeconds))}
              aria-label="Hang up"
              className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            >
              <PhoneOff className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Baap ki Daat</div>
          <div className="text-[10px] font-mono text-rose-400 tabular-nums">
            14 Missed Calls · RIL /dev/ttyUSB0
          </div>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 p-1 bg-[#11151E] border-b border-white/10 text-xs">
        {(['keypad', 'recents', 'contacts'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`py-1.5 rounded-md font-medium capitalize transition-colors ${
              tab === t ? 'bg-[#1F2737] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'keypad' && (
        <div className="flex-1 flex flex-col justify-between p-3">
          <div className="h-12 flex items-center justify-between px-2 border-b border-white/10">
            <span className="text-xl font-mono tracking-wider text-white truncate tabular-nums">
              {dialNumber || 'Papa'}
            </span>
            {dialNumber && (
              <button
                onClick={() => setDialNumber((d) => d.slice(0, -1))}
                aria-label="Backspace"
                className="p-2 text-slate-400 hover:text-white"
              >
                <Delete className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 px-3 my-2">
            {KEYPAD_KEYS.map((k) => (
              <button
                key={k.digit}
                onClick={() => {
                  playDtmfTone(k.digit, volume);
                  setDialNumber((prev) => (prev.length < 15 ? prev + k.digit : prev));
                }}
                className="h-11 rounded-xl bg-[#181E2B] hover:bg-[#222A3C] active:scale-95 transition-all flex flex-col items-center justify-center"
              >
                <span className="text-base font-semibold text-white leading-none">{k.digit}</span>
                {k.sub && <span className="text-[8px] text-slate-400 tracking-widest mt-0.5">{k.sub}</span>}
              </button>
            ))}
          </div>

          <div className="flex justify-center pb-1">
            <button
              onClick={() => onStartCall(dialNumber || 'Papa', dialNumber || '+91 98100 00001')}
              aria-label="Call"
              className="w-13 h-13 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            >
              <Phone className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      )}

      {tab === 'recents' && (
        <div className="flex-1 overflow-y-auto os-scroll divide-y divide-white/5">
          {callLogs.map((log) => (
            <button
              key={log.id}
              onClick={() => onStartCall(log.name, log.number)}
              className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {log.type === 'missed' && <PhoneMissed className="w-4 h-4 text-rose-400 shrink-0" />}
                {log.type === 'incoming' && <PhoneIncoming className="w-4 h-4 text-emerald-400 shrink-0" />}
                {log.type === 'outgoing' && <PhoneOutgoing className="w-4 h-4 text-sky-400 shrink-0" />}
                <div className="min-w-0">
                  <div className={`text-xs font-semibold truncate ${log.type === 'missed' ? 'text-rose-300' : 'text-white'}`}>
                    {log.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {log.note || log.number} · {log.duration}
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-slate-500 tabular-nums shrink-0">{log.time}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'contacts' && (
        <div className="flex-1 overflow-y-auto os-scroll divide-y divide-white/5">
          {QUICK_CONTACTS.map((c) => (
            <button
              key={c.name}
              onClick={() => onStartCall(c.name, c.number)}
              className="w-full text-left px-3.5 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-white">{c.name}</div>
                <div className="text-[10px] text-slate-400">{c.label}</div>
              </div>
              <span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Phone className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
