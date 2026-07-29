// decisions.ts
// In-memory analyst decision log — the "accountability handshake."
// Every AI analysis ends with a human decision that is captured, timestamped,
// and (for cases) written back into the case's analyst notes. In production
// this would be an immutable, server-side audit record; in this demo it lives
// for the session, which is enough to demonstrate the interaction contract.

import { cases } from "./cases";

export type DecisionVerdict = "agree" | "disagree" | "needs_info";

export interface AnalystDecision {
  subjectId: string;            // case or entity ID
  subjectType: "case" | "entity";
  verdict: DecisionVerdict;
  reason?: string;              // required for disagree / needs_info
  timestamp: string;
}

const decisionLog: AnalystDecision[] = [];

export function logDecision(d: Omit<AnalystDecision, "timestamp">): AnalystDecision {
  const decision: AnalystDecision = { ...d, timestamp: new Date().toISOString() };
  decisionLog.push(decision);

  // Write the decision back into the case's notes so it appears in the
  // case record — the analyst's judgment becomes part of the audit trail.
  if (d.subjectType === "case") {
    const c = cases.find((x) => x.id === d.subjectId);
    if (c) {
      const label =
        d.verdict === "agree" ? "AGREED with AI analysis"
        : d.verdict === "disagree" ? "DISAGREED with AI analysis"
        : "Requested more information on AI analysis";
      c.notes.push({
        authorId: "analyst_you",
        text: `[AI review] ${label}${d.reason ? ` — ${d.reason}` : ""}`,
        timestamp: decision.timestamp,
      });
    }
  }
  return decision;
}

export function getDecision(subjectId: string): AnalystDecision | undefined {
  // Latest decision wins if re-reviewed after regeneration
  return [...decisionLog].reverse().find((d) => d.subjectId === subjectId);
}
