import type {
  FirewallEvent,
  InteractionStatus,
  ModelMode,
  ThinkingLevel,
} from '../types';

export const FASTAPI_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export interface ApiResult<T> {
  ok: boolean;
  offline: boolean;
  data?: T;
  error?: string;
}

async function requestJson<T>(
  path: string,
  options: RequestInit,
  timeoutMs = 7000
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}${path}`, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const parsed = (await response.json()) as { detail?: string };
        if (parsed.detail) detail = parsed.detail;
      } catch {
        const text = await response.text().catch(() => '');
        if (text) detail = text;
      }
      return {
        ok: false,
        offline: false,
        error: `HTTP ${response.status}: ${detail}`,
      };
    }

    const data = (await response.json()) as T;
    return { ok: true, offline: false, data };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'TimeoutError'
        ? `Request timed out after ${timeoutMs}ms`
        : `Local FastAPI backend (${FASTAPI_BASE_URL}) is offline or unreachable.`;
    return { ok: false, offline: true, error: message };
  }
}

export interface IngestResponse {
  status: string;
  filename: string;
  sha256: string;
  chunks_indexed?: number;
  masked_entities?: number;
  ram_status?: string;
}

export async function ingestWorkspaceFile(payload: {
  file_name: string;
  raw_content: string;
  expected_sha256?: string;
}): Promise<ApiResult<IngestResponse>> {
  return requestJson<IngestResponse>('/api/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export interface CommandResponse {
  command: string;
  output: string;
  status?: string;
  chunks_indexed?: number;
  quantization?: string;
  chromadb_status?: string;
  sha256_integrity?: string;
  ram_status?: string;
  files?: Array<{
    name: string;
    path?: string;
    content: string;
    sha256?: string;
    ingested?: boolean;
  }>;
}

export async function executeTerminalCommand(
  command: string
): Promise<ApiResult<CommandResponse>> {
  return requestJson<CommandResponse>('/api/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
  });
}

export interface ChatApiResponse {
  response: string;
  source_document?: string | null;
  cosine_score?: number;
  memory_status?: string;
  interaction_status?: InteractionStatus;
  adversarial_blocked?: boolean;
  adversarial_reason?: string;
}

export async function sendGroundedQuery(payload: {
  query: string;
  model_mode: ModelMode;
  user_api_key?: string;
  user_provider_url?: string;
  user_model_name?: string;
  thinking_level: ThinkingLevel;
}): Promise<ApiResult<ChatApiResponse>> {
  return requestJson<ChatApiResponse>(
    '/api/chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    30000
  );
}

export interface HelpBotResponse {
  reply: string;
  model?: string;
  isolated?: boolean;
}

export async function sendHelpBotMessage(payload: {
  question: string;
}): Promise<ApiResult<HelpBotResponse>> {
  return requestJson<HelpBotResponse>(
    '/api/help-chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    15000
  );
}

export interface BackendTelemetryPayload {
  total_host_data_loaded_mb?: number;
  active_chromadb_chunks?: number;
  intercepted_injections_count?: number;
  redacted_pii_count?: number;
  tamper_rejections_count?: number;
  interaction_status?: InteractionStatus;
  ollama_endpoint?: string;
  mcp_route?: string;
  quantization_model?: string;
  chromadb_status?: string;
  routing_status?: string;
  firewall_logs?: FirewallEvent[];
}

export async function fetchTelemetry(): Promise<ApiResult<BackendTelemetryPayload>> {
  return requestJson<BackendTelemetryPayload>(
    '/api/telemetry',
    { method: 'GET' },
    5000
  );
}

export async function fetchWorkspaceFiles(): Promise<
  ApiResult<{
    files: Array<{
      name: string;
      path?: string;
      content: string;
      sha256?: string;
      ingested?: boolean;
    }>;
  }>
> {
  return requestJson('/api/files', { method: 'GET' }, 5000);
}
