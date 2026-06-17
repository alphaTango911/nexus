// useClaudeStream.ts
// A custom React hook that calls the Claude API and streams the response.
//
// New concept — custom hooks:
// A hook is just a function that starts with "use" and can call other hooks
// inside it. We extract this logic into its own file so any page can use it
// without copy-pasting the fetch code.

import { useState, useCallback } from "react";

interface UseClaudeStreamResult {
  text: string;
  loading: boolean;
  error: string | null;
  run: (prompt: string) => Promise<void>;
  reset: () => void;
}

export function useClaudeStream(): UseClaudeStreamResult {
  const [text, setText]       = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const reset = useCallback(() => {
    setText("");
    setError(null);
    setLoading(false);
  }, []);

  const run = useCallback(async (prompt: string) => {
    setText("");
    setError(null);
    setLoading(true);

    try {
      const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

      if (!apiKey) {
        // Graceful fallback — simulate streaming with mock text
        const mock = getMockResponse(prompt);
        for (let i = 0; i < mock.length; i++) {
          await new Promise((r) => setTimeout(r, 12));
          setText(mock.slice(0, i + 1));
        }
        setLoading(false);
        return;
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 600,
          stream: true,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!response.ok) throw new Error(`API error ${response.status}`);
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "content_block_delta" && json.delta?.text) {
              accumulated += json.delta.text;
              setText(accumulated);
            }
          } catch {
            // skip malformed chunks
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  return { text, loading, error, run, reset };
}

function getMockResponse(prompt: string): string {
  if (prompt.includes("CASE-001") || prompt.includes("Mehra")) {
    return `**Risk Assessment: High Confidence Layering Pattern**

This case exhibits a classic three-stage money laundering pattern:

**Stage 1 — Placement:** Arjun Mehra introduced $1M into the financial system via two wire transfers to Meridian Capital Partners (Cayman Islands) within 48 hours. The split across two transactions ($490K and $510K) is deliberate structuring to avoid a single large-amount flag.

**Stage 2 — Layering:** Meridian Capital immediately forwarded $980K to Voltex Trading LLC in Dubai — a company with no verifiable business activity. This offshore hop breaks the audit trail.

**Stage 3 — Integration:** Funds reaching Voltex are at risk of integration into real estate or trade finance, obscuring their origin permanently.

**Key red flags:**
- Rapid succession transfers (48-hour window)
- Offshore shell with no employees or business activity
- Immediate forwarding of near-total received amount
- Probable duplicate entity (ENT-001 / ENT-009)

**Recommendation:** File SAR immediately. Freeze outbound wires from ENT-005. Request correspondent bank records for the Sep 2–6 window.`;
  }

  if (prompt.includes("crypto") || prompt.includes("CASE-005")) {
    return `**Risk Assessment: Critical — Crypto Layering**

This case represents one of the highest-risk patterns in the dataset.

**Pattern identified:** Stablecoin-to-Bitcoin conversion via unidentified wallet — a classic technique to obscure the origin of funds using the pseudonymity of cryptocurrency.

**Timeline:**
- 00:01 — $1.5M USDT sent from Crystal Bay Holdings to Unknown Beneficiary
- 02:14 — $1.49M returned as BTC to Meridian Capital Partners

The 2-hour turnaround and near-identical amounts confirm this is not a coincidence. The wallet address (0x7f3a...c91b) has been traced to a non-custodial mixer, making ultimate beneficiary identification extremely difficult without specialist chain analysis.

**Recommendation:** Emergency SAR already filed. Engage Chainalysis or Elliptic for blockchain forensics. Freeze all Crystal Bay accounts immediately.`;
  }

  if (prompt.includes("ENT-") || prompt.includes("entity")) {
    return `**Entity Risk Analysis**

This entity exhibits multiple characteristics consistent with a high-risk financial profile used for layering.

**Structural concerns:** Offshore registration with minimal disclosure requirements, no verifiable employees or business activity, and registration agent as sole point of contact — all hallmarks of a shell entity.

**Network risk:** Direct connections to other critical-risk nodes significantly elevate the overall network risk score. The entity sits at a central position in the transaction flow, suggesting it may be deliberately used as a pass-through vehicle.

**Transaction pattern:** Round-number transfers, same-day forwarding of near-total received amounts, and late-night transaction timing are all inconsistent with legitimate commerce.

**Recommendation:** Enhanced due diligence required. Restrict new transactions pending review and consider filing a Suspicious Activity Report.`;
  }

  return `**AI Analysis Summary**

Based on the transaction data, entity relationships, and timing patterns in this case, several indicators of suspicious activity have been identified.

The fund flows are inconsistent with declared business purposes. The network of connected entities shows layering characteristics — funds moving through multiple jurisdictions and entity types before reaching an unknown final destination.

**Priority actions:**
1. Request source-of-funds documentation from the primary entity
2. Review correspondent bank records for the flagged transaction window
3. Cross-reference all entities against current sanctions lists and PEP databases
4. Escalate to senior compliance review given the risk score

**Conclusion:** High risk. Immediate review recommended before any further transactions are processed.`;
}