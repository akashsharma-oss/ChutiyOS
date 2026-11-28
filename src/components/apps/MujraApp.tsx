import React, { useState } from 'react';
import {
  Bookmark,
  Film,
  Grid,
  Heart,
  Home,
  MessageCircle,
  PlusSquare,
  Send,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CapturedPhoto } from '../../types/os';

interface MujraAppProps {
  photos: CapturedPhoto[];
  onLog: (subsystem: 'LVGL' | 'WLROOTS', message: string) => void;
  onToast: (msg: string) => void;
}

interface MujraComment {
  id: string;
  author: string;
  text: string;
}

interface MujraPost {
  id: string;
  handle: string;
  location: string;
  avatarInitials: string;
  avatarGradient: string;
  imageUrl: string;
  caption: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  timeAgo: string;
  comments: MujraComment[];
}

interface MujraStory {
  id: string;
  handle: string;
  initials: string;
  ring: string;
  imageUrl: string;
  caption: string;
}

const INITIAL_STORIES: MujraStory[] = [
  {
    id: 'st_1',
    handle: 'tapri.chai',
    initials: 'TC',
    ring: 'from-amber-400 to-rose-500',
    imageUrl: '/src/assets/images/mujra_chai_reel_1795436227433.jpg',
    caption: 'Hostel rooftop sunset + cutting chai session',
  },
  {
    id: 'st_2',
    handle: 'raat.auto',
    initials: 'RA',
    ring: 'from-fuchsia-500 to-orange-500',
    imageUrl: '/src/assets/images/mujra_neon_rickshaw_1795436228041.jpg',
    caption: 'Mumbai rain + 1.1 GHz midnight ride',
  },
  {
    id: 'st_3',
    handle: 'yaadein.35mm',
    initials: 'UY',
    ring: 'from-rose-500 to-purple-600',
    imageUrl: '/src/assets/images/yaadein_chai_evening_1795351166940.jpg',
    caption: 'Shot on Uski woh Aankhein · Ishq-e-Bina filter',
  },
];

const INITIAL_POSTS: MujraPost[] = [
  {
    id: 'mp_1',
    handle: 'midnight_mohalla',
    location: 'Hostel Terrace · Delhi',
    avatarInitials: 'MM',
    avatarGradient: 'from-rose-500 to-amber-500',
    imageUrl: '/src/assets/images/mujra_chai_reel_1795436227433.jpg',
    caption: 'Kulhad chai, Sony boombox, and zero Android bloat on 1 GB RAM.',
    likes: 418,
    liked: false,
    saved: false,
    timeAgo: '24m ago',
    comments: [
      { id: 'c1', author: 'bestie_chugli', text: 'Bhai mujhe bhi bula leta rooftop pe!' },
      { id: 'c2', author: 'sharma_beta', text: 'Frame rate solid lag raha hai.' },
    ],
  },
  {
    id: 'mp_2',
    handle: 'baadal_nights',
    location: 'Marine Drive · Rainy Loop',
    avatarInitials: 'BN',
    avatarGradient: 'from-fuchsia-500 to-indigo-600',
    imageUrl: '/src/assets/images/mujra_neon_rickshaw_1795436228041.jpg',
    caption: 'Barish mein kaali-peeli aur auto ki headlights — pure 35mm mood.',
    likes: 892,
    liked: true,
    saved: true,
    timeAgo: '2h ago',
    comments: [
      { id: 'c3', author: 'aankhein_cam', text: 'Low-light V4L2 exposure on point!' },
    ],
  },
  {
    id: 'mp_3',
    handle: 'chutiyos_dev',
    location: 'Platform 2 · 17:12',
    avatarInitials: 'CD',
    avatarGradient: 'from-purple-500 to-pink-600',
    imageUrl: '/src/assets/images/yaadein_rain_window_1795351166337.jpg',
    caption: 'Last local train window shot synced straight from Uski Yaadein.',
    likes: 267,
    liked: false,
    saved: false,
    timeAgo: '5h ago',
    comments: [],
  },
];

export const MujraApp: React.FC<MujraAppProps> = ({ photos, onLog, onToast }) => {
  const [tab, setTab] = useState<'feed' | 'reels' | 'profile'>('feed');
  const [posts, setPosts] = useState<MujraPost[]>(INITIAL_POSTS);
  const [activeStory, setActiveStory] = useState<MujraStory | null>(null);
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState<string>('');
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [composerCaption, setComposerCaption] = useState<string>('');
  const [composerImgIdx, setComposerImgIdx] = useState<number>(0);
  const [reelIdx, setReelIdx] = useState<number>(0);
  const [reelMuted, setReelMuted] = useState<boolean>(true);

  const toggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
          : p
      )
    );
  };

  const toggleSave = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, saved: !p.saved } : p))
    );
    onToast('Updated Mujra saved collection');
  };

  const handleAddComment = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [...p.comments, { id: `mc_${Date.now()}`, author: 'chutiyos_dev', text }],
            }
          : p
      )
    );
    setCommentDraft('');
    onLog('LVGL', `Mujra comment posted on ${postId}`);
  };

  const availableImages = [
    ...photos.map((p) => p.dataUrl),
    '/src/assets/images/mujra_chai_reel_1795436227433.jpg',
    '/src/assets/images/mujra_neon_rickshaw_1795436228041.jpg',
  ];

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const imgUrl = availableImages[composerImgIdx % availableImages.length];
    const newPost: MujraPost = {
      id: `mp_${Date.now()}`,
      handle: 'chutiyos_dev',
      location: 'ChutiyOS 1.0 Shell',
      avatarInitials: 'CD',
      avatarGradient: 'from-pink-500 to-orange-500',
      imageUrl: imgUrl,
      caption: composerCaption.trim() || 'Fresh drop straight from Uski woh Aankhein.',
      likes: 1,
      liked: true,
      saved: false,
      timeAgo: 'Just now',
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setComposerOpen(false);
    setComposerCaption('');
    setTab('feed');
    onLog('WLROOTS', 'Mujra uploaded compressed JPEG frame (18.4 MB heap)');
    onToast('Posted to Mujra');
  };

  const currentReel = posts[reelIdx % posts.length];

  return (
    <div className="flex flex-col h-full bg-[#0B0D13] text-slate-100 relative">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#121621] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold tracking-tight bg-gradient-to-r from-pink-400 via-rose-400 to-amber-300 bg-clip-text text-transparent">
            Mujra
          </div>
          <div className="text-[9.5px] font-mono text-slate-400">
            Social Reels · 18.4 MB RSS
          </div>
        </div>
        <button
          onClick={() => setComposerOpen(true)}
          className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-orange-500 text-white text-[11px] font-semibold flex items-center gap-1 shadow-sm"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          <span>Post</span>
        </button>
      </div>

      {/* Main Content */}
      {tab === 'feed' && (
        <div className="flex-1 overflow-y-auto os-scroll">
          {/* Stories Row */}
          <div className="px-3 py-2.5 border-b border-white/10 flex items-center gap-3 overflow-x-auto">
            {INITIAL_STORIES.map((story) => (
              <button
                key={story.id}
                onClick={() => setActiveStory(story)}
                className="flex flex-col items-center gap-1 shrink-0"
              >
                <div className={`p-0.5 rounded-full bg-gradient-to-tr ${story.ring}`}>
                  <div className="w-12 h-12 rounded-full border-2 border-[#0B0D13] overflow-hidden bg-slate-800">
                    <img
                      src={story.imageUrl}
                      alt={story.handle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <span className="text-[10px] text-slate-300 max-w-[58px] truncate">
                  {story.handle}
                </span>
              </button>
            ))}
          </div>

          {/* Posts */}
          <div className="divide-y divide-white/10">
            {posts.map((post) => (
              <article key={post.id} className="pb-3">
                <div className="px-3 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full bg-gradient-to-br ${post.avatarGradient} text-[10px] font-bold text-white flex items-center justify-center shrink-0`}
                    >
                      {post.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {post.handle}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">{post.location}</div>
                    </div>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-500">{post.timeAgo}</span>
                </div>

                <div
                  onDoubleClick={() => !post.liked && toggleLike(post.id)}
                  className="aspect-square w-full bg-slate-900 overflow-hidden select-none"
                >
                  <img
                    src={post.imageUrl}
                    alt={post.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="px-3 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleLike(post.id)}
                        className="flex items-center gap-1 text-slate-200 hover:text-rose-400 transition-colors"
                      >
                        <Heart
                          className={`w-5 h-5 ${post.liked ? 'fill-rose-500 text-rose-500' : ''}`}
                        />
                        <span className="text-xs font-mono tabular-nums">{post.likes}</span>
                      </button>
                      <button
                        onClick={() =>
                          setCommentingPostId((prev) => (prev === post.id ? null : post.id))
                        }
                        className="flex items-center gap-1 text-slate-200 hover:text-white"
                      >
                        <MessageCircle className="w-5 h-5" />
                        <span className="text-xs font-mono tabular-nums">
                          {post.comments.length}
                        </span>
                      </button>
                      <button
                        onClick={() => onToast('Link copied for Chugli')}
                        className="text-slate-200 hover:text-white"
                        aria-label="Share post"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => toggleSave(post.id)}
                      className="text-slate-200 hover:text-amber-300"
                      aria-label="Bookmark post"
                    >
                      <Bookmark
                        className={`w-5 h-5 ${post.saved ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>
                  </div>

                  <p className="text-xs text-slate-200 leading-snug">
                    <span className="font-semibold text-white mr-1.5">{post.handle}</span>
                    {post.caption}
                  </p>

                  {post.comments.slice(-2).map((c) => (
                    <div key={c.id} className="text-[11px] text-slate-300">
                      <span className="font-semibold text-white mr-1.5">{c.author}</span>
                      {c.text}
                    </div>
                  ))}

                  {commentingPostId === post.id && (
                    <form
                      onSubmit={(e) => handleAddComment(e, post.id)}
                      className="pt-1 flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 bg-[#161B26] border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-pink-400"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg bg-pink-500 text-white text-[11px] font-semibold"
                      >
                        Post
                      </button>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'reels' && currentReel && (
        <div className="flex-1 relative bg-black overflow-hidden flex flex-col justify-between">
          <img
            src={currentReel.imageUrl}
            alt={currentReel.caption}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/50" />

          <div className="relative z-10 p-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Reels · Auto-Loop</span>
            <button
              onClick={() => setReelMuted((m) => !m)}
              className="w-8 h-8 rounded-full bg-black/50 border border-white/15 flex items-center justify-center text-white"
            >
              {reelMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="relative z-10 p-3.5 flex items-end justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="text-xs font-semibold text-white">@{currentReel.handle}</div>
              <p className="text-[11px] text-slate-200 line-clamp-2">{currentReel.caption}</p>
              <button
                onClick={() => setReelIdx((i) => (i + 1) % posts.length)}
                className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white"
              >
                Next Reel →
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 shrink-0">
              <button
                onClick={() => toggleLike(currentReel.id)}
                className="flex flex-col items-center gap-0.5 text-white"
              >
                <Heart
                  className={`w-6 h-6 ${currentReel.liked ? 'fill-rose-500 text-rose-500' : ''}`}
                />
                <span className="text-[10px] font-mono tabular-nums">{currentReel.likes}</span>
              </button>
              <button
                onClick={() => toggleSave(currentReel.id)}
                className="flex flex-col items-center gap-0.5 text-white"
              >
                <Bookmark
                  className={`w-6 h-6 ${currentReel.saved ? 'fill-amber-400 text-amber-400' : ''}`}
                />
                <span className="text-[10px] font-mono">Save</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 os-scroll">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-500 to-amber-500 flex items-center justify-center text-lg font-bold text-white shrink-0">
              CD
            </div>
            <div className="flex-1 grid grid-cols-3 text-center">
              <div>
                <div className="text-sm font-bold text-white tabular-nums">{posts.length}</div>
                <div className="text-[10px] text-slate-400">Posts</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white tabular-nums">1.4K</div>
                <div className="text-[10px] text-slate-400">Followers</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white tabular-nums">
                  {posts.filter((p) => p.saved).length}
                </div>
                <div className="text-[10px] text-slate-400">Saved</div>
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-white">chutiyos_dev</div>
            <p className="text-[11px] text-slate-400">
              C++20 Wayland tinkerer · 1 GB RAM survivor · Tapri Chai enthusiast
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {posts.map((p) => (
              <button
                key={p.id}
                onClick={() => setTab('feed')}
                className="aspect-square bg-slate-900 overflow-hidden rounded"
              >
                <img
                  src={p.imageUrl}
                  alt={p.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Tab Bar */}
      <div className="grid grid-cols-3 bg-[#121621] border-t border-white/10 py-1.5 shrink-0">
        <button
          onClick={() => setTab('feed')}
          className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${
            tab === 'feed' ? 'text-pink-400' : 'text-slate-400'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Feed</span>
        </button>
        <button
          onClick={() => setTab('reels')}
          className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${
            tab === 'reels' ? 'text-pink-400' : 'text-slate-400'
          }`}
        >
          <Film className="w-4 h-4" />
          <span>Reels</span>
        </button>
        <button
          onClick={() => setTab('profile')}
          className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${
            tab === 'profile' ? 'text-pink-400' : 'text-slate-400'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Profile</span>
        </button>
      </div>

      {/* Story Fullscreen Overlay */}
      {activeStory && (
        <div className="absolute inset-0 z-25 bg-black flex flex-col justify-between">
          <img
            src={activeStory.imageUrl}
            alt={activeStory.caption}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />
          <div className="relative z-10 p-3 space-y-2">
            <div className="h-0.5 w-full bg-white/30 rounded-full overflow-hidden">
              <div className="h-full w-3/4 bg-white" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold text-white">
                  {activeStory.initials}
                </div>
                <span className="text-xs font-semibold text-white">{activeStory.handle}</span>
              </div>
              <button
                onClick={() => setActiveStory(null)}
                className="w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="relative z-10 p-4 flex items-center justify-between gap-2">
            <p className="text-xs text-white font-medium">{activeStory.caption}</p>
            <button
              onClick={() => {
                onToast(`Reacted to ${activeStory.handle}`);
                setActiveStory(null);
              }}
              className="px-3 py-1.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold shrink-0"
            >
              Like
            </button>
          </div>
        </div>
      )}

      {/* New Post Composer Modal */}
      {composerOpen && (
        <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center">
          <form
            onSubmit={handlePublishPost}
            className="w-full rounded-2xl bg-[#151A25] border border-white/15 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-pink-400" />
                New Mujra Post
              </span>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 relative">
              <img
                src={availableImages[composerImgIdx % availableImages.length]}
                alt="Selected preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setComposerImgIdx((i) => i + 1)}
                className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/75 border border-white/20 text-[10px] font-medium text-white"
              >
                Switch Photo
              </button>
            </div>

            <textarea
              rows={2}
              value={composerCaption}
              onChange={(e) => setComposerCaption(e.target.value)}
              placeholder="Write a caption..."
              className="w-full bg-[#0E121A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-400 resize-none"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-gradient-to-r from-pink-500 to-orange-500 text-xs font-semibold text-white"
            >
              Share to Feed
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
