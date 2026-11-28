import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Newspaper,
  RefreshCw,
  Share2,
} from 'lucide-react';

interface AkhwarAppProps {
  onLog: (subsystem: 'LVGL' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

type NewsSection = 'Top' | 'Tech' | 'Mohalla' | 'Economy' | 'Saved';

interface NewsArticle {
  id: string;
  section: Exclude<NewsSection, 'Saved'>;
  kicker: string;
  headline: string;
  byline: string;
  publishedAt: string;
  readTime: string;
  imageUrl?: string;
  paragraphs: string[];
}

const NEWS_EDITION: NewsArticle[] = [
  {
    id: 'nw_1',
    section: 'Top',
    kicker: 'Urban Mobility',
    headline: 'Morning Metro Express Hits 99.4% On-Time Record Across Elevated Corridor',
    byline: 'Akhwar Metro Desk',
    publishedAt: '06:30 AM',
    readTime: '3 min read',
    imageUrl: '/src/assets/images/akhwar_city_skyline_1795436226792.jpg',
    paragraphs: [
      'Early commuters across the elevated viaduct saw seamless 3-minute train headways today as automated signaling reduced station dwell times by 14 seconds.',
      'Transit officials credited lightweight embedded controllers running real-time RTOS telemetry for keeping power draw 18% lower during peak morning acceleration.',
    ],
  },
  {
    id: 'nw_2',
    section: 'Tech',
    kicker: 'Systems Engineering',
    headline: 'Native C++20 Pocket Phones Prove 1 GB RAM Outperforms 8 GB Bloatware',
    byline: 'Sharma Ji Tech Column',
    publishedAt: '07:10 AM',
    readTime: '4 min read',
    imageUrl: '/src/assets/images/utube_cpp_desk_1795436226858.jpg',
    paragraphs: [
      'Benchmarks conducted on 1.1 GHz quad-core ARM hardware show compiled Wayland + LVGL interfaces sustaining 60 FPS while sipping 162 MB of idle memory.',
      'Engineers emphasize zero garbage collection stalls and compact SQLite WAL stores over heavy managed virtual machines.',
    ],
  },
  {
    id: 'nw_3',
    section: 'Mohalla',
    kicker: 'Society Bulletin',
    headline: 'Pados Wali Aunty Demands Transparency Over Late-Night Scooter Deliveries',
    byline: 'Block B Correspondent',
    publishedAt: '08:05 AM',
    readTime: '2 min read',
    paragraphs: [
      'Floor 2 balcony watch reported an unscheduled midnight parcel near Sharma Ji’s gate, prompting a lively thread on Chugli Messenger before morning chai.',
      'Meanwhile, society water motor schedule remains unchanged at 06:00 PM sharp.',
    ],
  },
  {
    id: 'nw_4',
    section: 'Economy',
    kicker: 'Street Markets',
    headline: 'Tapri Cutting Chai Index Holds Steady at ₹15 Despite Monsoon Delays',
    byline: 'Akhwar Markets',
    publishedAt: '08:40 AM',
    readTime: '2 min read',
    imageUrl: '/src/assets/images/mujra_chai_reel_1795436227433.jpg',
    paragraphs: [
      'Hostel-belt tea vendors confirmed kulhad chai prices remain unchanged ahead of semester exams, with instant UPI micro-payments growing 42% quarter-on-quarter.',
    ],
  },
];

export const AkhwarApp: React.FC<AkhwarAppProps> = ({ onLog, onToast }) => {
  const [section, setSection] = useState<NewsSection>('Top');
  const [savedIds, setSavedIds] = useState<string[]>(['nw_2']);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [refreshCount, setRefreshCount] = useState<number>(0);

  const visibleArticles = useMemo(() => {
    if (section === 'Saved') {
      return NEWS_EDITION.filter((a) => savedIds.includes(a.id));
    }
    if (section === 'Top') return NEWS_EDITION;
    return NEWS_EDITION.filter((a) => a.section === section);
  }, [section, savedIds]);

  const activeArticle = NEWS_EDITION.find((a) => a.id === selectedId) || null;

  const toggleSaved = (id: string) => {
    const exists = savedIds.includes(id);
    setSavedIds((prev) => (exists ? prev.filter((x) => x !== id) : [...prev, id]));
    onToast(exists ? 'Removed from Saved' : 'Saved for offline reading');
  };

  if (activeArticle) {
    const isSaved = savedIds.includes(activeArticle.id);
    const bodySizeClass =
      fontScale === 'sm' ? 'text-[11px]' : fontScale === 'lg' ? 'text-sm' : 'text-xs';

    return (
      <div className="flex flex-col h-full bg-[#0E1117] text-slate-100">
        <div className="px-3 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
          <button
            onClick={() => setSelectedId(null)}
            className="flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Akhwar</span>
          </button>
          <div className="flex items-center gap-1">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => setFontScale(sz)}
                className={`px-2 py-1 rounded text-[10px] font-serif ${
                  fontScale === sz
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
              </button>
            ))}
            <button
              onClick={() => toggleSaved(activeArticle.id)}
              aria-label="Save article"
              className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-slate-200"
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-emerald-400 text-emerald-400' : ''}`} />
            </button>
            <button
              onClick={() => onToast('Headline copied to clipboard')}
              aria-label="Share article"
              className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-slate-200"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <article className="flex-1 overflow-y-auto p-4 space-y-3 os-scroll">
          <div className="text-[10.5px] font-medium text-emerald-400">
            {activeArticle.kicker} · {activeArticle.readTime}
          </div>
          <h1 className="text-base font-serif font-bold text-white leading-snug">
            {activeArticle.headline}
          </h1>
          <div className="text-[10px] text-slate-400 pb-2 border-b border-white/10">
            By {activeArticle.byline} · {activeArticle.publishedAt}
          </div>

          {activeArticle.imageUrl && (
            <img
              src={activeArticle.imageUrl}
              alt={activeArticle.headline}
              referrerPolicy="no-referrer"
              className="w-full rounded-xl border border-white/10 object-cover aspect-video"
            />
          )}

          <div className={`space-y-3 text-slate-200 leading-relaxed ${bodySizeClass}`}>
            {activeArticle.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Masthead */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-base font-serif font-bold tracking-tight text-white">Akhwar</div>
          <div className="text-[9.5px] font-mono text-emerald-400 tabular-nums">
            Morning Edition #{104 + refreshCount} · 7.8 MB RSS
          </div>
        </div>
        <button
          onClick={() => {
            setRefreshCount((c) => c + 1);
            onLog('LVGL', 'Akhwar synced latest RSS digest (18 KB)');
            onToast('Edition updated');
          }}
          aria-label="Refresh edition"
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Sections */}
      <div className="px-3 py-2 bg-[#11151E] border-b border-white/10 flex items-center gap-1 overflow-x-auto">
        {(['Top', 'Tech', 'Mohalla', 'Economy', 'Saved'] as NewsSection[]).map((sec) => (
          <button
            key={sec}
            onClick={() => setSection(sec)}
            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-medium whitespace-nowrap transition-colors ${
              section === sec
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'bg-[#181E2B] text-slate-300 hover:text-white'
            }`}
          >
            {sec === 'Saved' ? `Saved (${savedIds.length})` : sec}
          </button>
        ))}
      </div>

      {/* Articles Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/10 os-scroll">
        {visibleArticles.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
            <Newspaper className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs font-medium text-slate-300">No saved stories yet</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Bookmark any story to read it offline on ChutiyOS.
            </p>
          </div>
        ) : (
          visibleArticles.map((article, idx) => {
            const isSaved = savedIds.includes(article.id);
            return (
              <div key={article.id} className="p-3.5 space-y-2 hover:bg-white/[0.03] transition-colors">
                {idx === 0 && article.imageUrl && (
                  <button
                    onClick={() => {
                      setSelectedId(article.id);
                      onLog('LVGL', `Akhwar opened "${article.headline.slice(0, 32)}..."`);
                    }}
                    className="w-full block rounded-xl overflow-hidden border border-white/10 aspect-video bg-slate-900"
                  >
                    <img
                      src={article.imageUrl}
                      alt={article.headline}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                )}

                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => {
                      setSelectedId(article.id);
                      onLog('LVGL', `Akhwar opened "${article.headline.slice(0, 32)}..."`);
                    }}
                    className="text-left flex-1 min-w-0 space-y-1"
                  >
                    <div className="text-[10px] font-medium text-emerald-400">
                      {article.kicker} · {article.publishedAt}
                    </div>
                    <h3 className="text-xs font-serif font-bold text-white leading-snug">
                      {article.headline}
                    </h3>
                    <div className="text-[10px] text-slate-400">
                      {article.byline} · {article.readTime}
                    </div>
                  </button>

                  <button
                    onClick={() => toggleSaved(article.id)}
                    aria-label="Bookmark story"
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 shrink-0"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${isSaved ? 'fill-emerald-400 text-emerald-400' : ''}`}
                    />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
