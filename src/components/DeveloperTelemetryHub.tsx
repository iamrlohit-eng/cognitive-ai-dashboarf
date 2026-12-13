import {
  Activity,
  AlertTriangle,
  Database,
  RefreshCw,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import type { FirewallEvent, ModelMode, TelemetryData, ThinkingLevel } from '../types';
import { FASTAPI_BASE_URL } from '../api/client';

interface DeveloperTelemetryHubProps {
  telemetry: TelemetryData;
  firewallEvents: FirewallEvent[];
  modelMode: ModelMode;
  thinkingLevel: ThinkingLevel;
  onRefreshTelemetry: () => Promise<void>;
  onForceRamPurge: () => Promise<void>;
  onBackToIde: () => void;
  isBusy: boolean;
}

export function DeveloperTelemetryHub({
  telemetry,
  firewallEvents,
  modelMode,
  thinkingLevel,
  onRefreshTelemetry,
  onForceRamPurge,
  onBackToIde,
  isBusy,
}: DeveloperTelemetryHubProps) {
  const vramPercent =
    telemetry.vramLimitGb > 0
      ? Math.min(100, Math.round((telemetry.vramFootprintGb / telemetry.vramLimitGb) * 100))
      : 0;
  const chunkPercent = Math.min(100, Math.round((telemetry.activeChunksCount / 100) * 100));
  const dataPercent = Math.min(100, Math.round((telemetry.hostDataLoadedMb / 10) * 100));

  const activeModelLabel =
    modelMode === 'ollama:llama3-8b'
      ? 'Ollama: Llama-3-8B (Local Loopback)'
      : modelMode === 'ollama:mistral-7b'
        ? 'Ollama: Mistral-7B (Local Loopback)'
        : 'User-Supplied API Key (Ephemeral RAM)';

  return (
    <main className="flex-1 overflow-y-auto bg-[#090d13] p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-[#30363d] bg-[#161b22] px-5 py-3.5">
          <div>
            <h1 className="text-base font-semibold text-[#f0f6fc]">
              Developer Mode &amp; Cybersecurity Telemetry Hub
            </h1>
            <p className="text-xs font-mono text-[#8b949e] mt-0.5">
              Telemetry Source: GET {FASTAPI_BASE_URL}/api/telemetry · Updated {telemetry.lastUpdated}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 text-xs font-mono border border-[#30363d] bg-[#010409] text-[#c9d1d9] rounded">
              {telemetry.backendOnline ? 'FASTAPI: CONNECTED' : 'FASTAPI: OFFLINE'}
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onRefreshTelemetry()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-[#0d1117] border border-[#30363d] text-[#f0f6fc] hover:bg-[#21262d] rounded cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Refresh Telemetry</span>
            </button>
            <button
              type="button"
              onClick={onBackToIde}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] hover:bg-[#c9d1d9] rounded cursor-pointer"
            >
              Return to 3-Column IDE
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          <section className="border border-[#30363d] bg-[#0d1117] flex flex-col">
            <div className="px-4 py-3 bg-[#161b22] border-b border-[#30363d] flex items-center gap-2">
              <Server className="w-4 h-4 text-[#f0f6fc]" aria-hidden="true" />
              <h2 className="text-xs font-semibold text-[#f0f6fc]">
                01. Loopback &amp; Protocol Configuration
              </h2>
            </div>

            <div className="p-4 space-y-4 flex-1 text-xs">
              <div className="space-y-1 border-b border-[#21262d] pb-3">
                <div className="font-mono text-[#8b949e]">Local Ollama Endpoint</div>
                <div className="font-mono text-[#f0f6fc] bg-[#010409] border border-[#21262d] px-2.5 py-1.5 rounded">
                  {telemetry.ollamaEndpoint}
                </div>
              </div>

              <div className="space-y-1 border-b border-[#21262d] pb-3">
                <div className="font-mono text-[#8b949e]">Model Context Protocol (MCP) Route</div>
                <div className="font-mono text-[#f0f6fc] bg-[#010409] border border-[#21262d] px-2.5 py-1.5 rounded">
                  {telemetry.mcpRoute}
                </div>
              </div>

              <div className="space-y-1 border-b border-[#21262d] pb-3">
                <div className="font-mono text-[#8b949e]">Active Workspace Routing Status</div>
                <div className="font-mono text-[#f0f6fc] flex items-center justify-between bg-[#010409] border border-[#21262d] px-2.5 py-1.5 rounded">
                  <span>{telemetry.routingStatus}</span>
                  <span className="text-[#8b949e]">LOOPBACK ONLY</span>
                </div>
              </div>

              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-[#8b949e]">
                  <span>Workspace Engine</span>
                  <span className="text-[#c9d1d9] truncate max-w-[190px]">{activeModelLabel}</span>
                </div>
                <div className="flex justify-between text-[#8b949e]">
                  <span>Test-Time Scaling</span>
                  <span className="text-[#c9d1d9]">{thinkingLevel}</span>
                </div>
                <div className="flex justify-between text-[#8b949e]">
                  <span>Help Bot Lane</span>
                  <span className="text-[#c9d1d9]">Isolated (/api/help-chat)</span>
                </div>
              </div>
            </div>
          </section>

          <section className="border border-[#30363d] bg-[#0d1117] flex flex-col">
            <div className="px-4 py-3 bg-[#161b22] border-b border-[#30363d] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#f0f6fc]" aria-hidden="true" />
              <h2 className="text-xs font-semibold text-[#f0f6fc]">
                02. Grounded RAG Pipeline Telemetry
              </h2>
            </div>

            <div className="p-4 space-y-4 flex-1 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono">
                  <span className="text-[#8b949e]">Total Host Data Loaded</span>
                  <span className="text-[#f0f6fc] tabular-nums">
                    {telemetry.hostDataLoadedMb.toFixed(4)} MB
                  </span>
                </div>
                <div className="h-2 bg-[#010409] border border-[#21262d] rounded overflow-hidden">
                  <div className="h-full bg-[#f0f6fc]" style={{ width: `${dataPercent}%` }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-mono">
                  <span className="text-[#8b949e]">
                    ChromaDB Parent-Child ({telemetry.childChunkTokens}/{telemetry.parentChunkTokens} tok)
                  </span>
                  <span className="text-[#f0f6fc] tabular-nums">
                    {telemetry.activeChunksCount} chunks
                  </span>
                </div>
                <div className="h-2 bg-[#010409] border border-[#21262d] rounded overflow-hidden">
                  <div className="h-full bg-[#c9d1d9]" style={{ width: `${chunkPercent}%` }} />
                </div>
              </div>

              <div className="space-y-1.5 border-y border-[#21262d] py-3 font-mono">
                <div className="flex justify-between">
                  <span className="text-[#8b949e]">Hybrid Priority Queue</span>
                  <span className="text-[#f0f6fc]">{telemetry.hybridRanking}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8b949e]">ChromaDB Store</span>
                  <span className="text-[#c9d1d9]">{telemetry.chromadbStatus}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between font-mono">
                  <span className="text-[#8b949e]">
                    Quantization ({telemetry.quantizationModel})
                  </span>
                  <span className="text-[#f0f6fc] tabular-nums">
                    {telemetry.vramFootprintGb.toFixed(2)} / {telemetry.vramLimitGb.toFixed(1)} GB VRAM
                  </span>
                </div>
                <div className="h-2 bg-[#010409] border border-[#21262d] rounded overflow-hidden">
                  <div className="h-full bg-[#f0f6fc]" style={{ width: `${vramPercent}%` }} />
                </div>
                <div className="text-[11px] font-mono text-[#8b949e]">
                  4-Bit GGUF budget strictly confined under 5.0 GB VRAM ceiling.
                </div>
              </div>
            </div>
          </section>

          <section className="border border-[#30363d] bg-[#0d1117] flex flex-col">
            <div className="px-4 py-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#f0f6fc]" aria-hidden="true" />
                <h2 className="text-xs font-semibold text-[#f0f6fc]">
                  03. Security Firewall Stream
                </h2>
              </div>
              <Activity className="w-3.5 h-3.5 text-[#8b949e]" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-3 border-b border-[#21262d] bg-[#090d13] font-mono text-center">
              <div className="p-2 border-r border-[#21262d]">
                <div className="text-[10px] text-[#8b949e]">PII Masked</div>
                <div className="text-xs font-semibold text-[#f0f6fc] tabular-nums">
                  {telemetry.redactedPiiCount}
                </div>
              </div>
              <div className="p-2 border-r border-[#21262d]">
                <div className="text-[10px] text-[#8b949e]">Injections</div>
                <div className="text-xs font-semibold text-[#f0f6fc] tabular-nums">
                  {telemetry.interceptedInjectionsCount}
                </div>
              </div>
              <div className="p-2">
                <div className="text-[10px] text-[#8b949e]">Tamper Reject</div>
                <div className="text-xs font-semibold text-[#f0f6fc] tabular-nums">
                  {telemetry.tamperRejectionsCount}
                </div>
              </div>
            </div>

            <div className="flex-1 p-3 bg-[#010409] overflow-y-auto max-h-[250px] space-y-2 font-mono text-[11px]">
              {firewallEvents.length === 0 ? (
                <div className="text-[#8b949e] py-6 text-center">
                  No firewall events recorded in current volatile session.
                </div>
              ) : (
                firewallEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2 bg-[#0d1117] border border-[#21262d] rounded space-y-1"
                  >
                    <div className="flex items-center justify-between text-[#8b949e]">
                      <span className="text-[#f0f6fc] font-semibold">[{ev.category}]</span>
                      <span className="tabular-nums">
                        {ev.timestamp} · {ev.action}
                      </span>
                    </div>
                    <div className="text-[#c9d1d9]">{ev.detail}</div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 bg-[#161b22] border-t border-[#30363d] space-y-2.5">
              <div className="flex items-start gap-2 text-[11px] text-[#8b949e]">
                <AlertTriangle
                  className="w-3.5 h-3.5 text-[#f0f6fc] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Executes POST /api/command (/purge), clearing Python del + gc.collect()
                  buffers and local volatile RAM state.
                </span>
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onForceRamPurge()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] hover:bg-[#c9d1d9] rounded disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Force Volatile RAM Purge</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
