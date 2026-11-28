import React, { useState } from 'react';
import { ArrowLeft, Camera, Heart, Image as ImageIcon, Trash2 } from 'lucide-react';
import { CapturedPhoto } from '../../types/os';

interface UskiYaadeinAppProps {
  photos: CapturedPhoto[];
  onToggleFavorite: (id: string) => void;
  onDeletePhoto: (id: string) => void;
  onOpenCamera: () => void;
  onLog: (subsystem: 'LVGL' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

export const UskiYaadeinApp: React.FC<UskiYaadeinAppProps> = ({
  photos,
  onToggleFavorite,
  onDeletePhoto,
  onOpenCamera,
  onLog,
  onToast,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'favorites'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visiblePhotos =
    filterTab === 'favorites' ? photos.filter((p) => p.favorite) : photos;

  const activePhoto = photos.find((p) => p.id === selectedId) || null;
  const totalKb = photos.reduce((acc, p) => acc + p.sizeKb, 0);

  if (activePhoto) {
    return (
      <div className="flex flex-col h-full bg-[#080A0F] text-slate-100">
        <div className="px-3 py-2.5 bg-[#11151E] border-b border-white/10 flex items-center justify-between">
          <button
            onClick={() => setSelectedId(null)}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white px-2 py-1 -ml-1 rounded-lg hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Uski Yaadein</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                onToggleFavorite(activePhoto.id);
                onLog('LVGL', `Toggled favorite on ${activePhoto.id}`);
              }}
              aria-label="Favorite memory"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                activePhoto.favorite
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${activePhoto.favorite ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={() => {
                onDeletePhoto(activePhoto.id);
                setSelectedId(null);
                onToast('Removed from Uski Yaadein');
              }}
              aria-label="Delete photo"
              className="w-8 h-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 p-3 flex items-center justify-center bg-black overflow-hidden">
          <img
            src={activePhoto.dataUrl}
            alt={activePhoto.caption || activePhoto.filterName}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain rounded-xl border border-white/10"
          />
        </div>

        <div className="px-4 py-3 bg-[#11151E] border-t border-white/10 space-y-1">
          <div className="text-xs font-medium text-white">
            {activePhoto.caption || `Captured via Uski woh Aankhein`}
          </div>
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            {activePhoto.filterName} · {activePhoto.timestamp} · {activePhoto.sizeKb} KB
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Uski Yaadein</div>
          <div className="text-[10px] font-mono text-pink-400 tabular-nums">
            libjpeg-turbo · {photos.length} memories · {totalKb} KB
          </div>
        </div>
        <button
          onClick={onOpenCamera}
          className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Snap</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-2 p-1 bg-[#11151E] border-b border-white/10 text-xs">
        <button
          onClick={() => setFilterTab('all')}
          className={`py-1.5 rounded-md font-medium transition-colors ${
            filterTab === 'all' ? 'bg-[#1F2737] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          All Memories ({photos.length})
        </button>
        <button
          onClick={() => setFilterTab('favorites')}
          className={`py-1.5 rounded-md font-medium transition-colors ${
            filterTab === 'favorites'
              ? 'bg-[#1F2737] text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Favorites ({photos.filter((p) => p.favorite).length})
        </button>
      </div>

      {/* Memory Grid */}
      <div className="flex-1 overflow-y-auto p-3 os-scroll">
        {visiblePhotos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 text-slate-400">
            <ImageIcon className="w-9 h-9 mb-2 text-slate-500" />
            <p className="text-sm font-medium text-slate-200">No memories here yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Open Uski woh Aankhein to capture moments into Uski Yaadein.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {visiblePhotos.map((photo) => (
              <button
                key={photo.id}
                onClick={() => {
                  setSelectedId(photo.id);
                  onLog('LVGL', `Decoded RGB565 preview for ${photo.id}`);
                }}
                className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/10 bg-slate-900 text-left focus-visible:outline-2 focus-visible:outline-pink-400"
              >
                <img
                  src={photo.dataUrl}
                  alt={photo.caption || photo.filterName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                {photo.favorite && (
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-current absolute top-2 right-2" />
                )}
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="text-[11px] font-medium text-white truncate">
                    {photo.caption || photo.filterName}
                  </div>
                  <div className="text-[9px] font-mono text-slate-300 tabular-nums">
                    {photo.timestamp} · {photo.sizeKb}K
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
