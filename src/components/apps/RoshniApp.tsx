import React from 'react';
import { Flashlight, Power, SunMedium, Zap } from 'lucide-react';
import { TorchMode } from '../../types/os';
import { playTorchClickSound } from '../../utils/audio';

interface RoshniAppProps {
  torchOn: boolean;
  torchBrightness: number; // 20 - 100
  torchMode: TorchMode;
  volume: number;
  onToggleTorch: () => void;
  onChangeBrightness: (level: number) => void;
  onChangeMode: (mode: TorchMode) => void;
  onLog: (subsystem: 'KERNEL' | 'LVGL', message: string) => void;
}

export const RoshniApp: React.FC<RoshniAppProps> = ({
  torchOn,
  torchBrightness,
  torchMode,
  volume,
  onToggleTorch,
  onChangeBrightness,
  onChangeMode,
  onLog,
}) => {
  const pwmValue = torchOn ? Math.round((torchBrightness * 255) / 100) : 0;

  return (
    <div
      className={`flex flex-col justify-between h-full transition-colors duration-300 p-4 ${
        torchOn
          ? 'bg-gradient-to-b from-amber-500/20 via-[#121620] to-[#0B0E14]'
          : 'bg-[#0B0E14]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <div className="text-sm font-semibold text-white">Roshni</div>
          <div className="text-[10px] font-mono text-amber-400 tabular-nums">
            /sys/class/leds/torch · PWM {pwmValue}/255
          </div>
        </div>
        <span className="text-[11px] font-mono text-slate-400">4.2 MB RSS</span>
      </div>

      {/* Central Torch Power Control */}
      <div className="flex flex-col items-center justify-center my-auto space-y-5">
        <div className="relative flex items-center justify-center">
          {torchOn && (
            <div
              className="absolute w-44 h-44 rounded-full bg-amber-300/25 blur-2xl pointer-events-none transition-opacity"
              style={{ opacity: torchBrightness / 100 }}
            />
          )}
          <button
            onClick={() => {
              playTorchClickSound(volume);
              onToggleTorch();
              onLog(
                'KERNEL',
                `echo ${!torchOn ? Math.round((torchBrightness * 255) / 100) : 0} > /sys/class/leds/torch/brightness`
              );
            }}
            aria-label={torchOn ? 'Turn off Roshni torch' : 'Turn on Roshni torch'}
            className={`relative w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center transition-all active:scale-95 ${
              torchOn
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_50px_rgba(251,191,36,0.5)]'
                : 'bg-[#161B26] border-white/15 text-slate-300 hover:border-amber-400/50'
            }`}
          >
            <Power className="w-9 h-9 mb-1" />
            <span className="text-xs font-bold tracking-wide uppercase">
              {torchOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="text-center">
          <div className="text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5">
            <Flashlight className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {torchOn
                ? `${torchMode.toUpperCase()} BEAM · ${torchBrightness}%`
                : 'Tap to illuminate'}
            </span>
          </div>
        </div>
      </div>

      {/* Brightness & Strobe/SOS Controls */}
      <div className="space-y-3">
        <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <SunMedium className="w-3.5 h-3.5 text-amber-400" />
              LED Intensity
            </span>
            <span className="font-mono text-amber-300 tabular-nums">{torchBrightness}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={torchBrightness}
            onChange={(e) => onChangeBrightness(Number(e.target.value))}
            className="w-full accent-amber-400"
          />
        </div>

        <div className="p-1.5 rounded-xl bg-[#151A25] border border-white/10 grid grid-cols-3 gap-1">
          {(['steady', 'strobe', 'sos'] as TorchMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => {
                onChangeMode(mode);
                onLog('LVGL', `Roshni beam mode -> "${mode}"`);
              }}
              className={`py-2 rounded-lg text-[11px] font-semibold uppercase flex items-center justify-center gap-1 transition-colors ${
                torchMode === mode
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode === 'strobe' && <Zap className="w-3 h-3" />}
              <span>{mode}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
