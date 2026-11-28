import React, { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, RefreshCw, Sparkles, Trash2, Video, ArrowLeft } from 'lucide-react';
import { CapturedPhoto } from '../../types/os';
import { playShutterSound } from '../../utils/audio';

const VIEWFINDER_SAMPLE_URL = '/src/assets/images/aankhein_viewfinder_1795349606979.jpg';

interface FilterPreset {
  id: string;
  label: string;
  cssFilter: string;
  canvasFilter: string;
}

const FILTER_PRESETS: FilterPreset[] = [
  { id: 'raw', label: 'Natural', cssFilter: 'none', canvasFilter: 'none' },
  { id: 'ishq', label: 'Ishq-e-Bina', cssFilter: 'sepia(0.28) saturate(1.35) contrast(1.06)', canvasFilter: 'sepia(0.28) saturate(1.35) contrast(1.06)' },
  { id: 'nazar', label: 'Nazar-e-Karam', cssFilter: 'contrast(1.18) brightness(1.04) saturate(1.2)', canvasFilter: 'contrast(1.18) brightness(1.04) saturate(1.2)' },
  { id: 'noir', label: 'Noir 35mm', cssFilter: 'grayscale(1) contrast(1.25)', canvasFilter: 'grayscale(1) contrast(1.25)' },
];

interface CameraAppProps {
  photos: CapturedPhoto[];
  volume: number;
  onCapture: (photo: CapturedPhoto) => void;
  onDeletePhoto: (id: string) => void;
  onLog: (subsystem: 'V4L2' | 'LVGL', message: string) => void;
  onToast: (msg: string) => void;
}

export const CameraApp: React.FC<CameraAppProps> = ({
  photos,
  volume,
  onCapture,
  onDeletePhoto,
  onLog,
  onToast,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sampleImgRef = useRef<HTMLImageElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [useLiveCam, setUseLiveCam] = useState(false);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterPreset>(FILTER_PRESETS[1]);
  const [flashActive, setFlashActive] = useState(false);
  const [viewMode, setViewMode] = useState<'viewfinder' | 'gallery'>('viewfinder');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  useEffect(() => {
    if (!useLiveCam) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCamReady(false);
      return;
    }

    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Webcam API unavailable in browser');
      setUseLiveCam(false);
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCamReady(true);
        setCamError(null);
        onLog('V4L2', 'Opened /dev/video0 MMAP 2-ring stream (720x960)');
      })
      .catch(() => {
        if (!cancelled) {
          setCamError('Camera permission denied — using Studio Sample');
          setUseLiveCam(false);
          onToast('Using Studio Sample viewfinder');
        }
      });

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [useLiveCam]);

  const handleShutter = () => {
    playShutterSound(volume);
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 140);

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.filter = selectedFilter.canvasFilter;
      if (useLiveCam && camReady && videoRef.current && videoRef.current.readyState >= 2) {
        const vw = videoRef.current.videoWidth || 480;
        const vh = videoRef.current.videoHeight || 640;
        const scale = Math.max(canvas.width / vw, canvas.height / vh);
        const w = vw * scale;
        const h = vh * scale;
        ctx.drawImage(videoRef.current, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      } else if (sampleImgRef.current && sampleImgRef.current.complete) {
        const iw = sampleImgRef.current.naturalWidth || 480;
        const ih = sampleImgRef.current.naturalHeight || 640;
        const scale = Math.max(canvas.width / iw, canvas.height / ih);
        const w = iw * scale;
        const h = ih * scale;
        ctx.drawImage(sampleImgRef.current, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    const sizeKb = Math.round((dataUrl.length * 0.75) / 1024);
    const nowStr = new Date().toTimeString().slice(0, 5);

    const newPhoto: CapturedPhoto = {
      id: `pic_${Date.now()}`,
      dataUrl,
      filterName: selectedFilter.label,
      timestamp: nowStr,
      sizeKb,
    };

    onCapture(newPhoto);
    onLog('V4L2', `Captured JPEG frame (${sizeKb} KB, preset="${selectedFilter.label}")`);
    onToast(`Saved photo (${sizeKb} KB)`);
  };

  if (viewMode === 'gallery') {
    const activePhoto = photos.find((p) => p.id === selectedPhotoId);
    return (
      <div className="flex flex-col h-full bg-[#090B10] text-slate-100">
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#121620] border-b border-white/10">
          <button
            onClick={() => {
              if (activePhoto) {
                setSelectedPhotoId(null);
              } else {
                setViewMode('viewfinder');
              }
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white min-h-[36px] px-2 -ml-2 rounded-lg active:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{activePhoto ? 'All Photos' : 'Viewfinder'}</span>
          </button>
          <span className="text-xs font-semibold text-slate-200 tabular-nums">
            Gallery · {photos.length}
          </span>
          <div className="w-12" />
        </div>

        {activePhoto ? (
          <div className="flex-1 flex flex-col justify-between p-3 bg-black">
            <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl border border-white/10">
              <img
                src={activePhoto.dataUrl}
                alt={`Captured ${activePhoto.filterName}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="mt-3 flex items-center justify-between px-1">
              <div className="text-xs text-slate-400 tabular-nums">
                {activePhoto.filterName} · {activePhoto.timestamp} · {activePhoto.sizeKb} KB
              </div>
              <button
                onClick={() => {
                  onDeletePhoto(activePhoto.id);
                  setSelectedPhotoId(null);
                  onToast('Photo removed from 4 GB flash');
                }}
                className="flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 px-2.5 py-1.5 rounded-lg bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 os-scroll">
            {photos.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 text-slate-400">
                <ImageIcon className="w-9 h-9 mb-2 text-slate-500" />
                <p className="text-sm font-medium text-slate-300">No captures yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Snap a photo with Uski woh Aankhein to store it on 4 GB eMMC flash.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => setSelectedPhotoId(photo.id)}
                    className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/10 bg-slate-900 group focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.filterName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                    />
                    <span className="absolute bottom-1 right-1 text-[9px] font-mono bg-black/70 text-slate-200 px-1 rounded tabular-nums">
                      {photo.sizeKb}K
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black text-white select-none">
      {/* Top Camera Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-black/80 border-b border-white/10 z-10">
        <div>
          <div className="text-xs font-semibold tracking-tight text-white">Uski woh Aankhein</div>
          <div className="text-[10px] text-amber-300/90 font-mono tabular-nums">
            V4L2 · {useLiveCam && camReady ? 'LIVE /dev/video0' : 'SAMPLE BUFFER'} · 36.4 MB
          </div>
        </div>
        <button
          onClick={() => setUseLiveCam((v) => !v)}
          className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 transition-colors whitespace-nowrap"
          title="Toggle Live Webcam"
        >
          {useLiveCam ? <RefreshCw className="w-3 h-3" /> : <Video className="w-3 h-3" />}
          <span>{useLiveCam ? 'Sample' : 'Live Cam'}</span>
        </button>
      </div>

      {/* Viewfinder Canvas */}
      <div className="relative flex-1 bg-neutral-950 overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ filter: selectedFilter.cssFilter }}
          className={`w-full h-full object-cover ${useLiveCam && camReady ? 'block' : 'hidden'}`}
        />

        <img
          ref={sampleImgRef}
          src={VIEWFINDER_SAMPLE_URL}
          alt="Uski woh Aankhein sample viewfinder"
          referrerPolicy="no-referrer"
          style={{ filter: selectedFilter.cssFilter }}
          className={`w-full h-full object-cover ${useLiveCam && camReady ? 'hidden' : 'block'}`}
        />

        {/* Subtle Rule-of-Thirds Focus Grid */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-20">
          <div className="border-r border-b border-white/50" />
          <div className="border-r border-b border-white/50" />
          <div className="border-b border-white/50" />
          <div className="border-r border-b border-white/50" />
          <div className="border-r border-b border-white/50" />
          <div className="border-b border-white/50" />
          <div className="border-r border-white/50" />
          <div className="border-r border-white/50" />
          <div />
        </div>

        {/* Center Eye Focus Reticle */}
        <div className="pointer-events-none absolute w-20 h-20 border border-amber-400/70 rounded-xl flex items-start justify-between p-1">
          <span className="text-[9px] font-mono text-amber-300 bg-black/60 px-1 rounded">AF</span>
        </div>

        {camError && (
          <div className="absolute top-3 left-3 right-3 text-center text-[10px] bg-black/75 text-amber-200 px-2.5 py-1 rounded-md border border-amber-500/30">
            {camError}
          </div>
        )}

        {/* Shutter Flash */}
        {flashActive && <div className="absolute inset-0 bg-white/85 pointer-events-none z-20" />}
      </div>

      {/* Filter Selector Strip */}
      <div className="flex items-center gap-1.5 px-3 py-2 bg-[#0D0F16] border-t border-white/10 overflow-x-auto os-scroll">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mr-1" />
        {FILTER_PRESETS.map((preset) => {
          const active = selectedFilter.id === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => {
                setSelectedFilter(preset);
                onLog('LVGL', `Switched optical shader to "${preset.label}"`);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Shutter Controls */}
      <div className="h-[82px] bg-[#08090D] px-6 flex items-center justify-between">
        <button
          onClick={() => setViewMode('gallery')}
          className="w-11 h-11 rounded-xl overflow-hidden border border-white/20 bg-slate-900 flex items-center justify-center hover:border-amber-400 transition-colors"
          aria-label="Open Gallery"
        >
          {photos.length > 0 ? (
            <img src={photos[0].dataUrl} alt="Latest capture" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}
        </button>

        <button
          onClick={handleShutter}
          aria-label="Capture Photo"
          className="w-14 h-14 rounded-full border-[3px] border-white flex items-center justify-center active:scale-90 transition-transform"
        >
          <span className="w-11 h-11 rounded-full bg-rose-500 flex items-center justify-center shadow-inner">
            <Camera className="w-5 h-5 text-white" />
          </span>
        </button>

        <div className="w-11 text-right text-[10px] font-mono text-slate-400 tabular-nums">
          {photos.length} IMG
        </div>
      </div>
    </div>
  );
};
