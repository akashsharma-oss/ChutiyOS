import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Pause,
  Play,
  Search,
  ThumbsUp,
  Tv,
  X,
} from 'lucide-react';

interface UtubeAppProps {
  onLog: (subsystem: 'LVGL' | 'WLROOTS', message: string) => void;
  onToast: (msg: string) => void;
}

type VideoCategory = 'All' | 'C++20' | 'Vlogs' | 'Music' | 'Tech';

interface VideoItem {
  id: string;
  title: string;
  channel: string;
  views: string;
  durationSec: number;
  category: Exclude<VideoCategory, 'All'>;
  thumbnail: string;
  accent: string;
  likes: number;
  summary: string;
}

const U_TUBE_VIDEOS: VideoItem[] = [
  {
    id: 'vid_1',
    title: 'Zero-Allocation LVGL Widgets in C++20 (No JVM!)',
    channel: 'Sharma Ji Kernel Labs',
    views: '142K views · 2d ago',
    durationSec: 485,
    category: 'C++20',
    thumbnail: '/src/assets/images/utube_cpp_desk_1795436226858.jpg',
    accent: 'from-rose-600/30 to-amber-500/20',
    likes: 8420,
    summary: 'How ChutiyOS renders 60 FPS mobile surfaces in under 35 MB RAM without ART.',
  },
  {
    id: 'vid_2',
    title: 'Delhi Metro Morning Commute at 6:15 AM (35mm)',
    channel: 'Dilli Safarnama',
    views: '88K views · 1w ago',
    durationSec: 312,
    category: 'Vlogs',
    thumbnail: '/src/assets/images/akhwar_city_skyline_1795436226792.jpg',
    accent: 'from-sky-500/30 to-indigo-600/20',
    likes: 4190,
    summary: 'Golden hour skyline crossing Yamuna Bank before rush hour hits.',
  },
  {
    id: 'vid_3',
    title: 'Hostel Rooftop Acoustic Lo-Fi Session (Kulhad Edition)',
    channel: 'Midnight Mohalla',
    views: '310K views · 3w ago',
    durationSec: 640,
    category: 'Music',
    thumbnail: '/src/assets/images/mujra_chai_reel_1795436227433.jpg',
    accent: 'from-amber-500/30 to-rose-600/20',
    likes: 15300,
    summary: 'Unplugged monsoon rooftop jam recorded on a 1.1 GHz pocket rig.',
  },
  {
    id: 'vid_4',
    title: 'Why 1 GB RAM Phones Fly When You Ditch Bloatware',
    channel: 'Byte Desi',
    views: '509K views · 5d ago',
    durationSec: 542,
    category: 'Tech',
    thumbnail: '/src/assets/images/mujra_neon_rickshaw_1795436228041.jpg',
    accent: 'from-emerald-500/30 to-cyan-600/20',
    likes: 22100,
    summary: 'Comparing Linux-Micro + wlroots frame pacing against 6 GB commercial skins.',
  },
];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const UtubeApp: React.FC<UtubeAppProps> = ({ onLog, onToast }) => {
  const [category, setCategory] = useState<VideoCategory>('All');
  const [query, setQuery] = useState<string>('');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [quality, setQuality] = useState<'360p' | '480p' | '720p'>('480p');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [subscribedChannels, setSubscribedChannels] = useState<string[]>([]);
  const [commentsByVid, setCommentsByVid] = useState<Record<string, string[]>>({
    vid_1: ['Sharma ji ke bete ne bhi like kiya yeh video!'],
  });
  const [commentInput, setCommentInput] = useState<string>('');

  const activeVideo = U_TUBE_VIDEOS.find((v) => v.id === activeVideoId) || null;

  useEffect(() => {
    if (!playing || !activeVideo) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= activeVideo.durationSec) {
          setPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, activeVideo]);

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return U_TUBE_VIDEOS.filter((v) => {
      if (category !== 'All' && v.category !== category) return false;
      if (q && !v.title.toLowerCase().includes(q) && !v.channel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, query]);

  const handleOpenVideo = (vid: VideoItem) => {
    setActiveVideoId(vid.id);
    setElapsedSec(12);
    setPlaying(true);
    onLog('WLROOTS', `uTube FFmpeg H.264 stream started: "${vid.title}" (${quality})`);
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideo || !commentInput.trim()) return;
    setCommentsByVid((prev) => ({
      ...prev,
      [activeVideo.id]: [commentInput.trim(), ...(prev[activeVideo.id] || [])],
    }));
    setCommentInput('');
    onToast('Comment added');
  };

  if (activeVideo) {
    const isLiked = likedIds.includes(activeVideo.id);
    const isSaved = savedIds.includes(activeVideo.id);
    const isSub = subscribedChannels.includes(activeVideo.channel);
    const progressPct = Math.min(100, (elapsedSec / activeVideo.durationSec) * 100);
    const vidComments = commentsByVid[activeVideo.id] || [];

    return (
      <div className="flex flex-col h-full bg-[#0B0E14] text-slate-100">
        {/* Top Bar */}
        <div className="px-3 py-2 bg-[#141821] border-b border-white/10 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              setPlaying(false);
              setActiveVideoId(null);
            }}
            className="flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>uTube</span>
          </button>

          <div className="flex items-center gap-1">
            {(['360p', '480p', '720p'] as const).map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuality(q);
                  onLog('LVGL', `uTube stream quality switched -> ${q}`);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                  quality === q
                    ? 'bg-red-600 text-white font-semibold'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Video Viewport */}
        <div className="relative aspect-video w-full bg-black overflow-hidden shrink-0">
          <img
            src={activeVideo.thumbnail}
            alt={activeVideo.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-700 ${
              playing ? 'scale-105' : 'scale-100 opacity-80'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />

          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause video' : 'Play video'}
            className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-red-600/90 hover:bg-red-500 text-white flex items-center justify-center shadow-xl"
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <div className="absolute bottom-2 left-3 right-3 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-white tabular-nums">
              <span>{formatDuration(elapsedSec)}</span>
              <span>{formatDuration(activeVideo.durationSec)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={activeVideo.durationSec}
              value={elapsedSec}
              onChange={(e) => setElapsedSec(Number(e.target.value))}
              className="w-full h-1 accent-red-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Details & Comments */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 os-scroll">
          <div>
            <h3 className="text-xs font-semibold text-white leading-snug">{activeVideo.title}</h3>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {activeVideo.views} · {quality} H.264 ({progressPct.toFixed(0)}%)
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 py-2 border-y border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{activeVideo.channel}</div>
              <div className="text-[10px] text-slate-400">{activeVideo.summary}</div>
            </div>
            <button
              onClick={() => {
                setSubscribedChannels((prev) =>
                  prev.includes(activeVideo.channel)
                    ? prev.filter((c) => c !== activeVideo.channel)
                    : [...prev, activeVideo.channel]
                );
              }}
              className={`px-3 py-1.5 rounded-lg text-[10.5px] font-semibold shrink-0 transition-colors ${
                isSub
                  ? 'bg-white/15 text-slate-200'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              {isSub ? 'Subscribed' : 'Subscribe'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setLikedIds((prev) =>
                  prev.includes(activeVideo.id)
                    ? prev.filter((i) => i !== activeVideo.id)
                    : [...prev, activeVideo.id]
                )
              }
              className={`flex-1 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 ${
                isLiked
                  ? 'bg-red-500/20 border-red-500/40 text-red-300'
                  : 'bg-[#151A25] border-white/10 text-slate-200'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">
                {activeVideo.likes + (isLiked ? 1 : 0)}
              </span>
            </button>
            <button
              onClick={() => {
                setSavedIds((prev) =>
                  prev.includes(activeVideo.id)
                    ? prev.filter((i) => i !== activeVideo.id)
                    : [...prev, activeVideo.id]
                );
                onToast(isSaved ? 'Removed from Watch Later' : 'Saved to Watch Later');
              }}
              className={`flex-1 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 ${
                isSaved
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-[#151A25] border-white/10 text-slate-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isSaved ? 'Saved' : 'Watch Later'}</span>
            </button>
          </div>

          {/* Comments */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-200">
              Comments ({vidComments.length})
            </div>
            <form onSubmit={handlePostComment} className="flex gap-1.5">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-[#151A25] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-red-600 text-xs font-semibold text-white"
              >
                Send
              </button>
            </form>
            <div className="space-y-1.5">
              {vidComments.map((c, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-lg bg-[#151A25] border border-white/5 text-[11px] text-slate-200"
                >
                  {c}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-5 rounded bg-red-600 flex items-center justify-center">
            <Play className="w-3 h-3 text-white fill-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-none">uTube</div>
            <div className="text-[9.5px] font-mono text-red-400 mt-0.5">
              FFmpeg Lite · 21.0 MB RSS
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-400 tabular-nums">
          Saved: {savedIds.length}
        </span>
      </div>

      {/* Search & Categories */}
      <div className="px-3 py-2 bg-[#11151E] border-b border-white/10 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search uTube videos..."
            className="w-full bg-[#181E2B] border border-white/10 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear video search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {(['All', 'C++20', 'Vlogs', 'Music', 'Tech'] as VideoCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-red-600 text-white'
                  : 'bg-[#181E2B] text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Video Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 os-scroll">
        {filteredVideos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-10">
            <Tv className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs font-medium text-slate-300">No matching videos</p>
          </div>
        ) : (
          filteredVideos.map((vid) => (
            <button
              key={vid.id}
              onClick={() => handleOpenVideo(vid)}
              className="w-full text-left rounded-xl bg-[#151A25] border border-white/10 hover:border-red-500/40 overflow-hidden transition-colors"
            >
              <div className={`relative aspect-video bg-gradient-to-br ${vid.accent}`}>
                <img
                  src={vid.thumbnail}
                  alt={vid.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white tabular-nums">
                  {formatDuration(vid.durationSec)}
                </span>
              </div>
              <div className="p-2.5 space-y-1">
                <div className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                  {vid.title}
                </div>
                <div className="text-[10px] text-slate-400">
                  {vid.channel} · {vid.views}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
