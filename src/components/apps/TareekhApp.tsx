import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { CalendarEvent } from '../../types/os';

interface TareekhAppProps {
  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onToggleEvent: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  onLog: (subsystem: 'LVGL' | 'SQLITE', message: string) => void;
  onToast: (msg: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const CATEGORY_META: Record<
  CalendarEvent['category'],
  { label: string; dot: string; badge: string }
> = {
  hearing: {
    label: 'Hearing',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  chai: {
    label: 'Chai',
    dot: 'bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  chugli: {
    label: 'Chugli',
    dot: 'bg-sky-400',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  tech: {
    label: 'Kernel',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TareekhApp: React.FC<TareekhAppProps> = ({
  events,
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
  onLog,
  onToast,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth());
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  const [addingOpen, setAddingOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('18:30');
  const [newCategory, setNewCategory] = useState<CalendarEvent['category']>('hearing');

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(viewMonth + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ day: d, key: `${viewYear}-${m}-${dayStr}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of events) {
      if (!map[ev.dateKey]) map[ev.dateKey] = [];
      map[ev.dateKey].push(ev);
    }
    return map;
  }, [events]);

  const selectedEvents = useMemo(() => {
    const list = eventsByDate[selectedKey] || [];
    return [...list].sort((a, b) => a.time.localeCompare(b.time));
  }, [eventsByDate, selectedKey]);

  const selectedDatePretty = useMemo(() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }, [selectedKey]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    onLog('LVGL', `Tareekh rendered ${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
  };

  const jumpToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddEvent({
      dateKey: selectedKey,
      title: trimmed,
      time: newTime || '12:00',
      category: newCategory,
      done: false,
    });
    setNewTitle('');
    setAddingOpen(false);
    onLog('SQLITE', `INSERT INTO tareekh_events (${selectedKey}, "${trimmed}")`);
    onToast(`Tareekh fixed: ${selectedDatePretty}`);
  };

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">Tareekh pe Tareekh</div>
          <div className="text-[10px] font-mono text-orange-400 tabular-nums">
            POSIX tm + SQLite · 4.4 MB RSS
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedKey !== todayKey && (
            <button
              onClick={jumpToday}
              className="px-2 py-1 rounded-lg bg-[#0E121A] border border-white/10 text-[10px] font-semibold text-slate-200 hover:border-orange-400"
            >
              Today
            </button>
          )}
          <button
            onClick={() => setAddingOpen((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-[11px] font-semibold text-slate-950 flex items-center gap-1 transition-colors"
          >
            {addingOpen ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            <span>{addingOpen ? 'Cancel' : 'Tareekh'}</span>
          </button>
        </div>
      </div>

      {/* Month Strip */}
      <div className="px-3.5 py-2 bg-[#11151E] border-b border-white/10 flex items-center justify-between">
        <button
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          className="w-7 h-7 rounded-lg bg-[#181E2B] hover:bg-white/10 flex items-center justify-center text-slate-300"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
          <CalendarDays className="w-3.5 h-3.5 text-orange-400" />
          <span>{monthLabel}</span>
        </div>

        <button
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="w-7 h-7 rounded-lg bg-[#181E2B] hover:bg-white/10 flex items-center justify-center text-slate-300"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Month Grid */}
      <div className="px-3 pt-2.5 pb-2 border-b border-white/10 bg-[#0D1018]">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((wd, idx) => (
            <div
              key={`${wd}-${idx}`}
              className="text-center text-[10px] font-mono text-slate-500 font-semibold py-0.5"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => {
            if (cell.day === null) {
              return <div key={cell.key} className="h-8" />;
            }
            const isSelected = cell.key === selectedKey;
            const isToday = cell.key === todayKey;
            const dayEvents = eventsByDate[cell.key] || [];

            return (
              <button
                key={cell.key}
                onClick={() => setSelectedKey(cell.key)}
                className={`h-8 rounded-lg flex flex-col items-center justify-center relative transition-colors ${
                  isSelected
                    ? 'bg-orange-500 text-slate-950 font-bold'
                    : isToday
                    ? 'bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/60 font-semibold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <span className="text-[11px] tabular-nums leading-none">{cell.day}</span>
                {dayEvents.length > 0 && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className={`w-1 h-1 rounded-full ${
                          isSelected ? 'bg-slate-950' : CATEGORY_META[ev.category].dot
                        }`}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Event Inline Drawer */}
      {addingOpen && (
        <form
          onSubmit={handleCreate}
          className="px-3.5 py-2.5 bg-[#151A26] border-b border-orange-500/30 space-y-2"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={`Event for ${selectedDatePretty}...`}
            autoFocus
            className="w-full bg-[#0E121A] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-400"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="bg-[#0E121A] border border-white/15 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-orange-400"
            />
            <div className="flex-1 flex items-center gap-1 overflow-x-auto">
              {(Object.keys(CATEGORY_META) as CalendarEvent['category'][]).map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setNewCategory(cat)}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-colors whitespace-nowrap ${
                    newCategory === cat
                      ? CATEGORY_META[cat].badge
                      : 'bg-[#0E121A] text-slate-400 border-white/10'
                  }`}
                >
                  {CATEGORY_META[cat].label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-[11px] font-semibold text-slate-950 shrink-0"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Selected Date Agenda */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 os-scroll">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-200">
            {selectedDatePretty} {selectedKey === todayKey ? '· Today' : ''}
          </span>
          <span className="font-mono text-slate-400 tabular-nums">
            {selectedEvents.length} {selectedEvents.length === 1 ? 'tareekh' : 'tareekhein'}
          </span>
        </div>

        {selectedEvents.length === 0 ? (
          <div className="py-6 px-3 rounded-xl bg-[#131823] border border-white/5 text-center space-y-1.5">
            <p className="text-xs font-medium text-slate-300">Koi tareekh nahi lagi aaj!</p>
            <p className="text-[11px] text-slate-500">
              Tap <span className="text-orange-400 font-medium">+ Tareekh</span> to schedule a hearing, chai break, or chugli.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {selectedEvents.map((ev) => {
              const cat = CATEGORY_META[ev.category];
              return (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl bg-[#141925] border border-white/10 flex items-center gap-2.5"
                >
                  <button
                    onClick={() => {
                      onToggleEvent(ev.id);
                      onLog('SQLITE', `UPDATE tareekh_events SET done=${!ev.done} WHERE id='${ev.id}'`);
                    }}
                    aria-label="Toggle event done"
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      ev.done
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                        : 'border-white/25 hover:border-orange-400'
                    }`}
                  >
                    {ev.done && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-medium truncate ${
                        ev.done ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {ev.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {ev.time}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded border ${cat.badge}`}>
                        {cat.label}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onDeleteEvent(ev.id);
                      onLog('SQLITE', `DELETE FROM tareekh_events WHERE id='${ev.id}'`);
                    }}
                    aria-label="Delete event"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
