import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Music,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CalendarEvent, CapturedPhoto, ChatThread } from '../../types/os';
import { SANGEET_TRACKS, TOTAL_STORAGE_MB } from '../../data/initialOsData';

interface AlmiraAppProps {
  photos: CapturedPhoto[];
  threads: ChatThread[];
  calendarEvents: CalendarEvent[];
  usedStorageMb: number;
  onDeletePhoto: (id: string) => void;
  onLog: (subsystem: 'KERNEL' | 'LVGL', message: string) => void;
  onToast: (msg: string) => void;
}

interface VirtualFileNode {
  id: string;
  parentPath: string;
  name: string;
  kind: 'dir' | 'text' | 'image' | 'audio' | 'db';
  sizeKb: number;
  modified: string;
  content?: string;
  imageUrl?: string;
  photoId?: string;
  deletable?: boolean;
}

const STATIC_DIRS: VirtualFileNode[] = [
  { id: 'd_media', parentPath: '/', name: 'media', kind: 'dir', sizeKb: 0, modified: 'Today' },
  { id: 'd_data', parentPath: '/', name: 'data', kind: 'dir', sizeKb: 0, modified: 'Today' },
  { id: 'd_home', parentPath: '/', name: 'home', kind: 'dir', sizeKb: 0, modified: 'Today' },
  { id: 'd_etc', parentPath: '/', name: 'etc', kind: 'dir', sizeKb: 0, modified: 'System' },
  { id: 'd_dcim', parentPath: '/media', name: 'dcim', kind: 'dir', sizeKb: 0, modified: 'Today' },
  { id: 'd_music', parentPath: '/media', name: 'music', kind: 'dir', sizeKb: 0, modified: 'Today' },
];

const STATIC_SYSTEM_FILES: VirtualFileNode[] = [
  {
    id: 'f_motd',
    parentPath: '/etc',
    name: 'chutiyos-release',
    kind: 'text',
    sizeKb: 1,
    modified: 'Build 1.0',
    content:
      'PRETTY_NAME="ChutiyOS 1.0 (Non-Android C++20)"\nARCH=armv8-a\nRAM_BUDGET=1024MB\nSTORAGE_TARGET=4096MB\nCOMPOSITOR=wlroots-micro\nSHELL=lvgl-cpp20\nART_JVM=disabled\n',
  },
  {
    id: 'f_fstab',
    parentPath: '/etc',
    name: 'fstab',
    kind: 'text',
    sizeKb: 1,
    modified: 'System',
    content:
      '/dev/mmcblk0p1  /       squashfs  ro,relatime        0 1\n/dev/mmcblk0p2  /data   f2fs      rw,noatime,discard 0 2\nzram0           none    swap      sw,pri=100         0 0\n',
  },
  {
    id: 'f_readme',
    parentPath: '/home',
    name: 'todo_hostel.txt',
    kind: 'text',
    sizeKb: 2,
    modified: '16:10',
    content:
      '1. Papa ko call back karna hai (14 missed calls)\n2. Sharma ji ke bete ko 162 MB idle RAM dikhani hai\n3. Tapri pe chai ka 45 INR hisab Paisa Udao se bhejna hai\n',
  },
];

export const AlmiraApp: React.FC<AlmiraAppProps> = ({
  photos,
  threads,
  calendarEvents,
  usedStorageMb,
  onDeletePhoto,
  onLog,
  onToast,
}) => {
  const [cwd, setCwd] = useState<string>('/');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customNodes, setCustomNodes] = useState<VirtualFileNode[]>([]);
  const [previewFile, setPreviewFile] = useState<VirtualFileNode | null>(null);
  const [creatingKind, setCreatingKind] = useState<'dir' | 'text' | null>(null);
  const [newName, setNewName] = useState<string>('');
  const [newBody, setNewBody] = useState<string>('');

  const allNodes = useMemo(() => {
    const photoNodes: VirtualFileNode[] = photos.map((p, idx) => ({
      id: `photo_${p.id}`,
      parentPath: '/media/dcim',
      name: `IMG_${String(idx + 1).padStart(3, '0')}_${p.filterName.toLowerCase().replace(/[^a-z0-9]/g, '')}.jpg`,
      kind: 'image',
      sizeKb: p.sizeKb,
      modified: p.timestamp,
      imageUrl: p.dataUrl,
      content: p.caption || `Captured with ${p.filterName}`,
      photoId: p.id,
      deletable: true,
    }));

    const trackNodes: VirtualFileNode[] = SANGEET_TRACKS.map((t) => ({
      id: `mp3_${t.id}`,
      parentPath: '/media/music',
      name: `${t.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.mp3`,
      kind: 'audio',
      sizeKb: Math.round(t.durationSec * 16),
      modified: `${t.bpm} BPM`,
      content: `Track: ${t.title}\nArtist: ${t.artist}\nAlbum: ${t.album}\nDuration: ${t.durationSec}s\nDecoder: minimp3 -> TinyALSA`,
    }));

    const msgCount = threads.reduce((acc, t) => acc + t.messages.length, 0);
    const dbNodes: VirtualFileNode[] = [
      {
        id: 'db_chugli',
        parentPath: '/data',
        name: 'chugli.db',
        kind: 'db',
        sizeKb: Math.round(48 + msgCount * 2),
        modified: `${msgCount} msgs`,
        content: `SQLite 3 WAL Database\nTables: chugli_threads (${threads.length}), chugli_msgs (${msgCount})\nJournal mode: WAL`,
      },
      {
        id: 'db_tareekh',
        parentPath: '/data',
        name: 'tareekh.db',
        kind: 'db',
        sizeKb: Math.round(24 + calendarEvents.length * 1.5),
        modified: `${calendarEvents.length} events`,
        content: `SQLite 3 Calendar Store\nScheduled entries: ${calendarEvents.length}\nEngine: POSIX <ctime> + sqlite3`,
      },
      {
        id: 'db_upi',
        parentPath: '/data',
        name: 'upi_ledger.db',
        kind: 'db',
        sizeKb: 36,
        modified: 'Encrypted',
        content: 'Shared NPCI ledger for Paisa Udao & Paisa Kamao\nCipher: AES-256-GCM',
      },
    ];

    return [
      ...STATIC_DIRS,
      ...STATIC_SYSTEM_FILES,
      ...photoNodes,
      ...trackNodes,
      ...dbNodes,
      ...customNodes,
    ];
  }, [photos, threads, calendarEvents, customNodes]);

  const visibleNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? allNodes.filter((n) => n.name.toLowerCase().includes(q))
      : allNodes.filter((n) => n.parentPath === cwd);

    return [...list].sort((a, b) => {
      if (a.kind === 'dir' && b.kind !== 'dir') return -1;
      if (a.kind !== 'dir' && b.kind === 'dir') return 1;
      return a.name.localeCompare(b.name);
    });
  }, [allNodes, cwd, searchQuery]);

  const breadcrumbs = useMemo(() => {
    if (cwd === '/') return [{ label: 'root', path: '/' }];
    const parts = cwd.split('/').filter(Boolean);
    const trail = [{ label: 'root', path: '/' }];
    let acc = '';
    for (const part of parts) {
      acc += `/${part}`;
      trail.push({ label: part, path: acc });
    }
    return trail;
  }, [cwd]);

  const handleOpenNode = (node: VirtualFileNode) => {
    if (node.kind === 'dir') {
      const target = node.parentPath === '/' ? `/${node.name}` : `${node.parentPath}/${node.name}`;
      setCwd(target);
      setSearchQuery('');
      onLog('KERNEL', `Almira opendir("${target}")`);
      return;
    }
    setPreviewFile(node);
    onLog('LVGL', `Almira opened ${node.name} (${node.sizeKb} KB)`);
  };

  const handleCreateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim().replace(/[/\\]/g, '');
    if (!cleaned || !creatingKind) return;

    const finalName =
      creatingKind === 'text' && !cleaned.includes('.') ? `${cleaned}.txt` : cleaned;
    const node: VirtualFileNode = {
      id: `custom_${Date.now()}`,
      parentPath: cwd,
      name: finalName,
      kind: creatingKind,
      sizeKb: creatingKind === 'dir' ? 0 : Math.max(1, Math.ceil((newBody.length || 24) / 1024)),
      modified: 'Just now',
      content: creatingKind === 'text' ? newBody || 'Empty note created in Almira.' : undefined,
      deletable: true,
    };

    setCustomNodes((prev) => [node, ...prev]);
    onLog(
      'KERNEL',
      `Almira ${creatingKind === 'dir' ? 'mkdir' : 'creat'}("${cwd === '/' ? '' : cwd}/${finalName}")`
    );
    onToast(creatingKind === 'dir' ? `Created folder ${finalName}` : `Saved ${finalName}`);
    setCreatingKind(null);
    setNewName('');
    setNewBody('');
  };

  const handleDeleteNode = (node: VirtualFileNode) => {
    if (node.photoId) {
      onDeletePhoto(node.photoId);
      onToast(`Deleted ${node.name} from DCIM`);
      onLog('KERNEL', `unlink("/media/dcim/${node.name}")`);
    } else if (node.deletable) {
      const targetFull =
        node.parentPath === '/' ? `/${node.name}` : `${node.parentPath}/${node.name}`;
      setCustomNodes((prev) =>
        prev.filter((n) => n.id !== node.id && !n.parentPath.startsWith(targetFull))
      );
      onToast(`Removed ${node.name}`);
      onLog('KERNEL', `Almira removed "${targetFull}"`);
    }
    if (previewFile?.id === node.id) setPreviewFile(null);
  };

  const storagePct = Math.min(100, (usedStorageMb / TOTAL_STORAGE_MB) * 100);

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100 relative">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white">Almira</div>
          <div className="text-[10px] font-mono text-amber-400 tabular-nums">
            F2FS Explorer · {usedStorageMb.toFixed(0)} / {TOTAL_STORAGE_MB} MB
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setCreatingKind('dir')}
            title="New Folder"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-amber-300 flex items-center justify-center transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCreatingKind('text')}
            title="New Note"
            className="px-2.5 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>File</span>
          </button>
        </div>
      </div>

      {/* eMMC Quick Bar & Search */}
      <div className="px-3 py-2 bg-[#11151E] border-b border-white/10 space-y-2">
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
          <HardDrive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500" style={{ width: `${storagePct}%` }} />
          </div>
          <span>{(TOTAL_STORAGE_MB - usedStorageMb).toFixed(0)} MB free</span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files across /media, /data, /etc..."
            className="w-full bg-[#181E2B] border border-white/10 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear file search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Breadcrumbs */}
        {!searchQuery && (
          <div className="flex items-center gap-1 overflow-x-auto text-[10.5px] font-mono text-slate-400">
            {breadcrumbs.map((bc, idx) => (
              <React.Fragment key={bc.path}>
                {idx > 0 && <ChevronRight className="w-3 h-3 shrink-0 text-slate-600" />}
                <button
                  onClick={() => setCwd(bc.path)}
                  className={`px-1.5 py-0.5 rounded hover:bg-white/10 whitespace-nowrap ${
                    idx === breadcrumbs.length - 1 ? 'text-amber-300 font-semibold' : ''
                  }`}
                >
                  {bc.label}
                </button>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* File List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5 os-scroll">
        {visibleNodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <Folder className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs font-medium text-slate-300">Directory is empty</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tap + File or folder icon above to create items here.
            </p>
          </div>
        ) : (
          visibleNodes.map((node) => {
            const icon =
              node.kind === 'dir' ? (
                <Folder className="w-4 h-4 text-amber-400" />
              ) : node.kind === 'image' ? (
                <ImageIcon className="w-4 h-4 text-fuchsia-400" />
              ) : node.kind === 'audio' ? (
                <Music className="w-4 h-4 text-rose-400" />
              ) : node.kind === 'db' ? (
                <FileCode2 className="w-4 h-4 text-cyan-400" />
              ) : (
                <FileText className="w-4 h-4 text-sky-400" />
              );

            return (
              <div
                key={node.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-white/5 transition-colors"
              >
                <button
                  onClick={() => handleOpenNode(node)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#151A25] border border-white/10 flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">{node.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {node.kind === 'dir'
                        ? `Directory · ${node.modified}`
                        : `${node.sizeKb} KB · ${node.modified}`}
                    </div>
                  </div>
                </button>

                {node.deletable && (
                  <button
                    onClick={() => handleDeleteNode(node)}
                    title={`Delete ${node.name}`}
                    className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Create File / Folder Modal */}
      {creatingKind && (
        <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateEntry}
            className="w-full rounded-2xl bg-[#151A25] border border-white/15 p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                {creatingKind === 'dir' ? 'New Folder' : 'New Text File'} in {cwd}
              </span>
              <button
                type="button"
                onClick={() => setCreatingKind(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={creatingKind === 'dir' ? 'folder_name' : 'notes.txt'}
              className="w-full bg-[#0E121A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            {creatingKind === 'text' && (
              <textarea
                rows={3}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Write file contents..."
                className="w-full bg-[#0E121A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 resize-none"
              />
            )}
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950"
            >
              Create
            </button>
          </form>
        </div>
      )}

      {/* File Preview Sheet */}
      {previewFile && (
        <div className="absolute inset-0 z-20 bg-[#0B0E14] flex flex-col">
          <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{previewFile.name}</div>
              <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                {previewFile.parentPath} · {previewFile.sizeKb} KB
              </div>
            </div>
            <button
              onClick={() => setPreviewFile(null)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-medium text-white shrink-0"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 os-scroll space-y-3">
            {previewFile.imageUrl && (
              <img
                src={previewFile.imageUrl}
                alt={previewFile.name}
                referrerPolicy="no-referrer"
                className="w-full rounded-xl border border-white/10 object-cover max-h-60"
              />
            )}
            <pre className="p-3 rounded-xl bg-[#151A25] border border-white/10 text-[11px] font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
              {previewFile.content || 'Binary asset stored on F2FS partition.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
