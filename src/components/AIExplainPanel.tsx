// AIExplainPanel.tsx
// A slide-in panel that streams AI analysis for any case or entity.
// New concept — conditional rendering with animation using Tailwind transitions.

import { useEffect } from "react";
import { useClaudeStream } from "../hooks/useClaudeStream";
import type { Case } from "../data/cases";
import type { Entity } from "../data/entities";

interface Props {
  open: boolean;
  onClose: () => void;
  subject: Case | Entity | null;
  type: "case" | "entity";
}

// Simple markdown-ish renderer — bolds **text** and renders bullet lists
function RenderText({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="text-sm text-gray-700 leading-relaxed space-y-2">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;

        // Bold **text**
        const parts = line.split(/\*\*(.*?)\*\*/g);
        const rendered = parts.map((part, j) =>
          j % 2 === 1 ? <strong key={j} className="font-semibold text-gray-900">{part}</strong> : part
        );

        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-blue-400 mt-0.5 shrink-0">·</span>
              <span>{rendered}</span>
            </div>
          );
        }
        if (/^\d+\./.test(line)) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-blue-400 shrink-0 font-medium">{line.match(/^\d+/)?.[0]}.</span>
              <span>{rendered.slice(1)}</span>
            </div>
          );
        }
        return <p key={i}>{rendered}</p>;
      })}
    </div>
  );
}

function buildPrompt(subject: Case | Entity, type: "case" | "entity"): string {
  if (type === "case") {
    const c = subject as Case;
    return `You are a senior AML compliance analyst. Analyze this investigation case and provide a structured risk assessment.

Case ID: ${c.id}
Title: ${c.title}
Priority: ${c.priority}
Status: ${c.status}
Risk Score: ${c.riskScore}/100
Description: ${c.description}
Flags triggered: ${c.flags.join(", ")}
Tags: ${c.tags.join(", ")}
Number of entities: ${c.entityIds.length}
Number of transactions: ${c.transactionIds.length}
${c.notes.length > 0 ? `Analyst notes: ${c.notes.map(n => n.text).join(" | ")}` : ""}

Provide:
1. What money laundering pattern this represents (if any)
2. The key red flags and why they matter
3. Specific recommended next actions for the analyst

Be concise, direct, and actionable. Use **bold** for key terms.`;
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

export default function AIExplainPanel({ open, onClose, subject, type }: Props) {
  const { text, loading, error, run, reset } = useClaudeStream();

  // When the panel opens with a subject, automatically start streaming
  useEffect(() => {
    if (open && subject) {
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

  return (
    <>
      {/* Backdrop — dark overlay behind the panel */}
      {/* opacity transition makes it fade in/out */}
      <div
        className={`fixed inset-0 bg-black/20 z-20 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      {/* Slide-in panel — translates from right edge */}
      <div
        className={`fixed top-0 right-0 h-full w-[480px] bg-white shadow-2xl z-30 flex flex-col transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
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
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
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

          {text && <RenderText text={text} />}

          {/* Cursor blinking while loading */}
          {loading && text && (
            <span className="inline-block w-0.5 h-4 bg-blue-400 animate-pulse ml-0.5 align-text-bottom" />
          )}
        </div>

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