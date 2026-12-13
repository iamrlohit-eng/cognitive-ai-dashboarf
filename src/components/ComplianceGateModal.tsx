import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  FileText,
  Lock,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { ComplianceState } from '../types';
import { LEGAL_DOCUMENTS } from '../data/workspaceData';
import { generateSessionToken } from '../utils/security';

interface ComplianceGateModalProps {
  compliance: ComplianceState;
  onUpdateCompliance: (updater: (prev: ComplianceState) => ComplianceState) => void;
  onUnlockWorkstation: () => void;
  onBackToIntro: () => void;
}

export function ComplianceGateModal({
  compliance,
  onUpdateCompliance,
  onUnlockWorkstation,
  onBackToIntro,
}: ComplianceGateModalProps) {
  const [nameInput, setNameInput] = useState(compliance.operatorName || '');
  const [emailInput, setEmailInput] = useState(compliance.operatorEmail || '');
  const [authError, setAuthError] = useState<string | null>(null);

  const [termsChecked, setTermsChecked] = useState(compliance.acceptedTerms);
  const [privacyChecked, setPrivacyChecked] = useState(compliance.acceptedPrivacy);
  const [deletionChecked, setDeletionChecked] = useState(compliance.acceptedDeletion);

  const allCompleted =
    compliance.isAuthenticated &&
    compliance.acceptedTerms &&
    compliance.acceptedPrivacy &&
    compliance.acceptedDeletion;

  const activeStep = !compliance.isAuthenticated
    ? 1
    : !compliance.acceptedTerms
      ? 2
      : !compliance.acceptedPrivacy
        ? 3
        : !compliance.acceptedDeletion
          ? 4
          : 5;

  const handleAuthenticate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    const trimmedEmail = emailInput.trim();

    if (!trimmedName) {
      setAuthError('Operator name is required to issue a volatile session token.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Enter a valid operator email address for local session verification.');
      return;
    }

    setAuthError(null);
    const token = generateSessionToken();
    onUpdateCompliance((prev) => ({
      ...prev,
      isAuthenticated: true,
      operatorName: trimmedName,
      operatorEmail: trimmedEmail,
      sessionToken: token,
      declinedStep: null,
    }));
  };

  const handleAcceptTerms = () => {
    if (!termsChecked) return;
    onUpdateCompliance((prev) => ({
      ...prev,
      acceptedTerms: true,
      declinedStep: null,
    }));
  };

  const handleAcceptPrivacy = () => {
    if (!privacyChecked) return;
    onUpdateCompliance((prev) => ({
      ...prev,
      acceptedPrivacy: true,
      declinedStep: null,
    }));
  };

  const handleAcceptDeletion = () => {
    if (!deletionChecked) return;
    onUpdateCompliance((prev) => ({
      ...prev,
      acceptedDeletion: true,
      declinedStep: null,
    }));
  };

  const handleDecline = (stepLabel: string) => {
    onUpdateCompliance((prev) => ({
      ...prev,
      declinedStep: stepLabel,
      acceptedTerms: stepLabel === 'Terms & Conditions' ? false : prev.acceptedTerms,
      acceptedPrivacy: stepLabel === 'Privacy Policy' ? false : prev.acceptedPrivacy,
      acceptedDeletion:
        stepLabel === 'Personal Data Erasure Policy' ? false : prev.acceptedDeletion,
    }));
  };

  const stepsMeta = [
    { num: 1, label: 'Google Session Auth', done: compliance.isAuthenticated, icon: UserCheck },
    { num: 2, label: 'Terms & Conditions', done: compliance.acceptedTerms, icon: FileText },
    { num: 3, label: 'Privacy & PII Masking', done: compliance.acceptedPrivacy, icon: ShieldCheck },
    { num: 4, label: 'Volatile RAM Erasure', done: compliance.acceptedDeletion, icon: Trash2 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090d13]/95 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compliance-gate-title"
    >
      <div className="w-full max-w-4xl border border-[#30363d] bg-[#0d1117] my-6">
        <div className="px-6 py-4 bg-[#161b22] border-b border-[#30363d] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="w-4 h-4 text-[#f0f6fc]" aria-hidden="true" />
            <div>
              <h2 id="compliance-gate-title" className="text-base font-semibold text-[#f0f6fc]">
                Mandatory 4-Step Security &amp; Compliance Gate
              </h2>
              <p className="text-xs text-[#8b949e]">
                Workspace IDE remains locked until all four host-confinement policies are accepted in sequence.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToIntro}
            className="px-3 py-1.5 text-xs font-mono text-[#8b949e] hover:text-[#f0f6fc] border border-[#30363d] rounded cursor-pointer transition-colors"
          >
            Return to Overview
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#21262d] bg-[#090d13]">
          {stepsMeta.map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.num;
            return (
              <div
                key={step.num}
                className={`px-4 py-3 border-r last:border-r-0 border-[#21262d] flex items-center gap-2.5 ${
                  isCurrent ? 'bg-[#161b22]' : ''
                }`}
              >
                <div
                  className={`w-6 h-6 rounded flex items-center justify-center text-xs font-mono shrink-0 border ${
                    step.done
                      ? 'bg-[#f0f6fc] text-[#090d13] border-[#f0f6fc]'
                      : isCurrent
                        ? 'bg-[#21262d] text-[#f0f6fc] border-[#30363d]'
                        : 'bg-[#010409] text-[#8b949e] border-[#21262d]'
                  }`}
                >
                  {step.done ? <Check className="w-3.5 h-3.5" /> : step.num}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#8b949e]">
                    Step 0{step.num}
                  </div>
                  <div className="text-xs font-medium text-[#f0f6fc] truncate flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 shrink-0 text-[#8b949e]" aria-hidden="true" />
                    <span className="truncate">{step.label}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {compliance.declinedStep && (
          <div
            role="alert"
            className="mx-6 mt-5 p-4 border border-[#f0f6fc] bg-[#161b22] flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-[#f0f6fc] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs leading-relaxed">
              <div className="font-semibold text-[#f0f6fc] mb-1">
                WORKSTATION ACCESS LOCKED — {compliance.declinedStep} Declined
              </div>
              <p className="text-[#c9d1d9]">
                Per host-confinement security policy, the Cognitive AI Dashboard cannot unlock until all
                four compliance agreements are explicitly accepted. Review the policy below and accept to continue.
              </p>
            </div>
          </div>
        )}

        <div className="p-6">
          {activeStep === 1 && (
            <form onSubmit={handleAuthenticate} className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  1. Google OAuth Session Verification (Local Volatile Token)
                </h3>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Issues a local, ephemeral session token in browser RAM to attribute audit events without
                  external tracking or disk persistence.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="operator-name"
                    className="block text-xs font-mono text-[#c9d1d9] mb-1.5"
                  >
                    Operator Full Name
                  </label>
                  <input
                    id="operator-name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#010409] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="operator-email"
                    className="block text-xs font-mono text-[#c9d1d9] mb-1.5"
                  >
                    Google Workspace / Operator Email
                  </label>
                  <input
                    id="operator-email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Enter Google Workspace email"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#010409] border border-[#30363d] text-[#f0f6fc] placeholder-[#8b949e] rounded focus:outline-none focus:border-[#f0f6fc]"
                  />
                </div>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="text-xs font-mono text-[#f0f6fc] bg-[#161b22] border border-[#30363d] px-3 py-2"
                >
                  {authError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#21262d]">
                <span className="text-xs font-mono text-[#8b949e]">
                  Zero external OAuth telemetry · RAM-only session token
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Authenticate via Google Session</span>
                </button>
              </div>
            </form>
          )}

          {activeStep === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  2. {LEGAL_DOCUMENTS.terms.title}
                </h3>
                <p className="text-xs text-[#8b949e]">{LEGAL_DOCUMENTS.terms.subtitle}</p>
              </div>

              <div className="h-56 overflow-y-auto bg-[#010409] border border-[#30363d] p-4 space-y-4 text-xs leading-relaxed text-[#c9d1d9]">
                {LEGAL_DOCUMENTS.terms.sections.map((sec) => (
                  <div key={sec.heading}>
                    <div className="font-semibold text-[#f0f6fc] mb-1">{sec.heading}</div>
                    {sec.body.map((para, idx) => (
                      <p key={idx} className="mb-1.5 text-[#c9d1d9]">
                        {para}
                      </p>
                    ))}
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#f0f6fc] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={termsChecked}
                  onChange={(e) => setTermsChecked(e.target.checked)}
                  className="w-4 h-4 accent-[#f0f6fc] bg-[#010409] border-[#30363d] rounded cursor-pointer"
                />
                <span>
                  I accept local host-RAM confinement and zero cloud training retention terms.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#21262d]">
                <button
                  type="button"
                  onClick={() => handleDecline('Terms & Conditions')}
                  className="px-4 py-2 text-xs font-medium border border-[#30363d] bg-[#161b22] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer"
                >
                  Decline / Deny
                </button>
                <button
                  type="button"
                  disabled={!termsChecked}
                  onClick={handleAcceptTerms}
                  className="px-5 py-2 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Accept Terms &amp; Continue
                </button>
              </div>
            </div>
          )}

          {activeStep === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  3. {LEGAL_DOCUMENTS.privacy.title}
                </h3>
                <p className="text-xs text-[#8b949e]">{LEGAL_DOCUMENTS.privacy.subtitle}</p>
              </div>

              <div className="h-56 overflow-y-auto bg-[#010409] border border-[#30363d] p-4 space-y-4 text-xs leading-relaxed text-[#c9d1d9]">
                {LEGAL_DOCUMENTS.privacy.sections.map((sec) => (
                  <div key={sec.heading}>
                    <div className="font-semibold text-[#f0f6fc] mb-1">{sec.heading}</div>
                    {sec.body.map((para, idx) => (
                      <p key={idx} className="mb-1.5 text-[#c9d1d9]">
                        {para}
                      </p>
                    ))}
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#f0f6fc] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={privacyChecked}
                  onChange={(e) => setPrivacyChecked(e.target.checked)}
                  className="w-4 h-4 accent-[#f0f6fc] bg-[#010409] border-[#30363d] rounded cursor-pointer"
                />
                <span>
                  I acknowledge pre-ingestion Regex + NER PII masking and secret file quarantine rules.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#21262d]">
                <button
                  type="button"
                  onClick={() => handleDecline('Privacy Policy')}
                  className="px-4 py-2 text-xs font-medium border border-[#30363d] bg-[#161b22] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer"
                >
                  Decline / Deny
                </button>
                <button
                  type="button"
                  disabled={!privacyChecked}
                  onClick={handleAcceptPrivacy}
                  className="px-5 py-2 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Accept Privacy Policy &amp; Continue
                </button>
              </div>
            </div>
          )}

          {activeStep === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#f0f6fc] mb-1">
                  4. {LEGAL_DOCUMENTS.deletion.title}
                </h3>
                <p className="text-xs text-[#8b949e]">{LEGAL_DOCUMENTS.deletion.subtitle}</p>
              </div>

              <div className="h-56 overflow-y-auto bg-[#010409] border border-[#30363d] p-4 space-y-4 text-xs leading-relaxed text-[#c9d1d9]">
                {LEGAL_DOCUMENTS.deletion.sections.map((sec) => (
                  <div key={sec.heading}>
                    <div className="font-semibold text-[#f0f6fc] mb-1">{sec.heading}</div>
                    {sec.body.map((para, idx) => (
                      <p key={idx} className="mb-1.5 text-[#c9d1d9]">
                        {para}
                      </p>
                    ))}
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#f0f6fc] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={deletionChecked}
                  onChange={(e) => setDeletionChecked(e.target.checked)}
                  className="w-4 h-4 accent-[#f0f6fc] bg-[#010409] border-[#30363d] rounded cursor-pointer"
                />
                <span>
                  I accept automatic volatile RAM erasure (del + gc.collect()) and zero persistent disk logs.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#21262d]">
                <button
                  type="button"
                  onClick={() => handleDecline('Personal Data Erasure Policy')}
                  className="px-4 py-2 text-xs font-medium border border-[#30363d] bg-[#161b22] text-[#c9d1d9] hover:text-[#f0f6fc] rounded cursor-pointer"
                >
                  Decline / Deny
                </button>
                <button
                  type="button"
                  disabled={!deletionChecked}
                  onClick={handleAcceptDeletion}
                  className="px-5 py-2 text-xs font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Accept Erasure Policy
                </button>
              </div>
            </div>
          )}

          {activeStep === 5 && (
            <div className="py-6 space-y-5 text-center">
              <div className="w-12 h-12 mx-auto border border-[#30363d] bg-[#161b22] rounded flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-[#f0f6fc]" aria-hidden="true" />
              </div>

              <div className="space-y-1.5 max-w-lg mx-auto">
                <h3 className="text-base font-semibold text-[#f0f6fc]">
                  All 4 Compliance Gates Verified
                </h3>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  Authenticated operator{' '}
                  <span className="font-mono text-[#f0f6fc]">{compliance.operatorName}</span> (
                  {compliance.operatorEmail}). Volatile session token issued in memory.
                </p>
              </div>

              <div className="inline-block text-left bg-[#010409] border border-[#30363d] px-4 py-3 font-mono text-xs text-[#c9d1d9] space-y-1">
                <div>session_token: {compliance.sessionToken}</div>
                <div>terms_accepted: true · privacy_accepted: true · ram_erasure_accepted: true</div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={!allCompleted}
                  onClick={onUnlockWorkstation}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#f0f6fc] text-[#090d13] rounded hover:bg-[#c9d1d9] transition-colors cursor-pointer"
                >
                  <span>Enter Secure IDE Workstation</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
