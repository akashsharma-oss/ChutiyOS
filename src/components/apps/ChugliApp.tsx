import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, Search, Send, Database } from 'lucide-react';
import { ChatThread } from '../../types/os';
import { CHUGLI_AUTO_REPLIES } from '../../data/initialOsData';
import { playMessagePing } from '../../utils/audio';

interface ChugliAppProps {
  threads: ChatThread[];
  volume: number;
  onSendMessage: (threadId: string, text: string) => void;
  onReceiveReply: (threadId: string, text: string) => void;
  onMarkRead: (threadId: string) => void;
  onCreateThread: (name: string) => string;
  onLog: (subsystem: 'SQLITE' | 'LVGL', message: string) => void;
}

export const ChugliApp: React.FC<ChugliAppProps> = ({
  threads,
  volume,
  onSendMessage,
  onReceiveReply,
  onMarkRead,
  onCreateThread,
  onLog,
}) => {
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [typingThreadId, setTypingThreadId] = useState<string | null>(null);
  const [showNewComposer, setShowNewComposer] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;
  const totalMessages = threads.reduce((acc, t) => acc + t.messages.length, 0);
  const dbSizeKb = (128 + totalMessages * 1.8).toFixed(1);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, typingThreadId]);

  const handleOpenThread = (threadId: string) => {
    setActiveThreadId(threadId);
    onMarkRead(threadId);
    onLog('SQLITE', `SELECT * FROM chugli_msgs WHERE thread_id='${threadId}'`);
  };

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || !activeThread) return;

    const currentThreadId = activeThread.id;
    onSendMessage(currentThreadId, trimmed);
    setDraft('');
    onLog('SQLITE', `INSERT chugli_msgs (${trimmed.length} bytes) -> WAL flush`);

    setTypingThreadId(currentThreadId);
    setTimeout(() => {
      const pool = CHUGLI_AUTO_REPLIES[currentThreadId] || [
        'Haan bilkul, poora mohalla yahi baat kar raha hai!',
        'Achha?! Aage batao, yeh toh breaking chugli hai.',
      ];
      const reply = pool[Math.floor(Math.random() * pool.length)];
      onReceiveReply(currentThreadId, reply);
      setTypingThreadId((prev) => (prev === currentThreadId ? null : prev));
      playMessagePing(volume);
      onLog('SQLITE', `Incoming SMS packet committed to /data/chugli.db`);
    }, 850);
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newContactName.trim();
    if (!clean) return;
    const newId = onCreateThread(clean);
    setNewContactName('');
    setShowNewComposer(false);
    setActiveThreadId(newId);
    onLog('SQLITE', `Created new Chugli thread "${clean}"`);
  };

  if (activeThread) {
    return (
      <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
        <div className="flex items-center gap-2.5 px-3 py-2.5 bg-[#151A25] border-b border-white/10">
          <button
            onClick={() => setActiveThreadId(null)}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 text-slate-200"
            aria-label="Back to chats"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: activeThread.accentColor }}
          >
            {activeThread.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate text-white">{activeThread.name}</div>
            <div className="text-[10px] text-slate-400 truncate">
              {typingThreadId === activeThread.id ? 'typing chugli...' : activeThread.relation}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 os-scroll">
          {activeThread.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'out' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'out'
                    ? 'bg-sky-600 text-white rounded-br-sm'
                    : 'bg-[#1D2433] text-slate-100 border border-white/5 rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[9px] text-slate-500 mt-0.5 px-1 tabular-nums">{msg.time}</span>
            </div>
          ))}
          {typingThreadId === activeThread.id && (
            <div className="flex items-start">
              <div className="bg-[#1D2433] border border-white/5 text-slate-400 text-xs px-3 py-2 rounded-2xl rounded-bl-sm">
                typing...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-2.5 bg-[#141923] border-t border-white/10 flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder="Nayi chugli likho..."
            className="flex-1 bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            onClick={handleSend}
            disabled={!draft.trim()}
            aria-label="Send message"
            className="w-9 h-9 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 flex items-center justify-center text-white shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const filteredThreads = threads.filter((t) =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Chugli</div>
          <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 tabular-nums">
            <Database className="w-3 h-3 text-sky-400" />
            <span>chugli.db · {dbSizeKb} KB</span>
          </div>
        </div>
        <button
          onClick={() => setShowNewComposer((v) => !v)}
          className="w-8 h-8 rounded-lg bg-sky-600 hover:bg-sky-500 flex items-center justify-center text-white transition-colors"
          aria-label="New chat"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {showNewComposer && (
        <form onSubmit={handleCreateContact} className="p-2.5 bg-[#19202E] border-b border-white/10 flex gap-2">
          <input
            type="text"
            value={newContactName}
            onChange={(e) => setNewContactName(e.target.value)}
            placeholder="Contact name (e.g. Chacha Ji)"
            className="flex-1 bg-[#0B0E14] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-sky-600 text-xs font-medium text-white whitespace-nowrap"
          >
            Add
          </button>
        </form>
      )}

      <div className="p-2.5 border-b border-white/5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search threads..."
            className="w-full bg-[#151A25] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto os-scroll divide-y divide-white/5">
        {filteredThreads.map((thread) => {
          const lastMsg = thread.messages[thread.messages.length - 1];
          return (
            <button
              key={thread.id}
              onClick={() => handleOpenThread(thread.id)}
              className="w-full text-left px-3.5 py-3 flex items-center gap-3 hover:bg-white/5 active:bg-white/10 transition-colors"
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: thread.accentColor }}
              >
                {thread.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">{thread.name}</span>
                  <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                    {lastMsg?.time || 'Now'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-[11px] text-slate-400 truncate">
                    {lastMsg ? lastMsg.text : 'Start a new conversation'}
                  </p>
                  {thread.unread > 0 && (
                    <span className="text-[10px] font-bold text-sky-400 tabular-nums shrink-0">
                      {thread.unread} new
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
