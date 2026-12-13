import { ArrowRight, Lock, Shield, Terminal } from 'lucide-react';
import { FASTAPI_BASE_URL } from '../api/client';

interface IntroLandingProps {
  onLaunchGate: () => void;
}

export function IntroLanding({ onLaunchGate }: IntroLandingProps) {
  return (
    <div className="min-h-screen bg-[#090d13] text-[#c9d1d9] flex flex-col justify-between border-t border-[#21262d]">
      <header className="w-full border-b border-[#21262d] bg-[#0d1117] px-6 py-3.5 flex items-center justify-between gap-6">
        <div className="text-sm font-semibold tracking-tight text-[#f0f6fc] whitespace-nowrap shrink-0">
          Cognitive AI Workstation
        </div>
        <div className="hidden md:flex items-center gap-3 text-xs text-[#8b949e] font-mono">
          <span>Team Cyber Techies</span>
          <span aria-hidden="true">·</span>
          <span>Dept. of ISE, Jain Institute of Technology, Davangere</span>
        </div>
        <button
          type="button"
          onClick={onLaunchGate}
          className="px-4 py-2 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0f6fc]"
        >
          Launch Secure Workstation
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-5xl">
          <div className="border border-[#30363d] bg-[#0d1117] p-8 md:p-12">
            <p className="text-xs font-mono text-[#8b949e] mb-4">
              Team Cyber Techies · Dept. of ISE, Jain Institute of Technology, Davangere
            </p>

            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#f0f6fc] max-w-4xl leading-tight [text-wrap:balance] mb-6">
              The Cognitive AI Dashboard for Preventing AI Hallucination and Personal Data Leakage
            </h1>

            <p className="text-base text-[#c9d1d9] max-w-3xl leading-relaxed mb-8">
              A host-confined developer security IDE combining deterministic pre-ingestion PII masking,
              Parent-Child ChromaDB grounding, XML context isolation, and automatic volatile RAM erasure
              over local loopback inference.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                type="button"
                onClick={onLaunchGate}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0f6fc]"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Launch Secure Workstation</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-mono text-[#8b949e]">
                4-step compliance verification required before workspace unlock
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#21262d] border border-[#30363d]">
              <div className="bg-[#161b22] p-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8b949e] mb-2">
                  <Shield className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
                  <span>01. PII &amp; Secret Scrubbing</span>
                </div>
                <div className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  Pre-Ingestion Sanitizer
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Regex + local NER masks emails, phones, and keys before vector indexing.
                </p>
              </div>

              <div className="bg-[#161b22] p-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8b949e] mb-2">
                  <Terminal className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
                  <span>02. Grounded Retrieval</span>
                </div>
                <div className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  Parent-Child 100 / 1000
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Cosine + BM25 hybrid priority ranking with explicit refusal when ungrounded.
                </p>
              </div>

              <div className="bg-[#161b22] p-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8b949e] mb-2">
                  <Lock className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
                  <span>03. Loopback Inference</span>
                </div>
                <div className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  4-Bit GGUF (&lt; 5 GB VRAM)
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Host-confined Ollama Llama-3-8B / Mistral-7B or ephemeral user API key.
                </p>
              </div>

              <div className="bg-[#161b22] p-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8b949e] mb-2">
                  <Shield className="w-4 h-4 text-[#f0f6fc] shrink-0" aria-hidden="true" />
                  <span>04. Volatile Erasure</span>
                </div>
                <div className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  del + gc.collect()
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Zero persistent disk logs; automatic RAM dereferencing after every turn.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#21262d] bg-[#0d1117] px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#8b949e]">
        <span>Host-Confined Sandbox · Zero Persistent Disk Logs</span>
        <span>Backend Target: {FASTAPI_BASE_URL}</span>
      </footer>
    </div>
  );
}
