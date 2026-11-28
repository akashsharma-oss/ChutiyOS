import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  History,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';

export const ChaiMeCheeniLogo: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
  </svg>
);

interface ChaiMeCheeniAppProps {
  onLog: (subsystem: 'LVGL' | 'WLROOTS', message: string) => void;
  onToast: (msg: string) => void;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: ChatTurn[];
}

const STARTER_PROMPTS = [
  'Explain C++20 std::span in 3 bullets',
  'Chai + samosa budget for ₹200/week',
  'How does Linux zram save 1 GB RAM?',
  'Write a witty Hinglish excuse for Papa',
];

export const ChaiMeCheeniApp: React.FC<ChaiMeCheeniAppProps> = ({ onLog, onToast }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: 'sess_1', title: 'New Chat', messages: [] },
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string>('sess_1');
  const [input, setInput] = useState<string>('');
  const [streaming, setStreaming] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages, streaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleNewChat = () => {
    if (streaming) abortRef.current?.abort();
    const id = `sess_${Date.now()}`;
    setSessions((prev) => [{ id, title: 'New Chat', messages: [] }, ...prev]);
    setActiveSessionId(id);
    setErrorMsg(null);
    setHistoryOpen(false);
    setStreaming(false);
  };

  const handleDeleteSession = (id: string) => {
    if (sessions.length === 1) {
      setSessions([{ id: 'sess_reset', title: 'New Chat', messages: [] }]);
      setActiveSessionId('sess_reset');
      setHistoryOpen(false);
      return;
    }
    const nextList = sessions.filter((s) => s.id !== id);
    setSessions(nextList);
    if (activeSessionId === id) {
      setActiveSessionId(nextList[0].id);
    }
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const sendMessage = async (rawPrompt: string) => {
    const text = rawPrompt.trim();
    if (!text || streaming) return;

    const targetSessionId = activeSession.id;
    const userMsg: ChatTurn = { id: `u_${Date.now()}`, role: 'user', text };
    const assistantId = `a_${Date.now() + 1}`;
    const assistantMsg: ChatTurn = { id: assistantId, role: 'assistant', text: '' };

    const updatedHistory = [...activeSession.messages, userMsg];

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== targetSessionId) return s;
        return {
          ...s,
          title: s.messages.length === 0 ? text.slice(0, 28) : s.title,
          messages: [...s.messages, userMsg, assistantMsg],
        };
      })
    );
    setInput('');
    setErrorMsg(null);
    setStreaming(true);
    onLog('WLROOTS', `Chai me Cheeni POST /api/chai-chat (${updatedHistory.length} turns)`);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        let serverError = `Request failed (${res.status})`;
        try {
          const errPayload = (await res.json()) as { error?: string };
          if (errPayload?.error) serverError = errPayload.error;
        } catch {
          // ignore non-JSON body
        }
        throw new Error(serverError);
      }

      if (!res.body) {
        throw new Error('Empty response stream from server.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload) as { text?: string; error?: string };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              setSessions((prev) =>
                prev.map((s) =>
                  s.id === targetSessionId
                    ? {
                        ...s,
                        messages: s.messages.map((m) =>
                          m.id === assistantId ? { ...m, text: m.text + parsed.text } : m
                        ),
                      }
                    : s
                )
              );
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }

      setStreaming(false);
      onLog('LVGL', 'Chai me Cheeni stream complete');
    } catch (err: unknown) {
      setStreaming(false);
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to complete response. Please try again.';
      setErrorMsg(message);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                messages: s.messages.filter((m) => m.id !== assistantId || m.text.length > 0),
              }
            : s
        )
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleCopy = (msg: ChatTurn) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(msg.text);
    }
    setCopiedId(msg.id);
    onToast('Copied reply');
    setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
  };

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100 relative">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#10A37F] flex items-center justify-center text-white shrink-0">
            <ChaiMeCheeniLogo className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">Chai me Cheeni</div>
            <div className="text-[9.5px] font-mono text-[#10A37F] tabular-nums">
              AI Assistant · 14.8 MB RSS
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label="Chat history"
            title="Chat history"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center transition-colors"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            onClick={handleNewChat}
            aria-label="New chat"
            title="New chat"
            className="w-8 h-8 rounded-lg bg-[#10A37F] hover:bg-[#0e8f6f] text-white flex items-center justify-center transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 os-scroll">
        {activeSession.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-2 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#10A37F]/15 border border-[#10A37F]/35 flex items-center justify-center text-[#10A37F]">
              <ChaiMeCheeniLogo className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-white">Chai me Cheeni</h2>
              <p className="text-[11px] text-slate-400">
                Ask anything — code, chai math, or Linux kernel tips.
              </p>
            </div>
            <div className="w-full grid grid-cols-1 gap-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => void sendMessage(prompt)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#151A25] hover:bg-white/10 border border-white/10 text-[11px] text-slate-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {activeSession.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#10A37F] text-white px-3 py-2 text-xs leading-relaxed">
                    {msg.text}
                  </div>
                ) : (
                  <div className="max-w-[92%] flex items-start gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#10A37F] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <ChaiMeCheeniLogo className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="rounded-2xl rounded-tl-sm bg-[#151A25] border border-white/10 px-3 py-2 text-xs text-slate-100 leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text || (
                          <span className="text-slate-400 font-mono text-[10.5px]">
                            Brewing response...
                          </span>
                        )}
                      </div>
                      {msg.text && !streaming && (
                        <button
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white px-1"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mx-3 mb-2 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-[11px] text-rose-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span className="flex-1 leading-snug">{errorMsg}</span>
          <button
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="text-rose-300 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 bg-[#151A25] border-t border-white/10 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message Chai me Cheeni..."
          disabled={streaming}
          className="flex-1 bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#10A37F] disabled:opacity-60"
        />
        {streaming ? (
          <button
            type="button"
            onClick={handleStopStreaming}
            aria-label="Stop response"
            className="w-9 h-9 rounded-xl bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center shrink-0"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="w-9 h-9 rounded-xl bg-[#10A37F] hover:bg-[#0e8f6f] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* History Drawer */}
      {historyOpen && (
        <div className="absolute inset-0 z-25 bg-black/80 backdrop-blur-md p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-white">Conversations</span>
            <button
              onClick={() => setHistoryOpen(false)}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-white"
            >
              Done
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 os-scroll">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  s.id === activeSession.id
                    ? 'bg-[#10A37F]/15 border-[#10A37F]/40'
                    : 'bg-[#151A25] border-white/10'
                }`}
              >
                <button
                  onClick={() => {
                    setActiveSessionId(s.id);
                    setHistoryOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="text-xs font-semibold text-white truncate">{s.title}</div>
                  <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {s.messages.length} messages
                  </div>
                </button>
                <button
                  onClick={() => handleDeleteSession(s.id)}
                  aria-label="Delete conversation"
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-rose-500/30 text-slate-300 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
