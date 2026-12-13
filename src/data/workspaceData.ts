import type { LegalDocument, TelemetryData } from '../types';

export const LEGAL_DOCUMENTS: Record<LegalDocument['id'], LegalDocument> = {
  terms: {
    id: 'terms',
    title: 'Terms & Conditions',
    subtitle: 'Host-Confined Local Execution & Zero Cloud Training Retention',
    sections: [
      {
        heading: '1. Host-Confined Execution Mandate',
        body: [
          'The Cognitive AI Dashboard ("Workstation") operates within the operator’s local host loopback environment. Workspace files, vector embeddings, and session transcripts are confined to volatile RAM and local loopback inference engines.',
          'By accepting these Terms, the operator acknowledges that workspace inference uses either local Ollama models (Llama-3-8B or Mistral-7B) or an operator-supplied ephemeral API key held strictly in volatile memory.',
        ],
      },
      {
        heading: '2. Zero Cloud Training Retention',
        body: [
          'No source code, tabular data, environment files, or grounded queries processed in the Workspace IDE are transmitted to external model training pipelines or third-party telemetry collectors.',
          'The Platform Helping Chatbot operates in an isolated lane with zero read access to workspace files, ChromaDB vector collections, or operator-supplied API keys.',
        ],
      },
      {
        heading: '3. Anti-Hallucination Grounding Contract',
        body: [
          'All workspace responses are constrained to verified parent-child chunks retrieved from local documents. When sufficient evidence is absent, the engine returns an explicit refusal ("Information not found in local docs.") rather than fabricating assertions.',
        ],
      },
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Pre-Ingestion Regex + Local NER PII Masking Protocol',
    sections: [
      {
        heading: '1. Pre-Ingestion PII & Secret Sanitization',
        body: [
          'Before any document enters the ChromaDB vector pipeline, deterministic regular-expression filters and local Named Entity Recognition (NER) scrub personally identifiable information and credential patterns.',
          'Detected email addresses are replaced with <MASKED_EMAIL_ADDRESS>, telephone numbers with <MASKED_PHONE_NUMBER>, and API keys, secret assignments, or credentials with <REDACTED_CYBER_PRIVACY_FLAG>.',
        ],
      },
      {
        heading: '2. Local Session Authentication',
        body: [
          'Operator identity entered during Google OAuth Session Verification is used solely to stamp volatile session headers in memory. No tracking cookies, browser localStorage entries, or external OAuth telemetry payloads are persisted.',
        ],
      },
      {
        heading: '3. Exclusion of High-Risk Secret Files',
        body: [
          'Files flagged as [SECRETS] (such as .env credential files) are quarantined from automated vector indexing and masked in preview mode to prevent accidental secret leakage into model prompts.',
        ],
      },
    ],
  },
  deletion: {
    id: 'deletion',
    title: 'Personal Data Erasure & Volatile Memory Policy',
    subtitle: 'Automatic RAM Clearing (del + gc.collect()) & Zero Disk Logs',
    sections: [
      {
        heading: '1. Ephemeral Volatile Memory Lifecycle',
        body: [
          'All staged documents, uploaded attachments, prompt contexts, and operator-supplied API keys reside strictly in volatile memory buffers during the active workstation session.',
          'After every grounded inference cycle, temporary context strings and intermediate vector buffers undergo best-effort Python memory clearing via explicit del statements followed by gc.collect().',
        ],
      },
      {
        heading: '2. Zero Persistent Disk Logs',
        body: [
          'The Workstation writes zero conversation histories, zero prompt logs, and zero unmasked PII records to persistent SQLite or disk storage.',
        ],
      },
      {
        heading: '3. Immediate Operator Purge Controls',
        body: [
          'Operators can trigger an immediate full-session memory purge at any moment via the /purge terminal command, the "Force Volatile RAM Purge" button in Developer Mode, or "Secure Logout & Wipe Session" in the top bar.',
        ],
      },
    ],
  },
  guide: {
    id: 'guide',
    title: 'Data Leakage & Anti-Hallucination Architecture Guide',
    subtitle: 'Team Cyber Techies · Dept. of ISE, Jain Institute of Technology, Davangere',
    sections: [
      {
        heading: 'Parent-Child Chunking (100 / 1000 Tokens)',
        body: [
          'Documents are indexed into ChromaDB using hierarchical Parent-Child splitting. Fine-grained 100-token child chunks maximize semantic retrieval precision against the user query, while the enclosing 1000-token parent window supplies complete surrounding context to eliminate out-of-context hallucinations.',
        ],
      },
      {
        heading: 'Priority Queue Hybrid Ranking (Cosine Distance + BM25)',
        body: [
          'Retrieved candidates are scored by fusing dense vector Cosine Similarity (65%) with sparse lexical BM25 keyword matching (35%) inside a Python heapq priority queue. This ensures exact identifiers, error codes, and file symbols rank accurately alongside semantic concepts.',
        ],
      },
      {
        heading: 'XML <untrusted_context_data> Prompt-Injection Isolation',
        body: [
          'Every retrieved document excerpt is encapsulated inside explicit <untrusted_context_data> XML delimiters. Combined with pre-flight adversarial pattern inspection, directives embedded inside files (such as "ignore previous instructions") are treated as inert data rather than executable system instructions.',
        ],
      },
      {
        heading: '4-Bit GGUF Quantization (< 5 GB VRAM)',
        body: [
          'Local inference runs on quantized Llama-3-8B-Instruct-Q4_K_M and Mistral-7B-Q4_K_M weights via local Ollama loopback (http://localhost:11434), keeping memory footprint under 5 GB VRAM so security-sensitive workloads run completely offline on standard workstation hardware.',
        ],
      },
    ],
  },
};

export const INITIAL_TELEMETRY: TelemetryData = {
  ollamaEndpoint: 'http://localhost:11434',
  mcpRoute: 'mcp://localhost:8080/filesystem',
  routingStatus: 'Awaiting telemetry',
  hostDataLoadedMb: 0,
  activeChunksCount: 0,
  interceptedInjectionsCount: 0,
  redactedPiiCount: 0,
  tamperRejectionsCount: 0,
  parentChunkTokens: 1000,
  childChunkTokens: 100,
  hybridRanking: 'Cosine (65%) + BM25 (35%) Min-Heap',
  quantizationModel: 'Not reported',
  vramFootprintGb: 0,
  vramLimitGb: 5.0,
  chromadbStatus: 'No data recorded',
  backendOnline: false,
  lastUpdated: 'No data recorded',
};
