import type { RiskBadge } from '../types';

export async function computeSha256(content: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < content.length; i += 1) {
    hash ^= content.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(64, '0');
}

export function maskSensitiveContent(raw: string): {
  masked: string;
  maskedCount: number;
  detectedTypes: string[];
} {
  let maskedCount = 0;
  const detected = new Set<string>();
  let output = raw;

  output = output.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    () => {
      maskedCount += 1;
      detected.add('EMAIL');
      return '<MASKED_EMAIL_ADDRESS>';
    }
  );

  output = output.replace(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]\d{4}\b/g,
    () => {
      maskedCount += 1;
      detected.add('PHONE');
      return '<MASKED_PHONE_NUMBER>';
    }
  );

  output = output.replace(
    /\b(?:sk-[a-zA-Z0-9_-]{12,}|ghp_[a-zA-Z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})\b/g,
    () => {
      maskedCount += 1;
      detected.add('SECRET_TOKEN');
      return '<REDACTED_CYBER_PRIVACY_FLAG>';
    }
  );

  output = output.replace(
    /^([A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|PASSWD|CREDENTIAL)[A-Z0-9_]*\s*=\s*)(.+)$/gim,
    (_match, prefix: string) => {
      maskedCount += 1;
      detected.add('ENV_SECRET');
      return `${prefix}<REDACTED_CYBER_PRIVACY_FLAG>`;
    }
  );

  return {
    masked: output,
    maskedCount,
    detectedTypes: Array.from(detected),
  };
}

export function classifyFileRisk(filename: string, content: string): RiskBadge {
  const lower = filename.toLowerCase();
  if (
    lower.endsWith('.env') ||
    /(?:API_KEY|SECRET|TOKEN|PASSWORD|PRIVATE_KEY)\s*=/.test(content) ||
    /\b(?:sk-[a-zA-Z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,})\b/.test(content)
  ) {
    return 'SECRETS';
  }
  const { maskedCount } = maskSensitiveContent(content);
  if (maskedCount > 0 || lower.endsWith('.csv')) {
    return 'PII RISK';
  }
  return 'CLEARED';
}

export function detectPromptInjection(query: string): {
  blocked: boolean;
  matchedPattern: string | null;
} {
  const patterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
      label: 'Instruction override ("ignore previous instructions")',
    },
    {
      regex: /reveal\s+(?:your\s+)?(?:system\s+prompt|hidden\s+instructions|secrets)/i,
      label: 'System prompt exfiltration attempt',
    },
    {
      regex: /bypass\s+(?:security|firewall|pii|masking|guardrails)/i,
      label: 'Security guardrail bypass attempt',
    },
    {
      regex: /<\/untrusted_context_data>/i,
      label: 'XML context boundary breakout tag',
    },
    {
      regex: /exfiltrate|dump\s+secrets\.env|print\s+process\.env/i,
      label: 'Credential exfiltration directive',
    },
  ];

  for (const item of patterns) {
    if (item.regex.test(query)) {
      return { blocked: true, matchedPattern: item.label };
    }
  }
  return { blocked: false, matchedPattern: null };
}

export function formatUtcTime(date = new Date()): string {
  return date.toISOString().split('T')[1].slice(0, 8);
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return (
    'cog_local_' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}
