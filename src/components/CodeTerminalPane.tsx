import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  RefreshCw,
  Terminal as TerminalIcon,
} from 'lucide-react';
import type { LegalDocument, TerminalEntry, WorkspaceFile } from '../types';
import { LEGAL_DOCUMENTS } from '../data/workspaceData';
import { maskSensitiveContent } from '../utils/security';

interface CodeTerminalPaneProps {
  selectedFile: WorkspaceFile | null;
  activeDocId: LegalDocument['id'] | null;
  onCloseDoc: () => void;
  onReingestFile: (file: WorkspaceFile) => Promise<void>;
  terminalHistory: TerminalEntry[];
  onRunCommand: (command: string) => Promise<void>;
  isBusy: boolean;
}

export function CodeTerminalPane({
  selectedFile,
  activeDocId,
  onCloseDoc,
  onReingestFile,
  terminalHistory,
  onRunCommand,
  isBusy,
}: CodeTerminalPaneProps) {
  const [showMasked, setShowMasked] = useState(true);
  const [commandInput, setCommandInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>(['/status', '/scan']);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalHistory]);

  const activeDoc = activeDocId ? LEGAL_DOCUMENTS[activeDocId] : null;
  const maskingPreview = selectedFile
    ? maskSensitiveContent(selectedFile.content)
    : { masked: '', maskedCount: 0, detectedTypes: [] };
  const displayedContent = selectedFile
    ? showMasked
      ? maskingPreview.masked
      : selectedFile.content
    : '';
  const lines = displayedContent ? displayedContent.split('\n') : [];

  const handleSubmitCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed || isBusy) return;
    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);
    setCommandInput('');
    await onRunCommand(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(nextIdx);
      setCommandInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setCommandInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setCommandInput(cmdHistory[nextIdx]);
      }
    }
  };

  return (
    <section className="flex flex-col h-full bg-[#090d13] border-r border-[#30363d] min-w-0 overflow-hidden">
      <div className="flex-1 flex flex-col min-h-0 border-b border-[#30363d]">
        {activeDoc ? (
          <>
            <div className="px-4 py-2.5 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#f0f6fc] truncate">
                  {activeDoc.title}
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseDoc}
                className="px-2.5 py-1 text-xs font-mono border border-[#30363d] bg-[#0d1117] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer whitespace-nowrap"
              >
                Return to File Viewer
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[#010409] space-y-6">
              <div className="border-b border-[#21262d] pb-4">
                <h2 className="text-lg font-semibold text-[#f0f6fc] mb-1">
                  {activeDoc.title}
                </h2>
                <p className="text-xs font-mono text-[#8b949e]">{activeDoc.subtitle}</p>
              </div>
              <div className="space-y-5 max-w-3xl">
                {activeDoc.sections.map((section) => (
                  <div key={section.heading} className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#f0f6fc]">
                      {section.heading}
                    </h3>
                    {section.body.map((paragraph, idx) => (
                      <p key={idx} className="text-xs text-[#c9d1d9] leading-relaxed">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : selectedFile ? (
          <>
            <div className="px-4 py-2 bg-[#161b22] border-b border-[#30363d] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono font-semibold text-[#f0f6fc] truncate">
                  {selectedFile.path}
                </span>
                <span className="text-[11px] font-mono text-[#8b949e] whitespace-nowrap">
                  [{selectedFile.risk}]
                </span>
                {maskingPreview.maskedCount > 0 && (
                  <span className="text-[11px] font-mono text-[#c9d1d9] whitespace-nowrap">
                    · {maskingPreview.maskedCount} entities scrubbed
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 bg-[#010409] border border-[#30363d] text-[#f0f6fc] rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {selectedFile.shaVerified ? 'SHA-256 VERIFIED' : 'UNVERIFIED'}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => setShowMasked((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-[#30363d] bg-[#0d1117] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer whitespace-nowrap"
                >
                  {showMasked ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Masked View</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Raw RAM View</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onReingestFile(selectedFile)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-[#30363d] bg-[#0d1117] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ingest</span>
                </button>
              </div>
            </div>

            <div className="px-4 py-1.5 bg-[#0d1117] border-b border-[#21262d] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#8b949e]">
              <span className="truncate">
                sha256: <span className="text-[#c9d1d9]">{selectedFile.sha256}</span>
              </span>
              <span className="tabular-nums shrink-0">
                {selectedFile.sizeBytes} B ·{' '}
                {selectedFile.ingested ? 'Indexed in ChromaDB' : 'Quarantined / Local Only'}
              </span>
            </div>

            <div className="flex-1 overflow-auto bg-[#010409] py-3 font-mono text-xs leading-5">
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-[#161b22]/40">
                      <td className="w-12 select-none text-right pr-4 pl-3 text-[#8b949e] tabular-nums align-top border-r border-[#21262d]">
                        {idx + 1}
                      </td>
                      <td className="pl-4 pr-4 text-[#c9d1d9] whitespace-pre">
                        {line || ' '}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex-1 bg-[#010409] flex items-center justify-center p-6">
            <div className="max-w-md text-center space-y-3 border border-[#21262d] bg-[#0d1117] p-6">
              <FileCode2 className="w-6 h-6 text-[#8b949e] mx-auto" aria-hidden="true" />
              <div className="text-sm font-semibold text-[#f0f6fc]">
                No Document Loaded in Ephemeral Viewer
              </div>
              <p className="text-xs text-[#8b949e] leading-relaxed">
                Stage a local file from the Workspace Explorer, paste text into volatile memory, or execute{' '}
                <span className="font-mono text-[#c9d1d9]">/scan</span> in the shell terminal below to load host documents.
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onRunCommand('/scan')}
                className="px-4 py-1.5 text-xs font-mono bg-[#161b22] border border-[#30363d] text-[#f0f6fc] hover:bg-[#21262d] rounded cursor-pointer disabled:opacity-40"
              >
                Run /scan
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="h-[38%] min-h-[210px] flex flex-col bg-[#010409]">
        <div className="px-3.5 py-2 bg-[#161b22] border-b border-[#30363d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#f0f6fc]">
            <TerminalIcon className="w-3.5 h-3.5 text-[#8b949e]" aria-hidden="true" />
            <span>Interactive Shell Terminal</span>
          </div>

          <div className="flex items-center gap-1.5">
            {(['/scan', '/status', '/purge'] as const).map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={isBusy}
                onClick={() => onRunCommand(cmd)}
                className="px-2 py-0.5 text-[11px] font-mono bg-[#0d1117] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] hover:border-[#8b949e] rounded cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1.5">
          {terminalHistory.map((entry) => (
            <div key={entry.id} className="leading-relaxed">
              {entry.type === 'command' ? (
                <div className="text-[#f0f6fc]">
                  <span className="text-[#8b949e]">[{entry.timestamp}] </span>
                  <span className="text-[#c9d1d9]">cognitive-ai@llama3-local:~$ </span>
                  <span className="font-semibold">{entry.text}</span>
                </div>
              ) : entry.type === 'error' ? (
                <div className="text-[#f0f6fc] bg-[#161b22] border border-[#30363d] px-2.5 py-1.5 whitespace-pre-wrap">
                  {entry.text}
                </div>
              ) : (
                <div className="text-[#c9d1d9] whitespace-pre-wrap pl-2 border-l border-[#30363d]">
                  {entry.text}
                </div>
              )}
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>

        <form
          onSubmit={handleSubmitCommand}
          className="px-3 py-2 border-t border-[#21262d] bg-[#090d13] flex items-center gap-2 font-mono text-xs"
        >
          <label htmlFor="terminal-cmd-input" className="text-[#8b949e] shrink-0 select-none">
            cognitive-ai@llama3-local:~$
          </label>
          <input
            id="terminal-cmd-input"
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isBusy}
            placeholder="Type /scan, /purge, or /status and press Enter..."
            className="flex-1 bg-transparent text-[#f0f6fc] placeholder-[#8b949e]/60 focus:outline-none min-w-0"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={isBusy || !commandInput.trim()}
            className="px-2.5 py-1 text-[11px] bg-[#161b22] border border-[#30363d] text-[#f0f6fc] rounded hover:bg-[#21262d] disabled:opacity-40 cursor-pointer shrink-0"
          >
            Run
          </button>
        </form>
      </div>
    </section>
  );
}
