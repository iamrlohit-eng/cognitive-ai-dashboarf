import { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AgentMessage,
  ModelMode,
  StagedAttachment,
  ThinkingLevel,
} from '../types';
import { FASTAPI_BASE_URL } from '../api/client';
import { computeSha256 } from '../utils/security';

interface GroundedAgentConsoleProps {
  modelMode: ModelMode;
  onChangeModelMode: (mode: ModelMode) => void;
  userApiKey: string;
  onChangeUserApiKey: (key: string) => void;
  thinkingLevel: ThinkingLevel;
  messages: AgentMessage[];
  stagedAttachments: StagedAttachment[];
  onAddAttachment: (attachment: StagedAttachment) => void;
  onRemoveAttachment: (id: string) => void;
  onSendQuery: (query: string) => Promise<void>;
  isBusy: boolean;
}

export function GroundedAgentConsole({
  modelMode,
  onChangeModelMode,
  userApiKey,
  onChangeUserApiKey,
  thinkingLevel,
  messages,
  stagedAttachments,
  onAddAttachment,
  onRemoveAttachment,
  onSendQuery,
  isBusy,
}: GroundedAgentConsoleProps) {
  const [queryInput, setQueryInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStageFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'doc' | 'photo'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewText =
      kind === 'doc'
        ? await file.text().catch(() => '')
        : `[Image staged in volatile RAM: ${file.name}, ${file.type || 'image'}]`;

    const sha256 = await computeSha256(previewText || `${file.name}:${file.size}`);
    onAddAttachment({
      id: `att-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      name: file.name,
      kind,
      sizeBytes: file.size,
      sha256,
      previewText: previewText.slice(0, 4000),
      mimeType: file.type || (kind === 'photo' ? 'image/png' : 'text/plain'),
    });
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed || isBusy) return;
    setQueryInput('');
    await onSendQuery(trimmed);
  };

  return (
    <section className="flex flex-col h-full bg-[#0d1117] min-w-0 overflow-hidden">
      <div className="p-3.5 bg-[#161b22] border-b border-[#30363d] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-[#f0f6fc] truncate">
              Grounded Agent Console
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#8b949e] shrink-0">
            Scaling: {thinkingLevel}
          </span>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="workspace-model-selector"
            className="block text-[11px] font-mono text-[#8b949e]"
          >
            Workspace Inference Engine (Host-Confined Routing)
          </label>
          <select
            id="workspace-model-selector"
            value={modelMode}
            onChange={(e) => onChangeModelMode(e.target.value as ModelMode)}
            className="w-full px-3 py-2 text-xs font-mono bg-[#010409] border border-[#30363d] text-[#f0f6fc] rounded focus:outline-none focus:border-[#f0f6fc] cursor-pointer"
          >
            <option value="ollama:llama3-8b">
              Ollama: Llama-3-8B (Local Loopback)
            </option>
            <option value="ollama:mistral-7b">
              Ollama: Mistral-7B (Local Loopback)
            </option>
            <option value="user-api-key">User-Supplied API Key</option>
          </select>

          {modelMode === 'user-api-key' && (
            <div className="p-2.5 bg-[#010409] border border-[#30363d] rounded space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#c9d1d9]">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ephemeral API Key (RAM-Only)</span>
                </span>
                <span className="text-[#8b949e]">Never written to disk</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={userApiKey}
                  onChange={(e) => onChangeUserApiKey(e.target.value)}
                  placeholder="Enter API key for this volatile session..."
                  aria-label="User-Supplied API Key"
                  className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-[#090d13] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc] min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="p-1.5 bg-[#161b22] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#090d13]">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center p-4 text-center">
            <div className="space-y-1.5 max-w-xs">
              <div className="text-xs font-semibold text-[#f0f6fc]">
                No queries in current session
              </div>
              <p className="text-[11px] text-[#8b949e] leading-relaxed">
                Ask a question grounded in your workspace files or attach local documents below.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`border rounded p-3 space-y-2 ${
                msg.role === 'user'
                  ? 'bg-[#161b22] border-[#30363d]'
                  : msg.adversarialBlocked
                    ? 'bg-[#161b22] border-[#f0f6fc]'
                    : 'bg-[#0d1117] border-[#21262d]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8b949e]">
                <span className="text-[#f0f6fc] font-semibold">
                  {msg.role === 'user' ? 'Operator Query' : 'Grounded Agent'}
                </span>
                <span className="tabular-nums">{msg.timestamp}</span>
              </div>

              {msg.attachments && msg.attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-[#8b949e]">
                  {msg.attachments.map((att, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-[#010409] border border-[#30363d] text-[#c9d1d9] rounded"
                    >
                      {att.kind === 'photo' ? '[Photo]' : '[Doc]'} {att.name}
                    </span>
                  ))}
                </div>
              )}

              {msg.adversarialBlocked && (
                <div className="p-2.5 bg-[#010409] border border-[#f0f6fc] flex items-start gap-2 text-xs">
                  <AlertOctagon
                    className="w-4 h-4 text-[#f0f6fc] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="font-mono font-semibold text-[#f0f6fc]">
                      ADVERSARIAL PROMPT INJECTION BLOCKED
                    </div>
                    <div className="text-[#c9d1d9] mt-0.5">
                      {msg.adversarialReason ||
                        'Query violated XML <untrusted_context_data> containment policy.'}
                    </div>
                  </div>
                </div>
              )}

              <p className="text-xs text-[#c9d1d9] leading-relaxed whitespace-pre-wrap">
                {msg.text}
              </p>

              {msg.role === 'assistant' && (
                <div className="pt-2 border-t border-[#21262d] space-y-1.5 text-[11px] font-mono">
                  {msg.citation && (
                    <div className="flex items-center justify-between text-[#f0f6fc] bg-[#010409] border border-[#30363d] px-2.5 py-1 rounded">
                      <span>Source: {msg.citation.file}</span>
                      <span className="tabular-nums">
                        Cosine {msg.citation.cosineScore.toFixed(3)}
                      </span>
                    </div>
                  )}

                  {msg.ramStatus && (
                    <div className="flex items-center gap-1.5 text-[#8b949e]">
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-[#c9d1d9] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{msg.ramStatus}</span>
                    </div>
                  )}

                  {msg.backendOffline && (
                    <div className="text-[#8b949e]">
                      Endpoint {FASTAPI_BASE_URL}/api/chat offline — local guard active.
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 bg-[#161b22] border-t border-[#30363d] space-y-2.5">
        {stagedAttachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stagedAttachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#010409] border border-[#30363d] rounded text-[11px] font-mono text-[#c9d1d9]"
              >
                <span className="truncate max-w-[140px]">
                  {att.kind === 'photo' ? 'IMG:' : 'DOC:'} {att.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="text-[#8b949e] hover:text-[#f0f6fc] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <input
          ref={docInputRef}
          type="file"
          accept=".txt,.md,.csv,.py,.json,.log,.pdf,.env"
          onChange={(e) => handleStageFile(e, 'doc')}
          className="hidden"
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleStageFile(e, 'photo')}
          className="hidden"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => docInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono bg-[#010409] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ Doc</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => photoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono bg-[#010409] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ Photo</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <textarea
            rows={2}
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit(e);
              }
            }}
            disabled={isBusy}
            placeholder="Ask a question grounded in local workspace docs..."
            className="flex-1 px-3 py-2 text-xs bg-[#010409] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc] resize-none"
          />
          <button
            type="submit"
            disabled={isBusy || !queryInput.trim()}
            aria-label="Send grounded query"
            className="px-3.5 py-2 bg-[#f0f6fc] text-[#090d13] hover:bg-[#c9d1d9] rounded font-semibold text-xs inline-flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
