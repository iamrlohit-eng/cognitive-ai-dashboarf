import { useRef, useState } from 'react';
import {
  BookOpen,
  FileCode,
  FilePlus,
  Files,
  FolderSync,
  Scale,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import type { LegalDocument, SidebarTab, WorkspaceFile } from '../types';
import { LEGAL_DOCUMENTS } from '../data/workspaceData';

interface WorkspaceExplorerProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  files: WorkspaceFile[];
  selectedFileId: string | null;
  activeDocId: LegalDocument['id'] | null;
  onSelectFile: (fileId: string) => void;
  onSelectDoc: (docId: LegalDocument['id']) => void;
  onIngestFile: (filename: string, content: string) => Promise<void>;
  onSyncFromBackend: () => Promise<void>;
  isBusy: boolean;
}

export function WorkspaceExplorer({
  activeTab,
  onSelectTab,
  files,
  selectedFileId,
  activeDocId,
  onSelectFile,
  onSelectDoc,
  onIngestFile,
  onSyncFromBackend,
  isBusy,
}: WorkspaceExplorerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customFilename, setCustomFilename] = useState('');
  const [customContent, setCustomContent] = useState('');

  const handleDiskFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await onIngestFile(file.name, text);
    e.target.value = '';
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFilename.trim() || !customContent.trim()) return;
    await onIngestFile(customFilename.trim(), customContent);
    setCustomFilename('');
    setCustomContent('');
    setShowCustomModal(false);
  };

  const railItems: Array<{
    id: SidebarTab;
    label: string;
    icon: typeof Files;
  }> = [
    { id: 'files', label: 'Workspace Files', icon: Files },
    { id: 'compliance', label: 'Compliance & Legal Docs', icon: Scale },
    { id: 'guide', label: 'Data Leakage & Anti-Hallucination Guide', icon: BookOpen },
  ];

  const getRiskStyle = (risk: WorkspaceFile['risk']) => {
    if (risk === 'SECRETS') {
      return 'bg-[#f0f6fc] text-[#090d13] border-[#f0f6fc]';
    }
    if (risk === 'PII RISK') {
      return 'bg-[#21262d] text-[#f0f6fc] border-[#30363d]';
    }
    return 'bg-[#010409] text-[#8b949e] border-[#30363d]';
  };

  return (
    <aside className="flex h-full bg-[#0d1117] border-r border-[#30363d] min-w-0">
      <nav
        aria-label="Workspace Activity Rail"
        className="w-12 shrink-0 bg-[#090d13] border-r border-[#21262d] flex flex-col items-center py-3 gap-2"
      >
        {railItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => {
                onSelectTab(item.id);
                if (item.id === 'guide') {
                  onSelectDoc('guide');
                } else if (item.id === 'compliance' && !activeDocId) {
                  onSelectDoc('terms');
                }
              }}
              className={`w-9 h-9 rounded flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#161b22] text-[#f0f6fc] border border-[#30363d]'
                  : 'text-[#8b949e] hover:text-[#f0f6fc] hover:bg-[#161b22]/50'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </button>
          );
        })}
      </nav>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {activeTab === 'files' && (
          <>
            <div className="px-3.5 py-2.5 border-b border-[#21262d] bg-[#161b22] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#f0f6fc] truncate">
                Workspace Files
              </span>
              <span className="text-[11px] font-mono text-[#8b949e] tabular-nums">
                {files.length} {files.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <div className="p-2.5 border-b border-[#21262d] space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.py,.csv,.json,.env,.log,.yaml,.yml,.js,.ts,.tsx"
                onChange={handleDiskFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Stage / Ingest File</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setShowCustomModal((v) => !v)}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium border border-[#30363d] bg-[#010409] text-[#c9d1d9] hover:text-[#f0f6fc] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FilePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Paste Buffer</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onSyncFromBackend()}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium border border-[#30363d] bg-[#010409] text-[#c9d1d9] hover:text-[#f0f6fc] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FolderSync className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sync Host</span>
                </button>
              </div>

              {showCustomModal && (
                <form
                  onSubmit={handleCustomSubmit}
                  className="p-2.5 bg-[#010409] border border-[#30363d] rounded space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[#f0f6fc]">
                      New In-Memory File
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCustomModal(false)}
                      className="text-[#8b949e] hover:text-[#f0f6fc] cursor-pointer"
                      aria-label="Close paste buffer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={customFilename}
                    onChange={(e) => setCustomFilename(e.target.value)}
                    placeholder="Enter filename (e.g. notes.txt)"
                    className="w-full px-2 py-1.5 text-xs font-mono bg-[#090d13] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc]"
                  />
                  <textarea
                    rows={3}
                    value={customContent}
                    onChange={(e) => setCustomContent(e.target.value)}
                    placeholder="Paste document text (auto-hashed & PII scanned)..."
                    className="w-full px-2 py-1.5 text-xs font-mono bg-[#090d13] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !customFilename.trim() || !customContent.trim()}
                    className="w-full py-1.5 text-xs font-semibold bg-[#21262d] hover:bg-[#30363d] text-[#f0f6fc] rounded cursor-pointer disabled:opacity-40"
                  >
                    Hash &amp; Ingest (SHA-256)
                  </button>
                </form>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-1">
              {files.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs font-medium text-[#c9d1d9]">
                    No workspace files staged
                  </p>
                  <p className="text-[11px] text-[#8b949e] leading-relaxed">
                    Upload a local file, paste an ephemeral buffer, or click Sync Host to load files from your FastAPI workspace.
                  </p>
                </div>
              ) : (
                files.map((file) => {
                  const isSelected = activeDocId === null && selectedFileId === file.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => onSelectFile(file.id)}
                      className={`w-full text-left px-3 py-2.5 border-b border-[#21262d]/60 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#161b22] text-[#f0f6fc]'
                          : 'text-[#c9d1d9] hover:bg-[#161b22]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode
                          className="w-3.5 h-3.5 shrink-0 text-[#8b949e]"
                          aria-hidden="true"
                        />
                        <span className="text-xs font-mono truncate">{file.name}</span>
                      </div>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 border rounded shrink-0 ${getRiskStyle(
                          file.risk
                        )}`}
                      >
                        [{file.risk}]
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-[#21262d] bg-[#090d13] text-[11px] font-mono text-[#8b949e] space-y-1">
              <div className="flex items-center gap-1.5 text-[#c9d1d9]">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Pre-Ingestion Guard Active</span>
              </div>
              <div>Secret files are quarantined from vector indexing.</div>
            </div>
          </>
        )}

        {activeTab === 'compliance' && (
          <>
            <div className="px-3.5 py-2.5 border-b border-[#21262d] bg-[#161b22] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#f0f6fc]">
                Compliance &amp; Legal Docs
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {(['terms', 'privacy', 'deletion'] as const).map((docId) => {
                const doc = LEGAL_DOCUMENTS[docId];
                const active = activeDocId === docId;
                return (
                  <button
                    key={docId}
                    type="button"
                    onClick={() => onSelectDoc(docId)}
                    className={`w-full text-left p-3 rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#161b22] border-[#30363d] text-[#f0f6fc]'
                        : 'bg-transparent border-transparent hover:bg-[#161b22]/60 text-[#c9d1d9]'
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1">{doc.title}</div>
                    <div className="text-[11px] text-[#8b949e] leading-snug">
                      {doc.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'guide' && (
          <>
            <div className="px-3.5 py-2.5 border-b border-[#21262d] bg-[#161b22]">
              <span className="text-xs font-semibold text-[#f0f6fc]">
                Anti-Hallucination Guide
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
              <button
                type="button"
                onClick={() => onSelectDoc('guide')}
                className={`w-full text-left p-3 rounded border transition-colors cursor-pointer ${
                  activeDocId === 'guide'
                    ? 'bg-[#161b22] border-[#30363d] text-[#f0f6fc]'
                    : 'bg-[#010409] border-[#21262d] text-[#c9d1d9]'
                }`}
              >
                <div className="font-semibold mb-1">Open Full Architecture Spec</div>
                <div className="text-[11px] text-[#8b949e]">
                  View complete RAG, XML boundary, and GGUF documentation in center pane.
                </div>
              </button>

              <div className="space-y-2 pt-1">
                <div className="p-2.5 bg-[#010409] border border-[#21262d] rounded">
                  <div className="font-mono text-[11px] text-[#f0f6fc] mb-0.5">
                    Parent-Child Chunking
                  </div>
                  <div className="text-[11px] text-[#8b949e]">
                    100-token child retrieval / 1000-token parent synthesis window.
                  </div>
                </div>
                <div className="p-2.5 bg-[#010409] border border-[#21262d] rounded">
                  <div className="font-mono text-[11px] text-[#f0f6fc] mb-0.5">
                    Hybrid Priority Queue
                  </div>
                  <div className="text-[11px] text-[#8b949e]">
                    Dense Cosine Similarity fused with sparse BM25 lexical scoring.
                  </div>
                </div>
                <div className="p-2.5 bg-[#010409] border border-[#21262d] rounded">
                  <div className="font-mono text-[11px] text-[#f0f6fc] mb-0.5">
                    XML Boundary Isolation
                  </div>
                  <div className="text-[11px] text-[#8b949e]">
                    &lt;untrusted_context_data&gt; tags block embedded prompt injections.
                  </div>
                </div>
                <div className="p-2.5 bg-[#010409] border border-[#21262d] rounded">
                  <div className="font-mono text-[11px] text-[#f0f6fc] mb-0.5">
                    4-Bit GGUF Quantization
                  </div>
                  <div className="text-[11px] text-[#8b949e]">
                    Llama-3-8B-Instruct-Q4_K_M (&lt; 5 GB VRAM host footprint).
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
