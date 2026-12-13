import { useEffect, useRef, useState } from 'react';
import { HelpCircle, MessageSquare, Minimize2, Send, Shield } from 'lucide-react';
import type { HelpChatMessage } from '../types';
import { FASTAPI_BASE_URL, sendHelpBotMessage } from '../api/client';
import { formatUtcTime } from '../utils/security';

const QUICK_TOPICS = [
  'How do I use /scan?',
  'How does PII masking work?',
  'Why is this bot isolated from workspace files?',
];

function getLocalOnboardingHelp(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('/scan')) {
    return 'Run /scan in the Interactive Shell Terminal to verify SHA-256 file digests and report active ChromaDB Parent-Child chunks.';
  }
  if (q.includes('/purge')) {
    return 'Run /purge in the terminal (or click Force Volatile RAM Purge in Developer Mode) to wipe session notes, parent buffers, and call gc.collect().';
  }
  if (q.includes('pii') || q.includes('mask')) {
    return 'Pre-ingestion regex filters scrub emails to <MASKED_EMAIL_ADDRESS>, phones to <MASKED_PHONE_NUMBER>, and credentials to <REDACTED_CYBER_PRIVACY_FLAG> before vector indexing.';
  }
  if (q.includes('isolat') || q.includes('groq') || q.includes('access')) {
    return 'This Platform Helping Chatbot connects exclusively to POST /api/help-chat for onboarding help. It has zero access to workspace files, ChromaDB chunks, or user-supplied API keys.';
  }
  return 'Use the left explorer to stage or sync files, run /scan, /status, or /purge in the center shell terminal, and ask document-grounded questions in the right Agent Console.';
}

export function PlatformHelpBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<HelpChatMessage[]>([]);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMsg: HelpChatMessage = {
      id: `help-u-${Date.now()}`,
      role: 'user',
      timestamp: formatUtcTime(),
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    const result = await sendHelpBotMessage({ question: trimmed });

    setIsSending(false);

    if (result.ok && result.data) {
      setMessages((prev) => [
        ...prev,
        {
          id: `help-b-${Date.now()}`,
          role: 'bot',
          timestamp: formatUtcTime(),
          text: result.data?.reply || 'Support response received.',
        },
      ]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: `help-b-${Date.now()}`,
          role: 'bot',
          timestamp: formatUtcTime(),
          backendOffline: result.offline,
          text: `${getLocalOnboardingHelp(trimmed)}\n\n[Backend Notice: ${FASTAPI_BASE_URL}/api/help-chat unavailable (${result.error}) — answered from local onboarding docs.]`,
        },
      ]);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-10 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 bg-[#161b22] border border-[#30363d] text-[#f0f6fc] hover:bg-[#21262d] rounded text-xs font-semibold shadow-lg cursor-pointer transition-colors"
      >
        <MessageSquare className="w-4 h-4" aria-hidden="true" />
        <span>Platform Helping Chatbot</span>
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-10 right-5 z-40 w-[350px] max-w-[calc(100vw-2rem)] h-[440px] bg-[#0d1117] border border-[#30363d] rounded flex flex-col shadow-2xl"
      role="region"
      aria-label="Platform Helping Chatbot"
    >
      <div className="px-3.5 py-2.5 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HelpCircle className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#f0f6fc] truncate">
            Platform Helping Chatbot
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Minimize support chatbot"
          className="p-1 text-[#8b949e] hover:text-[#f0f6fc] cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-3 py-1.5 bg-[#010409] border-b border-[#21262d] flex items-center gap-1.5 text-[11px] font-mono text-[#c9d1d9]">
        <Shield className="w-3.5 h-3.5 text-[#f0f6fc] shrink-0" aria-hidden="true" />
        <span className="truncate">
          Isolated Support Bot · Zero Access to Workspace Files or ChromaDB
        </span>
      </div>

      <div className="px-3 py-2 border-b border-[#21262d] bg-[#090d13] flex flex-wrap gap-1.5">
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            disabled={isSending}
            onClick={() => void handleSend(topic)}
            className="px-2 py-1 text-[10px] font-mono bg-[#161b22] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer truncate max-w-full"
          >
            {topic}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#090d13]">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center px-3">
            <p className="text-xs text-[#8b949e] leading-relaxed">
              Select a quick onboarding topic above or ask a question about /scan, /purge, or PII masking.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`p-2.5 rounded border text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#161b22] border-[#30363d] text-[#f0f6fc] ml-6'
                  : 'bg-[#0d1117] border-[#21262d] text-[#c9d1d9] mr-4'
              }`}
            >
              <div className="text-[10px] font-mono text-[#8b949e] mb-1">
                {m.role === 'user' ? 'Operator' : 'Support Bot'} · {m.timestamp}
              </div>
              <div className="whitespace-pre-wrap">{m.text}</div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(input);
        }}
        className="p-2.5 bg-[#161b22] border-t border-[#30363d] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
          placeholder="Ask onboarding question..."
          className="flex-1 px-2.5 py-1.5 text-xs bg-[#010409] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc] min-w-0"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          aria-label="Send support message"
          className="p-1.5 bg-[#f0f6fc] text-[#090d13] hover:bg-[#c9d1d9] rounded disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
