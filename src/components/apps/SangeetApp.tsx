import React from 'react';
import { Disc3, Music2, Pause, Play, Repeat, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { MusicTrack } from '../../types/os';

interface SangeetAppProps {
  tracks: MusicTrack[];
  currentTrackId: string;
  isPlaying: boolean;
  progressSec: number;
  repeatOne: boolean;
  volume: number;
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleRepeat: () => void;
  onSeek: (sec: number) => void;
}

export const SangeetApp: React.FC<SangeetAppProps> = ({
  tracks,
  currentTrackId,
  isPlaying,
  progressSec,
  repeatOne,
  volume,
  onSelectTrack,
  onTogglePlay,
  onNext,
  onPrev,
  onToggleRepeat,
  onSeek,
}) => {
  const activeTrack = tracks.find((t) => t.id === currentTrackId) || tracks[0];

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Sangeet</div>
          <div className="text-[10px] font-mono text-rose-400">
            minimp3 + TinyALSA · 12.6 MB RSS
          </div>
        </div>
        <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400 tabular-nums">
          <Volume2 className="w-3 h-3 text-amber-400" />
          {volume}%
        </span>
      </div>

      {/* Now Playing Card */}
      <div
        className="m-3 p-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#191F2E] to-[#10141E] space-y-3"
        style={{ boxShadow: isPlaying ? `0 8px 30px -10px ${activeTrack.accent}55` : undefined }}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-white/15 ${
              isPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
            }`}
            style={{ backgroundColor: activeTrack.accent }}
          >
            <Disc3 className="w-8 h-8 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-display font-bold text-white truncate">
              {activeTrack.title}
            </div>
            <div className="text-xs text-slate-300 truncate">{activeTrack.artist}</div>
            <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
              {activeTrack.album} · {activeTrack.bpm} BPM
            </div>
          </div>
        </div>

        {/* Scrubber */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={activeTrack.durationSec}
            value={progressSec}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="w-full accent-rose-500 h-1.5"
          />
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
            <span>{formatTime(progressSec)}</span>
            <span>{formatTime(activeTrack.durationSec)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            onClick={onToggleRepeat}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              repeatOne
                ? 'bg-rose-500/20 text-rose-400'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            title="Toggle Repeat Track"
          >
            <Repeat className="w-4 h-4" />
          </button>

          <button
            onClick={onPrev}
            aria-label="Previous Track"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-200 hover:bg-white/10 active:scale-90 transition-all"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-12 h-12 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center shadow-lg active:scale-95 transition-all"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            onClick={onNext}
            aria-label="Next Track"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-200 hover:bg-white/10 active:scale-90 transition-all"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <div className="w-9 text-center text-[10px] font-mono text-slate-500">PCM</div>
        </div>
      </div>

      {/* Playlist Queue */}
      <div className="px-3.5 pb-1.5 text-[11px] font-medium text-slate-400">
        /media/music Queue ({tracks.length})
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5 os-scroll">
        {tracks.map((track) => {
          const isSelected = track.id === activeTrack.id;
          return (
            <button
              key={track.id}
              onClick={() => onSelectTrack(track.id)}
              className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                isSelected
                  ? 'bg-[#1A2130] border-rose-500/40'
                  : 'bg-[#131823] border-white/5 hover:bg-[#181F2D]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: track.accent }}
                >
                  <Music2 className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{track.title}</div>
                  <div className="text-[10px] text-slate-400 truncate">{track.artist}</div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                {formatTime(track.durationSec)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
