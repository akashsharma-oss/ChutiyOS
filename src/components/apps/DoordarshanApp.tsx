import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Globe,
  Moon,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';

interface DoordarshanAppProps {
  onLog: (subsystem: 'LVGL' | 'WLROOTS', message: string) => void;
  onToast: (msg: string) => void;
}

interface WebPageEntry {
  url: string;
  title: string;
  domain: string;
  kicker: string;
  headline: string;
  nativeTheme: 'dark' | 'light';
  body: string[];
  links: Array<{ label: string; targetUrl: string }>;
}

interface BrowserTab {
  id: string;
  history: string[];
  historyIndex: number;
}

const KNOWN_PAGES: Record<string, WebPageEntry> = {
  'khoj://home': {
    url: 'khoj://home',
    title: 'Doordarshan Khoj',
    domain: 'khoj://home',
    kicker: 'Doordarshan Lightweight Web Engine',
    headline: 'Browse fast on 19.6 MB RAM.',
    nativeTheme: 'dark',
    body: [
      'Zero heavy Chromium tabs, zero background ad-trackers. Built on curl + lexbor HTML5 parser for ChutiyOS 1.0.',
    ],
    links: [
      { label: 'ChutiyOS Spec', targetUrl: 'chutiyos.org' },
      { label: 'C++20 Reference', targetUrl: 'cpp20.docs' },
      { label: 'Tapri Chai Menu', targetUrl: 'tapri.menu' },
      { label: 'Delhi Metro Guide', targetUrl: 'metro.dilli' },
    ],
  },
  'chutiyos.org': {
    url: 'chutiyos.org',
    title: 'ChutiyOS Project',
    domain: 'https://chutiyos.org',
    kicker: 'Open Systems Architecture',
    headline: 'Why 1 GB LPDDR3 RAM Is Enough',
    nativeTheme: 'dark',
    body: [
      'ChutiyOS replaces bloated managed runtimes with direct Wayland DRM surfaces and LVGL C++20 widgets.',
      'Idle memory sits at 162 MB with zero garbage collector pauses and sub-1s cold boot.',
    ],
    links: [
      { label: 'Back to Khoj Home', targetUrl: 'khoj://home' },
      { label: 'Read C++20 Docs', targetUrl: 'cpp20.docs' },
    ],
  },
  'cpp20.docs': {
    url: 'cpp20.docs',
    title: 'C++20 Pocket Docs',
    domain: 'https://cpp20.docs',
    kicker: 'Standard Library Manual',
    headline: 'std::span, Concepts & Zero-Copy Buffers',
    nativeTheme: 'light',
    body: [
      'Use std::string_view and std::span<const uint8_t> across V4L2 camera rings and SQLite bindings to avoid heap fragmentation.',
      'Compile flags: -Os -march=armv8-a -ffunction-sections -Wl,--gc-sections.',
    ],
    links: [
      { label: 'ChutiyOS Spec', targetUrl: 'chutiyos.org' },
      { label: 'Back to Khoj Home', targetUrl: 'khoj://home' },
    ],
  },
  'tapri.menu': {
    url: 'tapri.menu',
    title: 'Tapri Digital Menu',
    domain: 'https://tapri.menu',
    kicker: 'Local Verified Stall',
    headline: 'Cutting Chai ₹15 · Bun Maska ₹25 · Samosa ₹15',
    nativeTheme: 'light',
    body: [
      'Open 05:30 AM to 11:30 PM near Hostel Gate 2. Instant UPI payments accepted via Paisa Udao.',
      'Special today: Adrak Elaichi Kulhad Chai + Paneer Bread Pakoda.',
    ],
    links: [
      { label: 'Metro Timings', targetUrl: 'metro.dilli' },
      { label: 'Back to Khoj Home', targetUrl: 'khoj://home' },
    ],
  },
  'metro.dilli': {
    url: 'metro.dilli',
    title: 'Metro Rail Live',
    domain: 'https://metro.dilli',
    kicker: 'Transit Timetable',
    headline: 'Yellow & Blue Line: Running On Time (3 min freq)',
    nativeTheme: 'light',
    body: [
      'First train 05:30 AM · Last train 23:15 PM. Smart card recharge available via UPI.',
      'Use Manzil app for live turn-by-turn directions to the nearest station.',
    ],
    links: [
      { label: 'Tapri Menu', targetUrl: 'tapri.menu' },
      { label: 'Back to Khoj Home', targetUrl: 'khoj://home' },
    ],
  },
};

function resolvePage(inputUrl: string): WebPageEntry {
  const clean = inputUrl.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'khoj://home';
  if (KNOWN_PAGES[clean]) return KNOWN_PAGES[clean];

  return {
    url: clean,
    title: `Khoj: ${clean}`,
    domain: clean.includes('.') ? `https://${clean}` : `khoj://search?q=${encodeURIComponent(clean)}`,
    kicker: 'Doordarshan Search Results',
    headline: `Results for "${clean}"`,
    nativeTheme: 'light',
    body: [
      `Doordarshan fetched lightweight text markup (14 KB gzipped) for "${clean}".`,
      'Reader sanitization stripped 18 third-party tracking scripts to preserve your 1 GB RAM budget.',
    ],
    links: [
      { label: 'Open ChutiyOS Spec', targetUrl: 'chutiyos.org' },
      { label: 'Open C++20 Pocket Docs', targetUrl: 'cpp20.docs' },
      { label: 'Return to Khoj Home', targetUrl: 'khoj://home' },
    ],
  };
}

export const DoordarshanApp: React.FC<DoordarshanAppProps> = ({ onLog, onToast }) => {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: 'tab_1', history: ['khoj://home'], historyIndex: 0 },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab_1');
  const [urlInput, setUrlInput] = useState<string>('khoj://home');
  const [bookmarks, setBookmarks] = useState<string[]>(['chutiyos.org', 'tapri.menu']);
  const [readerMode, setReaderMode] = useState<boolean>(false);
  const [tabsDrawerOpen, setTabsDrawerOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [forceDark, setForceDark] = useState<boolean>(true);
  const [stripTrackers, setStripTrackers] = useState<boolean>(true);
  const [lowRamImages, setLowRamImages] = useState<boolean>(true);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const currentUrl = activeTab.history[activeTab.historyIndex];
  const page = resolvePage(currentUrl);
  const isBookmarked = bookmarks.includes(page.url);
  const isEffectiveDark = forceDark || page.nativeTheme === 'dark';

  const navigateTo = (rawTarget: string) => {
    const normalized = rawTarget.trim() || 'khoj://home';
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const sliced = t.history.slice(0, t.historyIndex + 1);
        return {
          ...t,
          history: [...sliced, normalized],
          historyIndex: sliced.length,
        };
      })
    );
    setUrlInput(normalized);
    onLog('WLROOTS', `Doordarshan HTTP GET -> ${normalized} (19.6 MB RSS)`);
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(urlInput);
  };

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const targetUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: nextIdx } : t))
    );
    setUrlInput(targetUrl);
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const targetUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: nextIdx } : t))
    );
    setUrlInput(targetUrl);
  };

  const addNewTab = () => {
    const id = `tab_${Date.now()}`;
    setTabs((prev) => [...prev, { id, history: ['khoj://home'], historyIndex: 0 }]);
    setActiveTabId(id);
    setUrlInput('khoj://home');
    setTabsDrawerOpen(false);
    onLog('LVGL', 'Doordarshan opened new lightweight tab');
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigateTo('khoj://home');
      setTabsDrawerOpen(false);
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const next = remaining[0];
      setActiveTabId(next.id);
      setUrlInput(next.history[next.historyIndex]);
    }
  };

  const toggleBookmark = () => {
    setBookmarks((prev) =>
      prev.includes(page.url) ? prev.filter((b) => b !== page.url) : [...prev, page.url]
    );
    onToast(isBookmarked ? 'Removed bookmark' : `Bookmarked ${page.title}`);
  };

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100 relative">
      {/* Top Address & Toolbar */}
      <div className="px-3 pt-2.5 pb-2 bg-[#151A25] border-b border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold text-white">Doordarshan</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setReaderMode((r) => !r)}
              title="Toggle Reader Mode"
              className={`px-2 py-1 rounded-md text-[10px] font-medium flex items-center gap-1 ${
                readerMode ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/10 text-slate-300'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span>Reader</span>
            </button>
            <button
              onClick={() => {
                setTabsDrawerOpen(false);
                setSettingsOpen((s) => !s);
              }}
              aria-label="Browser Settings"
              title="Browser Settings"
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                settingsOpen
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-white/10 hover:bg-white/15 text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setSettingsOpen(false);
                setTabsDrawerOpen((o) => !o);
              }}
              className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[10px] font-mono text-white tabular-nums"
              title="Manage Tabs"
            >
              {tabs.length} {tabs.length === 1 ? 'Tab' : 'Tabs'}
            </button>
          </div>
        </div>

        <form onSubmit={handleAddressSubmit} className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Search or enter URL (e.g. chutiyos.org)"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={toggleBookmark}
              aria-label="Bookmark page"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300"
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
          </div>
          <button
            type="submit"
            aria-label="Go"
            className="w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center justify-center shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* Bookmarks Strip */}
      {bookmarks.length > 0 && !readerMode && (
        <div className="px-3 py-1.5 bg-[#11151E] border-b border-white/5 flex items-center gap-1.5 overflow-x-auto">
          {bookmarks.map((bm) => (
            <button
              key={bm}
              onClick={() => navigateTo(bm)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap transition-colors ${
                page.url === bm
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              {bm}
            </button>
          ))}
        </div>
      )}

      {/* Rendered Page Viewport */}
      <div
        className={`flex-1 overflow-y-auto p-4 space-y-4 os-scroll transition-colors duration-200 ${
          readerMode
            ? isEffectiveDark
              ? 'bg-[#12100E] text-amber-50/90'
              : 'bg-[#FAF6EE] text-stone-900'
            : isEffectiveDark
            ? 'bg-[#0E121A] text-slate-100'
            : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className={isEffectiveDark ? 'text-sky-400 truncate' : 'text-sky-700 truncate'}>
            {page.domain}
          </span>
          <span
            className={`shrink-0 flex items-center gap-1 ${
              forceDark && page.nativeTheme === 'light'
                ? 'text-emerald-400'
                : isEffectiveDark
                ? 'text-slate-400'
                : 'text-slate-500'
            }`}
          >
            {isEffectiveDark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            <span>
              {forceDark && page.nativeTheme === 'light'
                ? 'Forced-Dark'
                : page.nativeTheme === 'light'
                ? 'Light Sheet'
                : 'Native Dark'}
            </span>
          </span>
        </div>

        <div className="space-y-1">
          <div className={`text-[11px] font-medium ${isEffectiveDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {page.kicker}
          </div>
          <h2
            className={`text-lg font-bold tracking-tight leading-snug ${
              isEffectiveDark ? 'text-white' : 'text-slate-950'
            }`}
          >
            {page.headline}
          </h2>
        </div>

        <div
          className={`space-y-2.5 text-xs leading-relaxed ${
            isEffectiveDark ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {page.body.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div
          className={`pt-2 border-t space-y-2 ${
            isEffectiveDark ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <div
            className={`text-[10.5px] font-semibold ${
              isEffectiveDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Quick Links
          </div>
          <div className="grid grid-cols-2 gap-2">
            {page.links.map((lnk) => (
              <button
                key={lnk.targetUrl + lnk.label}
                onClick={() => navigateTo(lnk.targetUrl)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  isEffectiveDark
                    ? 'bg-[#151A25] hover:bg-white/10 border-white/10'
                    : 'bg-white hover:bg-slate-100 border-slate-200 shadow-xs'
                }`}
              >
                <div
                  className={`text-[11px] font-semibold truncate ${
                    isEffectiveDark ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  {lnk.label}
                </div>
                <div
                  className={`text-[9.5px] font-mono truncate mt-0.5 ${
                    isEffectiveDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {lnk.targetUrl}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Browser Controls Bottom Bar */}
      <div className="px-4 py-2 bg-[#151A25] border-t border-white/10 flex items-center justify-between shrink-0">
        <button
          onClick={goBack}
          disabled={activeTab.historyIndex <= 0}
          aria-label="Back"
          className="w-9 h-8 rounded-lg hover:bg-white/10 disabled:opacity-30 flex items-center justify-center text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          onClick={goForward}
          disabled={activeTab.historyIndex >= activeTab.history.length - 1}
          aria-label="Forward"
          className="w-9 h-8 rounded-lg hover:bg-white/10 disabled:opacity-30 flex items-center justify-center text-slate-200"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            onLog('LVGL', `Doordarshan reloaded ${page.url}`);
            onToast('Page reloaded');
          }}
          aria-label="Reload"
          className="w-9 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          onClick={addNewTab}
          aria-label="New Tab"
          className="w-9 h-8 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 flex items-center justify-center"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs Switcher Sheet */}
      {tabsDrawerOpen && (
        <div className="absolute inset-0 z-25 bg-black/80 backdrop-blur-md p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-white">Open Tabs ({tabs.length})</span>
            <button
              onClick={() => setTabsDrawerOpen(false)}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-white"
            >
              Done
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 os-scroll">
            {tabs.map((t) => {
              const tPage = resolvePage(t.history[t.historyIndex]);
              return (
                <div
                  key={t.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    t.id === activeTab.id
                      ? 'bg-sky-500/15 border-sky-400/40'
                      : 'bg-[#151A25] border-white/10'
                  }`}
                >
                  <button
                    onClick={() => {
                      setActiveTabId(t.id);
                      setUrlInput(t.history[t.historyIndex]);
                      setTabsDrawerOpen(false);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="text-xs font-semibold text-white truncate">{tPage.title}</div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {tPage.url}
                    </div>
                  </button>
                  <button
                    onClick={() => closeTab(t.id)}
                    aria-label="Close tab"
                    className="w-7 h-7 rounded-lg bg-white/10 hover:bg-rose-500/30 text-slate-300 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            onClick={addNewTab}
            className="mt-3 w-full py-2 rounded-xl bg-sky-500 text-xs font-semibold text-slate-950 flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Tab</span>
          </button>
        </div>
      )}

      {/* Doordarshan Settings Sheet */}
      {settingsOpen && (
        <div className="absolute inset-0 z-25 bg-black/80 backdrop-blur-md p-4 flex flex-col justify-between">
          <div className="space-y-3 overflow-y-auto os-scroll">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-semibold text-white">Doordarshan Settings</span>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-white"
              >
                Done
              </button>
            </div>

            {/* Forced-Dark Theme Toggle */}
            <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Forced-Dark Theme</span>
                </div>
                <p className="text-[10.5px] text-slate-400 leading-snug">
                  Force all viewed webpages into ChutiyOS&apos;s low-power dark aesthetic, overriding light stylesheets.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={forceDark}
                aria-label="Toggle forced-dark theme for webpages"
                onClick={() => {
                  const next = !forceDark;
                  setForceDark(next);
                  onLog(
                    'LVGL',
                    `Doordarshan forced-dark CSS override -> ${next ? 'ENABLED (low-power)' : 'DISABLED'}`
                  );
                  onToast(next ? 'Forced-Dark Theme enabled' : 'Webpages using native theme');
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  forceDark ? 'bg-sky-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    forceDark ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Additional Low-Power Browser Toggles */}
            <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-white">Strip Ad &amp; Tracker Scripts</div>
                <p className="text-[10.5px] text-slate-400 leading-snug">
                  Block third-party JS payloads before lexbor DOM construction.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={stripTrackers}
                aria-label="Toggle tracker script stripping"
                onClick={() => {
                  const next = !stripTrackers;
                  setStripTrackers(next);
                  onToast(next ? 'Tracker stripping active' : 'Tracker stripping paused');
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  stripTrackers ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    stripTrackers ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-white">Low-RAM Image Saver</div>
                <p className="text-[10.5px] text-slate-400 leading-snug">
                  Keep heap allocation under 19.6 MB by prioritizing text markup.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lowRamImages}
                aria-label="Toggle low-RAM image saver"
                onClick={() => {
                  const next = !lowRamImages;
                  setLowRamImages(next);
                  onToast(next ? 'Low-RAM saver enabled' : 'Full media mode enabled');
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  lowRamImages ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    lowRamImages ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <button
            onClick={() => {
              setTabs([{ id: 'tab_reset', history: ['khoj://home'], historyIndex: 0 }]);
              setActiveTabId('tab_reset');
              setUrlInput('khoj://home');
              setSettingsOpen(false);
              onLog('WLROOTS', 'Doordarshan cleared browsing history & DOM slab cache');
              onToast('Browser history cleared');
            }}
            className="mt-3 w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-300 flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History &amp; DOM Cache</span>
          </button>
        </div>
      )}
    </div>
  );
};
