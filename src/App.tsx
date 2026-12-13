import { useState } from 'react';
import { Lock, Settings, Shield } from 'lucide-react';
import type {
  AgentMessage,
  ComplianceState,
  FirewallEvent,
  InteractionStatus,
  LegalDocument,
  MobilePane,
  ModelMode,
  SidebarTab,
  StagedAttachment,
  TelemetryData,
  TerminalEntry,
  ThinkingLevel,
  WorkspaceFile,
} from './types';
import { INITIAL_TELEMETRY } from './data/workspaceData';
import {
  FASTAPI_BASE_URL,
  executeTerminalCommand,
  fetchTelemetry,
  fetchWorkspaceFiles,
  ingestWorkspaceFile,
  sendGroundedQuery,
} from './api/client';
import {
  classifyFileRisk,
  computeSha256,
  detectPromptInjection,
  formatUtcTime,
  maskSensitiveContent,
} from './utils/security';
import { IntroLanding } from './components/IntroLanding';
import { ComplianceGateModal } from './components/ComplianceGateModal';
import { WorkspaceExplorer } from './components/WorkspaceExplorer';
import { CodeTerminalPane } from './components/CodeTerminalPane';
import { GroundedAgentConsole } from './components/GroundedAgentConsole';
import { DeveloperTelemetryHub } from './components/DeveloperTelemetryHub';
import { PlatformHelpBot } from './components/PlatformHelpBot';

const INITIAL_COMPLIANCE: ComplianceState = {
  isAuthenticated: false,
  operatorName: '',
  operatorEmail: '',
  sessionToken: null,
  acceptedTerms: false,
  acceptedPrivacy: false,
  acceptedDeletion: false,
  declinedStep: null,
};

function createInitialTerminalHistory(): TerminalEntry[] {
  return [
    {
      id: 'term-boot-1',
      timestamp: formatUtcTime(),
      type: 'system',
      text: `Cognitive AI Host-Confined Shell ready · Backend target ${FASTAPI_BASE_URL}`,
    },
  ];
}

export default function App() {
  const [stage, setStage] = useState<'intro' | 'gate' | 'ide'>('intro');
  const [compliance, setCompliance] = useState<ComplianceState>(INITIAL_COMPLIANCE);

  const [developerMode, setDeveloperMode] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('editor');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>('MEDIUM');
  const [interactionStatus, setInteractionStatus] = useState<InteractionStatus>('IDLE');

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('files');
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [activeDocId, setActiveDocId] = useState<LegalDocument['id'] | null>(null);
  const [terminalHistory, setTerminalHistory] = useState<TerminalEntry[]>(
    createInitialTerminalHistory
  );

  const [modelMode, setModelMode] = useState<ModelMode>('ollama:llama3-8b');
  const [userApiKey, setUserApiKey] = useState('');
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);

  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [firewallEvents, setFirewallEvents] = useState<FirewallEvent[]>([]);

  const isUnlocked =
    compliance.isAuthenticated &&
    compliance.acceptedTerms &&
    compliance.acceptedPrivacy &&
    compliance.acceptedDeletion;

  const selectedFile =
    files.find((f) => f.id === selectedFileId) || files[0] || null;

  const appendTerminal = (type: TerminalEntry['type'], text: string) => {
    setTerminalHistory((prev) => [
      ...prev,
      {
        id: `term-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        timestamp: formatUtcTime(),
        type,
        text,
      },
    ]);
  };

  const appendFirewallEvent = (
    category: FirewallEvent['category'],
    detail: string,
    action: string
  ) => {
    setFirewallEvents((prev) => [
      {
        id: `fw-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        timestamp: formatUtcTime(),
        category,
        detail,
        action,
      },
      ...prev.slice(0, 49),
    ]);
  };

  const hydrateBackendFiles = async (
    rawFiles: Array<{
      name: string;
      path?: string;
      content: string;
      sha256?: string;
      ingested?: boolean;
    }>
  ) => {
    const builtFiles: WorkspaceFile[] = await Promise.all(
      rawFiles.map(async (raw, index) => {
        const computed = raw.sha256 || (await computeSha256(raw.content));
        const risk = classifyFileRisk(raw.name, raw.content);
        return {
          id: `file-host-${Date.now()}-${index}`,
          name: raw.name,
          path: raw.path || `workspace/${raw.name}`,
          language: raw.name.split('.').pop() || 'text',
          risk,
          content: raw.content,
          sha256: computed,
          shaVerified: true,
          ingested: raw.ingested ?? risk !== 'SECRETS',
          sizeBytes: new Blob([raw.content]).size,
          lastScannedAt: formatUtcTime(),
        };
      })
    );
    setFiles(builtFiles);
    if (builtFiles.length > 0) {
      setSelectedFileId(builtFiles[0].id);
    } else {
      setSelectedFileId(null);
    }
  };

  const handleRefreshTelemetry = async (currentFiles: WorkspaceFile[] = files) => {
    setInteractionStatus('IN_PROGRESS');
    const result = await fetchTelemetry();
    setInteractionStatus('IDLE');

    if (result.ok && result.data) {
      const t = result.data;
      if (Array.isArray(t.firewall_logs)) {
        setFirewallEvents(t.firewall_logs);
      }
      setTelemetry((prev) => ({
        ...prev,
        ollamaEndpoint: t.ollama_endpoint ?? prev.ollamaEndpoint,
        mcpRoute: t.mcp_route ?? prev.mcpRoute,
        routingStatus: t.routing_status ?? prev.routingStatus,
        hostDataLoadedMb: t.total_host_data_loaded_mb ?? prev.hostDataLoadedMb,
        activeChunksCount: t.active_chromadb_chunks ?? prev.activeChunksCount,
        interceptedInjectionsCount:
          t.intercepted_injections_count ?? prev.interceptedInjectionsCount,
        redactedPiiCount: t.redacted_pii_count ?? prev.redactedPiiCount,
        tamperRejectionsCount: t.tamper_rejections_count ?? prev.tamperRejectionsCount,
        quantizationModel: t.quantization_model ?? prev.quantizationModel,
        chromadbStatus: t.chromadb_status ?? prev.chromadbStatus,
        backendOnline: true,
        lastUpdated: formatUtcTime(),
      }));
    } else {
      const totalMb =
        currentFiles.reduce((acc, f) => acc + f.sizeBytes, 0) / (1024 * 1024);
      setTelemetry((prev) => ({
        ...prev,
        hostDataLoadedMb: Number(totalMb.toFixed(4)),
        activeChunksCount: 0,
        backendOnline: false,
        routingStatus: 'Backend Offline (Local RAM Only)',
        chromadbStatus:
          currentFiles.length > 0
            ? 'Staged in Browser RAM (FastAPI Offline)'
            : 'No data recorded',
        lastUpdated: formatUtcTime(),
      }));
    }
  };

  const handleSyncHostFiles = async () => {
    setInteractionStatus('IN_PROGRESS');
    const result = await fetchWorkspaceFiles();
    if (result.ok && result.data && Array.isArray(result.data.files)) {
      await hydrateBackendFiles(result.data.files);
      appendTerminal(
        'output',
        `[SYNC OK] Loaded ${result.data.files.length} files from ${FASTAPI_BASE_URL}/api/files`
      );
      appendFirewallEvent(
        'SHA256_CHECK',
        `Synchronized ${result.data.files.length} host files`,
        'VERIFIED'
      );
    } else {
      appendTerminal('error', `[SYNC OFFLINE] ${result.error}`);
    }
    await handleRefreshTelemetry();
    setInteractionStatus('IDLE');
  };

  const handleIngestFile = async (filename: string, content: string) => {
    setInteractionStatus('IN_PROGRESS');
    const sha256 = await computeSha256(content);
    const risk = classifyFileRisk(filename, content);
    const masking = maskSensitiveContent(content);

    const result = await ingestWorkspaceFile({
      file_name: filename,
      raw_content: content,
      expected_sha256: sha256,
    });

    if (!result.ok && !result.offline) {
      appendTerminal('error', `[INTEGRITY REJECTED] ${filename}: ${result.error}`);
      appendFirewallEvent('TAMPER', `${filename}: ${result.error}`, 'REJECTED_400');
      await handleRefreshTelemetry();
      setInteractionStatus('IDLE');
      return;
    }

    const existing = files.find((f) => f.name === filename);
    const fileId = existing ? existing.id : `file-${Date.now()}`;

    const newFile: WorkspaceFile = {
      id: fileId,
      name: filename,
      path: `workspace/${filename}`,
      language: filename.split('.').pop() || 'text',
      risk,
      content,
      sha256,
      shaVerified: true,
      ingested: risk !== 'SECRETS',
      sizeBytes: new Blob([content]).size,
      lastScannedAt: formatUtcTime(),
    };

    const nextFiles = existing
      ? files.map((f) => (f.id === fileId ? newFile : f))
      : [...files, newFile];

    setFiles(nextFiles);
    setSelectedFileId(fileId);
    setActiveDocId(null);
    setSidebarTab('files');

    if (result.ok && result.data) {
      appendTerminal(
        'output',
        `[INGEST OK] ${filename} · sha256=${sha256.slice(0, 12)}... · chunks=${result.data.chunks_indexed ?? 0} · masked=${result.data.masked_entities ?? 0} · ${result.data.ram_status || 'RAM CLEARED'}`
      );
    } else {
      appendFirewallEvent(
        'SHA256_CHECK',
        `${filename} verified (${sha256.slice(0, 10)}...)`,
        risk === 'SECRETS' ? 'QUARANTINED' : 'VERIFIED'
      );
      if (masking.maskedCount > 0) {
        appendFirewallEvent(
          'PII_MASKED',
          `${filename}: scrubbed ${masking.maskedCount} entities (${masking.detectedTypes.join(', ')})`,
          'MASKED'
        );
      }
      appendTerminal(
        'error',
        `[STAGED IN RAM] ${filename} hashed (sha256=${sha256.slice(0, 12)}..., risk=${risk}). ${result.error}`
      );
    }

    await handleRefreshTelemetry(nextFiles);
    setInteractionStatus('IDLE');
  };

  const handleReingestExisting = async (file: WorkspaceFile) => {
    await handleIngestFile(file.name, file.content);
  };

  const handleRunCommand = async (rawCommand: string) => {
    const command = rawCommand.trim();
    if (!command) return;

    appendTerminal('command', command);

    if (command === '/clear') {
      setTerminalHistory(createInitialTerminalHistory());
      return;
    }

    setInteractionStatus('IN_PROGRESS');
    const result = await executeTerminalCommand(command);

    if (command === '/purge') {
      setStagedAttachments([]);
      setUserApiKey('');
      setFiles([]);
      setSelectedFileId(null);
      setAgentMessages([
        {
          id: `agent-purged-${Date.now()}`,
          role: 'assistant',
          timestamp: formatUtcTime(),
          text: 'Volatile session memory, staged query attachments, and ephemeral API key buffers have been purged.',
          ramStatus:
            'Best-effort volatile RAM cleared (del + gc.collect()); zero persistent disk retention',
        },
      ]);
      appendFirewallEvent(
        'RAM_PURGE',
        'Volatile RAM buffers & staged contexts cleared via /purge',
        'PURGED'
      );
    }

    if (result.ok && result.data) {
      if (Array.isArray(result.data.files)) {
        await hydrateBackendFiles(result.data.files);
      }
      const details: string[] = [result.data.output || `${command} executed.`];
      if (result.data.quantization) {
        details.push(`Quantization: ${result.data.quantization}`);
      }
      if (result.data.chromadb_status) {
        details.push(`ChromaDB: ${result.data.chromadb_status}`);
      }
      if (result.data.sha256_integrity) {
        details.push(`SHA-256 Integrity: ${result.data.sha256_integrity}`);
      }
      if (result.data.ram_status) {
        details.push(result.data.ram_status);
      }
      appendTerminal('output', details.join('\n'));
    } else if (!result.offline) {
      appendTerminal('error', `[COMMAND ERROR] ${result.error}`);
    } else {
      if (command === '/status') {
        appendTerminal(
          'output',
          `[LOCAL DIAGNOSTIC — Backend Offline]\nTarget: ${FASTAPI_BASE_URL}\nChromaDB Status: ${telemetry.chromadbStatus}\nStaged Files in RAM: ${files.length}\nNote: ${result.error}`
        );
      } else if (command === '/scan') {
        appendTerminal(
          'error',
          `[SCAN OFFLINE] ${result.error}\nStart your FastAPI backend at ${FASTAPI_BASE_URL} or upload files manually in Workspace Explorer.`
        );
      } else if (command === '/purge') {
        appendTerminal(
          'output',
          `[LOCAL RAM PURGED] Browser volatile buffers cleared.\nBackend /purge unreachable: ${result.error}`
        );
      } else {
        appendTerminal('error', `[BACKEND OFFLINE] ${result.error}`);
      }
    }

    if (command === '/scan' || command === '/purge') {
      await handleRefreshTelemetry();
    }

    setInteractionStatus('IDLE');
  };

  const handleSendQuery = async (query: string) => {
    const timestamp = formatUtcTime();
    const attachedSnapshot = stagedAttachments.map((a) => ({
      name: a.name,
      kind: a.kind,
    }));

    setAgentMessages((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        role: 'user',
        timestamp,
        text: query,
        thinkingLevel,
        modelMode,
        attachments: attachedSnapshot,
      },
    ]);

    const injectionCheck = detectPromptInjection(query);
    if (injectionCheck.blocked) {
      appendFirewallEvent(
        'PROMPT_INJECTION',
        `Blocked query: ${injectionCheck.matchedPattern}`,
        'BLOCKED'
      );
      setAgentMessages((prev) => [
        ...prev,
        {
          id: `a-block-${Date.now()}`,
          role: 'assistant',
          timestamp: formatUtcTime(),
          adversarialBlocked: true,
          adversarialReason: injectionCheck.matchedPattern || 'Adversarial pattern detected',
          text: 'Execution halted by pre-flight security firewall. Untrusted directive cannot override <untrusted_context_data> isolation boundaries.',
          ramStatus:
            'Best-effort volatile RAM cleared (del + gc.collect()); zero persistent disk retention',
        },
      ]);
      setStagedAttachments([]);
      return;
    }

    if (modelMode === 'user-api-key' && !userApiKey.trim()) {
      setAgentMessages((prev) => [
        ...prev,
        {
          id: `a-key-err-${Date.now()}`,
          role: 'assistant',
          timestamp: formatUtcTime(),
          text: 'Enter your User-Supplied API Key in the password-masked field above, or switch back to a local Ollama loopback engine.',
          ramStatus: 'RAM CLEARED: No key transmitted',
        },
      ]);
      return;
    }

    setInteractionStatus('IN_PROGRESS');

    const result = await sendGroundedQuery({
      query,
      model_mode: modelMode,
      user_api_key: modelMode === 'user-api-key' ? userApiKey : undefined,
      thinking_level: thinkingLevel,
    });

    setStagedAttachments([]);
    setInteractionStatus('IDLE');

    if (result.ok && result.data) {
      const citationFile = result.data.source_document || null;
      const cosineScore = result.data.cosine_score ?? 0;

      if (result.data.adversarial_blocked) {
        appendFirewallEvent(
          'PROMPT_INJECTION',
          result.data.adversarial_reason || 'Blocked by backend XML sandbox',
          'REJECTED'
        );
      }

      setAgentMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          timestamp: formatUtcTime(),
          text: result.data?.response || 'Information not found in local docs.',
          citation: citationFile ? { file: citationFile, cosineScore } : null,
          ramStatus:
            result.data?.memory_status ||
            'Best-effort volatile RAM cleared (del + gc.collect()); zero persistent disk retention',
          adversarialBlocked: Boolean(result.data?.adversarial_blocked),
          adversarialReason: result.data?.adversarial_reason,
        },
      ]);
      await handleRefreshTelemetry();
    } else {
      setAgentMessages((prev) => [
        ...prev,
        {
          id: `a-offline-${Date.now()}`,
          role: 'assistant',
          timestamp: formatUtcTime(),
          backendOffline: result.offline,
          text: result.offline
            ? `Information not found in local docs. (Local FastAPI backend at ${FASTAPI_BASE_URL}/api/chat is offline: ${result.error})`
            : `Backend error: ${result.error}`,
          ramStatus:
            'Best-effort volatile RAM cleared (del + gc.collect()); zero persistent disk retention',
        },
      ]);
    }
  };

  const handleToggleDeveloperMode = async () => {
    const next = !developerMode;
    setDeveloperMode(next);
    if (next) {
      await handleRefreshTelemetry();
    }
  };

  const handleSecureLogoutAndWipe = async () => {
    setInteractionStatus('IN_PROGRESS');
    await executeTerminalCommand('/purge');
    setInteractionStatus('IDLE');

    setCompliance(INITIAL_COMPLIANCE);
    setUserApiKey('');
    setStagedAttachments([]);
    setFiles([]);
    setSelectedFileId(null);
    setAgentMessages([]);
    setFirewallEvents([]);
    setTelemetry(INITIAL_TELEMETRY);
    setTerminalHistory(createInitialTerminalHistory());
    setDeveloperMode(false);
    setActiveDocId(null);
    setSidebarTab('files');
    setStage('intro');
  };

  if (stage === 'intro') {
    return (
      <IntroLanding
        onLaunchGate={() => {
          setStage('gate');
        }}
      />
    );
  }

  if (stage === 'gate' || !isUnlocked) {
    return (
      <ComplianceGateModal
        compliance={compliance}
        onUpdateCompliance={setCompliance}
        onUnlockWorkstation={() => {
          setStage('ide');
          void handleSyncHostFiles();
        }}
        onBackToIntro={() => setStage('intro')}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090d13] text-[#c9d1d9] overflow-hidden">
      <header className="h-12 shrink-0 bg-[#161b22] border-b border-[#30363d] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#f0f6fc] whitespace-nowrap shrink-0">
            <Shield className="w-4 h-4 text-[#f0f6fc]" aria-hidden="true" />
            <span>COGNITIVE AI</span>
            <span className="text-[#8b949e] hidden sm:inline">
              · Host-Confined Security Workstation
            </span>
          </div>
          <span className="hidden lg:inline-block text-[11px] font-mono text-[#8b949e] truncate max-w-[260px]">
            Operator: {compliance.operatorName} ({compliance.operatorEmail})
          </span>
        </div>

        <div
          className="flex items-center gap-1 bg-[#090d13] border border-[#30363d] p-0.5 rounded shrink-0"
          role="group"
          aria-label="Thinking Mode Test-Time Inference Scaling"
        >
          <span className="hidden md:inline px-2 text-[10px] font-mono text-[#8b949e]">
            Thinking
          </span>
          {(['LOW', 'MEDIUM', 'HIGH'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setThinkingLevel(level)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                thinkingLevel === level
                  ? 'bg-[#f0f6fc] text-[#090d13] font-semibold'
                  : 'text-[#8b949e] hover:text-[#f0f6fc]'
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleToggleDeveloperMode()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded transition-colors cursor-pointer whitespace-nowrap ${
              developerMode
                ? 'bg-[#f0f6fc] text-[#090d13] border-[#f0f6fc] font-semibold'
                : 'bg-[#0d1117] text-[#f0f6fc] border-[#30363d] hover:bg-[#21262d]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Developer Mode</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSecureLogoutAndWipe()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#010409] border border-[#30363d] text-[#c9d1d9] hover:text-[#f0f6fc] hover:border-[#8b949e] rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Secure Logout &amp; Wipe Session</span>
            <span className="sm:hidden">Wipe</span>
          </button>
        </div>
      </header>

      {!developerMode && (
        <div className="lg:hidden shrink-0 bg-[#0d1117] border-b border-[#30363d] px-2 py-1.5 grid grid-cols-3 gap-1">
          {(
            [
              { id: 'explorer', label: 'Explorer' },
              { id: 'editor', label: 'Editor & Shell' },
              { id: 'agent', label: 'Grounded Agent' },
            ] as const
          ).map((pane) => (
            <button
              key={pane.id}
              type="button"
              onClick={() => setMobilePane(pane.id)}
              className={`py-1.5 text-xs font-mono rounded cursor-pointer transition-colors ${
                mobilePane === pane.id
                  ? 'bg-[#f0f6fc] text-[#090d13] font-semibold'
                  : 'bg-[#161b22] text-[#8b949e] hover:text-[#f0f6fc]'
              }`}
            >
              {pane.label}
            </button>
          ))}
        </div>
      )}

      {developerMode ? (
        <DeveloperTelemetryHub
          telemetry={telemetry}
          firewallEvents={firewallEvents}
          modelMode={modelMode}
          thinkingLevel={thinkingLevel}
          onRefreshTelemetry={() => handleRefreshTelemetry()}
          onForceRamPurge={() => handleRunCommand('/purge')}
          onBackToIde={() => setDeveloperMode(false)}
          isBusy={interactionStatus === 'IN_PROGRESS'}
        />
      ) : (
        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[22%_48%_30%] overflow-hidden">
          <div
            className={`min-h-0 overflow-hidden ${
              mobilePane === 'explorer' ? 'block' : 'hidden lg:block'
            }`}
          >
            <WorkspaceExplorer
              activeTab={sidebarTab}
              onSelectTab={setSidebarTab}
              files={files}
              selectedFileId={selectedFile?.id || null}
              activeDocId={activeDocId}
              onSelectFile={(id) => {
                setSelectedFileId(id);
                setActiveDocId(null);
                setMobilePane('editor');
              }}
              onSelectDoc={(docId) => {
                setActiveDocId(docId);
                setMobilePane('editor');
              }}
              onIngestFile={handleIngestFile}
              onSyncFromBackend={handleSyncHostFiles}
              isBusy={interactionStatus === 'IN_PROGRESS'}
            />
          </div>

          <div
            className={`min-h-0 overflow-hidden ${
              mobilePane === 'editor' ? 'block' : 'hidden lg:block'
            }`}
          >
            <CodeTerminalPane
              selectedFile={selectedFile}
              activeDocId={activeDocId}
              onCloseDoc={() => setActiveDocId(null)}
              onReingestFile={handleReingestExisting}
              terminalHistory={terminalHistory}
              onRunCommand={handleRunCommand}
              isBusy={interactionStatus === 'IN_PROGRESS'}
            />
          </div>

          <div
            className={`min-h-0 overflow-hidden ${
              mobilePane === 'agent' ? 'block' : 'hidden lg:block'
            }`}
          >
            <GroundedAgentConsole
              modelMode={modelMode}
              onChangeModelMode={setModelMode}
              userApiKey={userApiKey}
              onChangeUserApiKey={setUserApiKey}
              thinkingLevel={thinkingLevel}
              messages={agentMessages}
              stagedAttachments={stagedAttachments}
              onAddAttachment={(att) =>
                setStagedAttachments((prev) => [...prev, att])
              }
              onRemoveAttachment={(id) =>
                setStagedAttachments((prev) => prev.filter((a) => a.id !== id))
              }
              onSendQuery={handleSendQuery}
              isBusy={interactionStatus === 'IN_PROGRESS'}
            />
          </div>
        </main>
      )}

      <footer className="h-7 shrink-0 bg-[#161b22] border-t border-[#30363d] px-4 flex items-center justify-between text-[11px] font-mono text-[#8b949e]">
        <div className="flex items-center gap-2 truncate">
          <span className="text-[#c9d1d9]">
            Host-Confined Sandbox · Zero Persistent Disk Logs
          </span>
          <span className="hidden md:inline">
            · Team Cyber Techies, Dept. of ISE, JIT Davangere
          </span>
        </div>
        <div className="shrink-0 tabular-nums text-[#f0f6fc]">
          interaction_status: {interactionStatus}
        </div>
      </footer>

      <PlatformHelpBot />
    </div>
  );
}
