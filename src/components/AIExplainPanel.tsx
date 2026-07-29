// AIExplainPanel.tsx
// A slide-in panel that streams AI analysis for any case or entity.
// Two supervision features make this more than an "AI explains" panel:
//  1. Evidence citations — the analysis cites transaction IDs; each is a
//     clickable chip that highlights the row in the case's transaction table.
//  2. The decision footer — every analysis ends with a captured analyst
//     decision (agree / disagree / needs info), logged with a timestamp and
//     written back into the case notes. AI recommends; the human commits.

import { useEffect, useRef, useState } from "react";
import { useClaudeStream } from "../hooks/useClaudeStream";
import type { Case } from "../data/cases";
import type { Entity } from "../data/entities";
import { getTransactionsByCase } from "../data/transactions";
import { logDecision, getDecision, type DecisionVerdict } from "../data/decisions";

interface Props {
  open: boolean;
  onClose: () => void;
  subject: Case | Entity | null;
  type: "case" | "entity";
  onCite?: (txId: string) => void;      // highlight a cited transaction row
  onDecision?: () => void;              // let the parent refresh (e.g. notes list)
}

const CITE_RE = /(\[TX-\d{4}\])/g;

// Markdown-ish renderer: bold, bullets, numbered lines — plus [TX-xxxx]
// citations rendered as clickable evidence chips.
function RenderText({ text, onCite }: { text: string; onCite?: (id: string) => void }) {
  if (!text) return null;

  const renderInline = (line: string) => {
    // Split into citation and non-citation segments first,
    // then apply bold formatting inside the plain segments.
    return line.split(CITE_RE).map((seg, i) => {
      const m = seg.match(/^\[(TX-\d{4})\]$/);
      if (m) {
        const id = m[1];
        return (
          <button
            key={i}
            onClick={() => onCite?.(id)}
            title={`Show ${id} in the transaction table`}
            className="inline-flex items-center gap-1 mx-0.5 px-1.5 py-px rounded border border-blue-200 bg-blue-50 font-mono text-[11px] text-blue-600 hover:bg-blue-100 hover:border-blue-300 transition-colors align-baseline"
          >
            {id}
          </button>
        );
      }
      const parts = seg.split(/\*\*(.*?)\*\*/g);
      return parts.map((part, j) =>
        j % 2 === 1 ? <strong key={`${i}-${j}`} className="font-semibold text-gray-900">{part}</strong> : part
      );
    });
  };

  return (
    <div className="text-sm text-gray-700 leading-relaxed space-y-2">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-blue-400 mt-0.5 shrink-0">·</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\./.test(line)) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-blue-400 shrink-0 font-medium">{line.match(/^\d+/)?.[0]}.</span>
              <span>{renderInline(line.replace(/^\d+\.\s*/, ""))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function buildPrompt(subject: Case | Entity, type: "case" | "entity"): string {
  if (type === "case") {
    const c = subject as Case;
    // Feed the actual transactions so the model can reason over — and cite —
    // real evidence rather than metadata alone.
    const txs = getTransactionsByCase(c.id)
      .slice(0, 20)
      .map((t) =>
        `${t.id}: ${t.fromId} → ${t.toId}, ${t.amountUSD != null ? `$${t.amountUSD.toLocaleString()}` : `${t.amount} ${t.currency}`}, ${t.type}, ${t.timestamp}${t.flagged ? `, FLAGGED (${(t.flagReasons ?? []).join("; ")})` : ""}`
      )
      .join("\n");

    return `You are a senior AML compliance analyst. Analyze this investigation case and provide a structured risk assessment.

Case ID: ${c.id}
Title: ${c.title}
Priority: ${c.priority}
Status: ${c.status}
Risk Score: ${c.riskScore}/100
Description: ${c.description}
Flags triggered: ${c.flags.join(", ")}
Tags: ${c.tags.join(", ")}
${c.notes.length > 0 ? `Analyst notes: ${c.notes.map(n => n.text).join(" | ")}` : ""}

Transactions in this case:
${txs}

Provide:
1. What money laundering pattern this represents (if any)
2. The key red flags and why they matter
3. Specific recommended next actions for the analyst

When you reference a specific transaction, cite its ID in square brackets, e.g. [TX-0001], so the analyst can verify the evidence. Be concise, direct, and actionable. Use **bold** for key terms.`;
  }

  const e = subject as Entity;
  return `You are a senior AML compliance analyst. Analyze this entity profile and provide a risk assessment.

Entity ID: ${e.id}
Name: ${e.name}
Type: ${e.type}
Risk Level: ${e.riskLevel} (score: ${e.riskScore}/100)
Country: ${e.country ?? "Unknown"}
Verified: ${e.verified}
Tags: ${e.tags.join(", ")}
Linked entities: ${e.linkedIds.length} connections
${e.notes ? `Notes: ${e.notes}` : ""}

Provide:
1. Why this entity is high/low risk based on the profile
2. What the tags and connections suggest
3. Recommended due diligence actions

Be concise and direct. Use **bold** for key terms.`;
}

// ── The accountability handshake ─────────────────────────────────────
// AI output is a recommendation; this footer captures the human judgment.
function DecisionFooter({ subject, type, onDecision }: {
  subject: Case | Entity; type: "case" | "entity"; onDecision?: () => void;
}) {
  const [pending, setPending] = useState<DecisionVerdict | null>(null);
  const [reason, setReason] = useState("");
  const [logged, setLogged] = useState(() => getDecision(subject.id) ?? null);

  // Re-sync when the panel is reused for a different subject
  useEffect(() => {
    setPending(null);
    setReason("");
    setLogged(getDecision(subject.id) ?? null);
  }, [subject.id]);

  const submit = (verdict: DecisionVerdict) => {
    const needsReason = verdict !== "agree";
    if (needsReason && !reason.trim()) return;
    const d = logDecision({
      subjectId: subject.id,
      subjectType: type,
      verdict,
      reason: needsReason ? reason.trim() : undefined,
    });
    setLogged(d);
    setPending(null);
    setReason("");
    onDecision?.();
  };

  if (logged) {
    const label =
      logged.verdict === "agree" ? "Agreed with analysis"
      : logged.verdict === "disagree" ? "Disagreed with analysis"
      : "Requested more information";
    const tone =
      logged.verdict === "agree" ? "text-green-700 bg-green-50 border-green-200"
      : logged.verdict === "disagree" ? "text-red-700 bg-red-50 border-red-200"
      : "text-amber-700 bg-amber-50 border-amber-200";
    return (
      <div className={`pop-in rounded-lg border px-3 py-2.5 ${tone}`}>
        <p className="text-xs font-medium flex items-center gap-1.5">
          <span>✓</span> {label} · logged to case record
        </p>
        {logged.reason && <p className="text-[11px] mt-1 opacity-80">"{logged.reason}"</p>}
        <p className="text-[10px] mt-1 opacity-60">
          {new Date(logged.timestamp).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
        Analyst decision — required
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => submit("agree")}
          className="flex-1 text-xs font-medium py-1.5 rounded-lg border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
        >
          Agree
        </button>
        <button
          onClick={() => setPending("disagree")}
          className={`flex-1 text-xs font-medium py-1.5 rounded-lg border transition-colors ${pending === "disagree" ? "border-red-400 bg-red-50 text-red-700" : "border-red-200 bg-white text-red-600 hover:bg-red-50"}`}
        >
          Disagree
        </button>
        <button
          onClick={() => setPending("needs_info")}
          className={`flex-1 text-xs font-medium py-1.5 rounded-lg border transition-colors ${pending === "needs_info" ? "border-amber-400 bg-amber-50 text-amber-700" : "border-amber-200 bg-white text-amber-600 hover:bg-amber-50"}`}
        >
          Needs info
        </button>
      </div>
      {pending && (
        <div className="pop-in space-y-1.5">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={pending === "disagree" ? "Why do you disagree? (required — feeds review)" : "What's missing? (required)"}
            rows={2}
            className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-300 resize-none"
          />
          <button
            onClick={() => submit(pending)}
            disabled={!reason.trim()}
            className="w-full text-xs font-medium py-1.5 rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            Log decision
          </button>
        </div>
      )}
    </div>
  );
}

export default function AIExplainPanel({ open, onClose, subject, type, onCite, onDecision }: Props) {
  const { text, loading, error, run, reset } = useClaudeStream();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<Element | null>(null);
  const [decisionAnnounce, setDecisionAnnounce] = useState("");

  // Focus management: move focus into the dialog on open,
  // return it to the triggering element on close.
  useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement;
      // wait for the slide-in transition to start before focusing
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (triggerRef.current instanceof HTMLElement) {
      triggerRef.current.focus();
      triggerRef.current = null;
    }
  }, [open]);

  // When the panel opens with a subject, automatically start streaming
  useEffect(() => {
    if (open && subject) {
      setDecisionAnnounce("");
      reset();
      run(buildPrompt(subject, type));
    }
  }, [open, subject]);  // runs whenever open or subject changes

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const done = !!text && !loading && !error;
  const hasCitations = done && /\[TX-\d{4}\]/.test(text);

  return (
    <>
      {/* Backdrop — dark overlay behind the panel */}
      <div
        className={`fixed inset-0 bg-black/20 z-20 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      {/* Slide-in panel — translates from right edge */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI analysis"
        className={`fixed top-0 right-0 h-full w-[480px] bg-white shadow-2xl z-30 flex flex-col transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Status announcements for screen readers — streaming is silent otherwise */}
        <span aria-live="polite" className="sr-only">
          {loading ? "Analyzing…" : done ? (decisionAnnounce || "Analysis complete. Analyst decision required.") : ""}
        </span>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-blue-500 text-base">✦</span>
            <p className="text-sm font-medium text-gray-900">AI Analysis</p>
            {loading && (
              <span className="flex gap-0.5 ml-1">
                {[0,1,2].map((i) => (
                  <span
                    key={i}
                    className="w-1 h-1 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            )}
          </div>
          <button ref={closeBtnRef} onClick={onClose} aria-label="Close AI analysis" className="text-gray-400 hover:text-gray-600 text-lg leading-none rounded outline-none focus-visible:shadow-[0_0_0_2px_rgb(96,165,250)]">✕</button>
        </div>

        {/* Subject info */}
        {subject && (
          <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
              {type === "case" ? "Case" : "Entity"}
            </p>
            <p className="text-sm font-medium text-gray-800 mt-0.5">
              {"title" in subject ? subject.title : subject.name}
            </p>
            <p className="text-xs text-gray-400">{subject.id}</p>
          </div>
        )}

        {/* Streaming content */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {!text && loading && (
            <div className="space-y-2 animate-pulse">
              {[80,60,90,50,70].map((w, i) => (
                <div key={i} className="h-3 bg-gray-100 rounded" style={{ width: `${w}%` }} />
              ))}
            </div>
          )}

          {text && <RenderText text={text} onCite={onCite} />}

          {/* Cursor blinking while loading */}
          {loading && text && (
            <span className="inline-block w-0.5 h-4 bg-blue-400 animate-pulse ml-0.5 align-text-bottom" />
          )}

          {/* Evidence hint once complete, if the analysis contains citations */}
          {hasCitations && (
            <p className="fade-in-up mt-4 text-[11px] text-gray-400 border-t border-gray-100 pt-3">
              Click a transaction ID to verify the evidence in the table.
            </p>
          )}
        </div>

        {/* Decision footer — appears once the analysis completes */}
        {done && subject && (
          <div className="px-5 py-3 border-t border-gray-100 fade-in-up">
            <DecisionFooter subject={subject} type={type} onDecision={() => { setDecisionAnnounce("Decision logged to case record."); onDecision?.(); }} />
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
          <p className="text-[11px] text-gray-400">
            {import.meta.env.VITE_ANTHROPIC_API_KEY ? "Powered by Claude" : "Demo mode — simulated response"}
          </p>
          <button
            onClick={() => subject && run(buildPrompt(subject, type))}
            disabled={loading}
            className="text-xs text-blue-500 hover:text-blue-700 disabled:opacity-40"
          >
            Regenerate
          </button>
        </div>
      </div>
    </>
  );
}
