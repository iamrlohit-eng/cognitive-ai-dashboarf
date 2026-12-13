export type ThinkingLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type ModelMode =
  | 'ollama:llama3-8b'
  | 'ollama:mistral-7b'
  | 'user-api-key';

export type SidebarTab = 'files' | 'compliance' | 'guide';

export type MobilePane = 'explorer' | 'editor' | 'agent';

export type RiskBadge = 'CLEARED' | 'PII RISK' | 'SECRETS';

export type InteractionStatus = 'IDLE' | 'IN_PROGRESS';

export interface WorkspaceFile {
  id: string;
  name: string;
  path: string;
  language: string;
  risk: RiskBadge;
  content: string;
  sha256: string;
  shaVerified: boolean;
  ingested: boolean;
  sizeBytes: number;
  lastScannedAt: string;
}

export interface ComplianceState {
  isAuthenticated: boolean;
  operatorName: string;
  operatorEmail: string;
  sessionToken: string | null;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  acceptedDeletion: boolean;
  declinedStep: string | null;
}

export interface TerminalEntry {
  id: string;
  timestamp: string;
  type: 'command' | 'output' | 'error' | 'system';
  text: string;
}

export interface StagedAttachment {
  id: string;
  name: string;
  kind: 'doc' | 'photo';
  sizeBytes: number;
  sha256: string;
  previewText?: string;
  mimeType: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  thinkingLevel?: ThinkingLevel;
  modelMode?: ModelMode;
  citation?: {
    file: string;
    cosineScore: number;
  } | null;
  ramStatus?: string;
  adversarialBlocked?: boolean;
  adversarialReason?: string;
  attachments?: Array<{ name: string; kind: 'doc' | 'photo' }>;
  backendOffline?: boolean;
}

export interface HelpChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  backendOffline?: boolean;
}

export interface FirewallEvent {
  id: string;
  timestamp: string;
  category:
    | 'PROMPT_INJECTION'
    | 'PII_MASKED'
    | 'SHA256_CHECK'
    | 'RAM_PURGE'
    | 'INGEST'
    | 'TAMPER';
  detail: string;
  action: string;
}

export interface TelemetryData {
  ollamaEndpoint: string;
  mcpRoute: string;
  routingStatus: string;
  hostDataLoadedMb: number;
  activeChunksCount: number;
  interceptedInjectionsCount: number;
  redactedPiiCount: number;
  tamperRejectionsCount: number;
  parentChunkTokens: number;
  childChunkTokens: number;
  hybridRanking: string;
  quantizationModel: string;
  vramFootprintGb: number;
  vramLimitGb: number;
  chromadbStatus: string;
  backendOnline: boolean;
  lastUpdated: string;
}

export interface LegalDocument {
  id: 'terms' | 'privacy' | 'deletion' | 'guide';
  title: string;
  subtitle: string;
  sections: Array<{
    heading: string;
    body: string[];
  }>;
}
