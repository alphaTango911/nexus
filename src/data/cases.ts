// cases.ts
// Intentionally messy: inconsistent status values from different ingestion systems,
// missing assignees, duplicate alert references, stale cases, mixed date formats.

export type CaseStatus =
  | "open"
  | "under_review"
  | "escalated"
  | "closed_sars" // closed with Suspicious Activity Report filed
  | "closed_no_action"
  | "pending_info";

export type CasePriority = "low" | "medium" | "high" | "critical";

export type CaseSource =
  | "rule_engine"
  | "ml_model"
  | "manual"
  | "external_tip"
  | "unknown";

export interface AnalystNote {
  authorId: string; // e.g. "analyst_02" — no real user system
  text: string;
  timestamp: string;
}

export interface Case {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: CasePriority;
  riskScore: number; // 0–100, AI-computed
  entityIds: string[];
  transactionIds: string[];
  flags: string[]; // rule/model triggers
  source: CaseSource;
  assignedTo?: string; // analyst ID — sometimes missing
  createdAt: string;
  updatedAt: string;
  dueBy?: string; // regulatory deadline — sometimes missing
  notes: AnalystNote[];
  alertIds?: string[]; // upstream alert system IDs — sometimes duplicated or malformed
  relatedCaseIds?: string[];
  aiSummary?: string; // pre-generated AI summary — sometimes stale
  tags: string[];
}

export const cases: Case[] = [
  {
    id: "CASE-001",
    title: "Mehra — Offshore Layering via Meridian Capital",
    description:
      "Arjun Mehra (ENT-001) made two large wire transfers totalling ~$1M to Meridian Capital Partners (ENT-005, Cayman Islands) within 48 hours. Funds were immediately forwarded to Voltex Trading LLC in Dubai. Pattern consistent with placement-layering. Possible PEP involvement.",
    status: "escalated",
    priority: "critical",
    riskScore: 92,
    entityIds: ["ENT-001", "ENT-005", "ENT-002", "ENT-012", "ENT-014"],
    transactionIds: ["TX-0001", "TX-0002", "TX-0003", "TX-0022", "TX-0023", "TX-0026", "TX-0040", "TX-0046", "TX-0051"],
    flags: ["R-204", "R-115", "ML-HIGH-CONF", "OFFSHORE-DEST", "RAPID-SUCCESSION"],
    source: "ml_model",
    assignedTo: "analyst_03",
    createdAt: "2024-09-06T09:00:00Z",
    updatedAt: "2024-11-20T11:30:00Z",
    dueBy: "2024-12-01T00:00:00Z",
    notes: [
      {
        authorId: "analyst_03",
        text: "Confirmed Meridian is a registered agent only — no business activity found via OSINT. Escalating to senior review.",
        timestamp: "2024-09-10T14:00:00Z",
      },
      {
        authorId: "analyst_01",
        text: "Cross-referenced with CASE-004. Mehra has a probable duplicate entity (ENT-009). Merging investigation.",
        timestamp: "2024-10-05T10:00:00Z",
      },
    ],
    alertIds: ["ALT-20240906-881", "ALT-20240906-882", "ALT-ML-1042"],
    relatedCaseIds: ["CASE-004", "CASE-003"],
    aiSummary:
      "High confidence layering pattern. Mehra → offshore shell → UAE company. Recommend SAR filing.",
    tags: ["layering", "offshore", "pep-adjacent", "swift"],
  },
  {
    id: "CASE-002",
    title: "Reyes-Montoya — Structuring Below Threshold",
    description:
      "Sofia Reyes-Montoya (ENT-003) made 4 cash deposits across 12 days, each just under the $10,000 reporting threshold. Classic structuring pattern. Linked to Banco Nacional de Comercio (ENT-006).",
    status: "under_review",
    priority: "high",
    riskScore: 74,
    entityIds: ["ENT-003", "ENT-006"],
    transactionIds: ["TX-0006", "TX-0007", "TX-0008", "TX-0009"],
    flags: ["R-310-STRUCTURING", "CASH-PATTERN", "BELOW-THRESHOLD-REPEAT"],
    source: "rule_engine",
    assignedTo: "analyst_02",
    createdAt: "2024-10-12T08:00:00Z",
    updatedAt: "2024-11-01T09:15:00Z",
    dueBy: "2024-11-30T00:00:00Z",
    notes: [
      {
        authorId: "analyst_02",
        text: "TX-0009 is in MXN — low USD equivalent caused it to slip through rules. Adding to pattern manually.",
        timestamp: "2024-10-15T11:00:00Z",
      },
    ],
    alertIds: ["ALT-20241012-004", "ALT-20241012-005", "ALT-20241012-005"], // dirty: duplicate alert ID
    aiSummary: "Structuring pattern confirmed across 4 transactions. Threshold-avoidance behaviour.",
    tags: ["structuring", "cash", "threshold-avoidance", "ach"],
  },
  {
    id: "CASE-003",
    title: "Voltex Trading — AE Shell Company Nexus",
    description:
      "Voltex Trading LLC (ENT-002) is receiving large inbound wires from multiple unrelated sources and re-routing funds to Gulf Star Investments and Crystal Bay Holdings. No discernible legitimate business purpose. Real estate linkage via Al Faris (ENT-018).",
    status: "escalated",
    priority: "critical",
    riskScore: 96,
    entityIds: ["ENT-002", "ENT-007", "ENT-013", "ENT-018", "ENT-011"],
    transactionIds: ["TX-0003", "TX-0005", "TX-0024", "TX-0025", "TX-0037", "TX-0038", "TX-0041", "TX-0042", "TX-0053", "TX-0054"],
    flags: ["ML-HIGH-CONF", "SHELL-NETWORK", "SANCTIONED-REGION", "PEP-LINKED", "REAL-ESTATE"],
    source: "ml_model",
    assignedTo: "analyst_01",
    createdAt: "2024-10-08T10:00:00Z",
    updatedAt: "2024-11-22T08:00:00Z",
    dueBy: "2024-11-28T00:00:00Z",
    notes: [
      {
        authorId: "analyst_01",
        text: "Voltex has no website, no employees on LinkedIn, no export/import records. Purely a money pipe.",
        timestamp: "2024-10-12T10:00:00Z",
      },
      {
        authorId: "analyst_04",
        text: "TX-0053 was rejected by correspondent bank first attempt. Retried next day (TX-0054) and cleared. Correspondent bank should be notified.",
        timestamp: "2024-11-05T14:00:00Z",
      },
      {
        authorId: "analyst_01",
        text: "SAR draft in progress. Waiting for legal sign-off.",
        timestamp: "2024-11-20T09:30:00Z",
      },
    ],
    alertIds: ["ALT-ML-2201", "ALT-20241008-018", "ALT-20241008-019"],
    relatedCaseIds: ["CASE-001", "CASE-006", "CASE-007"],
    aiSummary:
      "Voltex is central node in a multi-entity layering network. SAR recommended. Cross-border real estate and crypto exposure.",
    tags: ["shell", "layering", "real-estate", "uae", "network-center"],
  },
  {
    id: "CASE-004",
    title: "Duplicate Entity — Mehra ENT-001 vs ENT-009",
    description:
      "Two entity records appear to represent the same individual: ENT-001 (Arjun Mehra) and ENT-009 (ARJUN MEHRA). Different DOB formats, different onboarding branch, different risk scores. Transactions exist on both. Requires data deduplication and merged investigation.",
    status: "pending_info",
    priority: "medium",
    riskScore: 61,
    entityIds: ["ENT-001", "ENT-009"],
    transactionIds: ["TX-0019", "TX-0027", "TX-0055"],
    flags: ["DUPLICATE-ENTITY-SUSPECTED", "DATA-QUALITY", "R-DEDUP-01"],
    source: "rule_engine",
    assignedTo: undefined, // dirty: no assignee
    createdAt: "2024-08-05T08:00:00Z",
    updatedAt: "2024-10-06T15:00:00Z",
    dueBy: undefined, // dirty: no deadline set
    notes: [
      {
        authorId: "analyst_02",
        text: "DOB formats differ but map to same date (22 March 1974). High confidence same person.",
        timestamp: "2024-08-10T11:00:00Z",
      },
    ],
    alertIds: ["ALT-DEDUP-001"],
    relatedCaseIds: ["CASE-001"],
    aiSummary: undefined, // dirty: no AI summary generated yet
    tags: ["data-quality", "duplicate", "entity-resolution"],
  },
  {
    id: "CASE-005",
    title: "Crystal Bay — Crypto Layering via Unknown Beneficiary",
    description:
      "Crystal Bay Holdings (ENT-011) sent $1.5M in USDT to Unknown Beneficiary (ENT-020) at midnight. Funds returned as BTC conversion to Meridian Capital within 2 hours. Textbook crypto layering — placement via stablecoin, integration via Bitcoin.",
    status: "escalated",
    priority: "critical",
    riskScore: 99,
    entityIds: ["ENT-011", "ENT-020", "ENT-005"],
    transactionIds: ["TX-0010", "TX-0011"],
    flags: ["CRYPTO-LAYERING", "MIDNIGHT-TX", "LARGE-AMOUNT", "UNIDENTIFIED-BENEFICIARY", "ML-HIGH-CONF"],
    source: "ml_model",
    assignedTo: "analyst_03",
    createdAt: "2024-11-01T06:00:00Z",
    updatedAt: "2024-11-22T10:00:00Z",
    dueBy: "2024-11-25T00:00:00Z",
    notes: [
      {
        authorId: "analyst_03",
        text: "Wallet 0x7f3a...c91b traced to a non-custodial mixer. Cannot identify ultimate beneficiary without chain analysis tool.",
        timestamp: "2024-11-02T09:00:00Z",
      },
      {
        authorId: "analyst_03",
        text: "Requesting Chainalysis trace. Filed emergency SAR.",
        timestamp: "2024-11-03T14:00:00Z",
      },
    ],
    alertIds: ["ALT-CRYPTO-0441", "ALT-ML-3301"],
    relatedCaseIds: ["CASE-006", "CASE-008"],
    aiSummary: "Critical crypto layering case. Midnight USDT → BTC conversion via unknown wallet. SAR filed.",
    tags: ["crypto", "layering", "midnight", "usdt", "btc", "mixer-suspected"],
  },
  {
    id: "CASE-006",
    title: "Meridian / Crystal Bay — Round-Trip Scheme",
    description:
      "Funds appear to cycle between Meridian Capital Partners (ENT-005), Crystal Bay Holdings (ENT-011), and Meridian Capital Prtnrs (ENT-016 — possible duplicate). $3M round-trip completed within 24 hours. Two of these entities may be the same legal entity with name discrepancy.",
    status: "under_review",
    priority: "critical",
    riskScore: 93,
    entityIds: ["ENT-005", "ENT-011", "ENT-016"],
    transactionIds: ["TX-0012", "TX-0013", "TX-0014", "TX-0042", "TX-0043", "TX-0044", "TX-0045"],
    flags: ["ROUND-TRIP", "SAME-DAY-LAYERING", "RELATED-ENTITIES", "OFFSHORE", "LARGE-AMOUNT"],
    source: "ml_model",
    assignedTo: "analyst_04",
    createdAt: "2024-10-16T08:00:00Z",
    updatedAt: "2024-11-21T14:00:00Z",
    dueBy: "2024-11-29T00:00:00Z",
    notes: [
      {
        authorId: "analyst_04",
        text: "ENT-005 and ENT-016 share same KY registration address. Likely same entity with name variation in SWIFT messages.",
        timestamp: "2024-10-20T10:00:00Z",
      },
    ],
    alertIds: ["ALT-20241016-077", "ALT-ML-2202", "ALT-20241016-077"], // dirty: duplicate
    relatedCaseIds: ["CASE-003", "CASE-005"],
    aiSummary: "Round-trip layering between 2-3 related offshore shells. Entity deduplication needed.",
    tags: ["round-trip", "offshore", "cayman", "bvi", "shell-network"],
  },
  {
    id: "CASE-007",
    title: "Al-Rashidi PEP — Real Estate Layering Network",
    description:
      "Yusuf Al-Rashidi (ENT-007, PEP) is moving large sums through Gulf Star Investments (ENT-013) and Al Faris Real Estate (ENT-018). Real estate used as a layering vehicle. $750K dividend paid from Gulf Star to Al-Rashidi, immediately reinvested in property.",
    status: "under_review",
    priority: "high",
    riskScore: 84,
    entityIds: ["ENT-007", "ENT-013", "ENT-018", "ENT-002"],
    transactionIds: ["TX-0005", "TX-0020", "TX-0021", "TX-0024", "TX-0036", "TX-0037", "TX-0047", "TX-0058", "TX-0059"],
    flags: ["PEP-INVOLVED", "REAL-ESTATE-LAYERING", "SANCTIONED-REGION", "LARGE-AMOUNT"],
    source: "manual",
    assignedTo: "analyst_01",
    createdAt: "2024-11-09T10:00:00Z",
    updatedAt: "2024-11-22T09:00:00Z",
    dueBy: "2024-12-05T00:00:00Z",
    notes: [
      {
        authorId: "analyst_01",
        text: "Al-Rashidi was deputy minister of infrastructure 2015–2021. Classic PEP real estate laundering pattern.",
        timestamp: "2024-11-10T11:00:00Z",
      },
    ],
    alertIds: ["ALT-PEP-0091", "ALT-20241109-033"],
    relatedCaseIds: ["CASE-003"],
    aiSummary: "PEP-linked real estate layering. Al-Rashidi → Gulf Star → Al Faris → Voltex. High risk.",
    tags: ["pep", "real-estate", "uae", "bahrain", "layering"],
  },
  {
    id: "CASE-008",
    title: "Unknown Beneficiary ENT-020 — Unidentified Node",
    description:
      "ENT-020 ('Unknown Beneficiary') appears as counterparty on 5 flagged transactions totalling >$3.8M. No KYC data, no address, no country. Possibly a synthetic identity or nominee. All transactions late-night or early-morning.",
    status: "open",
    priority: "critical",
    riskScore: 99,
    entityIds: ["ENT-020", "ENT-011", "ENT-005", "ENT-016"],
    transactionIds: ["TX-0004", "TX-0010", "TX-0030", "TX-0044", "TX-0056", "TX-0057", "TX-0059", "TX-0060"],
    flags: ["UNIDENTIFIED-ENTITY", "NO-KYC", "LARGE-AMOUNT", "MIDNIGHT-TX", "ML-HIGH-CONF"],
    source: "ml_model",
    assignedTo: undefined, // dirty: critical case with no assignee
    createdAt: "2024-11-22T06:00:00Z",
    updatedAt: "2024-11-23T02:00:00Z",
    dueBy: "2024-11-24T00:00:00Z", // urgent
    notes: [],
    alertIds: ["ALT-ML-4401", "ALT-ML-4402"],
    relatedCaseIds: ["CASE-005", "CASE-006", "CASE-009"],
    aiSummary:
      "ENT-020 is an unresolved black hole in the network. Cannot file SAR without identification. Freeze recommended pending investigation.",
    tags: ["unidentified", "no-kyc", "critical", "network-node", "freeze-recommended"],
  },
  {
    id: "CASE-009",
    title: "Late-Night Wire Cluster — Nov 22–23",
    description:
      "Three large SWIFT wires totalling ~$1.85M were initiated between 23:55 and 04:00 on Nov 22–23. All involve ENT-020 (unknown beneficiary) and offshore shells. Possible automated wire scheme or coordinated network activity.",
    status: "open",
    priority: "critical",
    riskScore: 97,
    entityIds: ["ENT-020", "ENT-011", "ENT-016"],
    transactionIds: ["TX-0030", "TX-0056", "TX-0057", "TX-0060"],
    flags: ["MIDNIGHT-TX", "COORDINATED-ACTIVITY", "LARGE-AMOUNT", "AUTOMATED-SUSPECTED"],
    source: "rule_engine",
    assignedTo: "analyst_03",
    createdAt: "2024-11-23T05:00:00Z",
    updatedAt: "2024-11-23T05:30:00Z",
    dueBy: "2024-11-23T17:00:00Z", // same-day deadline
    notes: [
      {
        authorId: "analyst_03",
        text: "Just opened. Reviewing now. TX-0057 still pending — need to block if possible.",
        timestamp: "2024-11-23T05:30:00Z",
      },
    ],
    alertIds: ["ALT-RULE-MIDNIGHT-2024-001"],
    relatedCaseIds: ["CASE-005", "CASE-006", "CASE-008"],
    aiSummary: "Time-clustered wires — likely coordinated. Recommend immediate transaction block on pending TX-0057.",
    tags: ["midnight", "coordinated", "urgent", "block-recommended"],
  },
  {
    id: "CASE-010",
    title: "Gulf Star → Al Faris Real Estate Cross-Investment",
    description:
      "Gulf Star Investments (ENT-013) sent $450K to Al Faris Real Estate (ENT-018). Both entities are linked to Al-Rashidi (PEP). Possible circular investment to inflate asset values.",
    status: "open",
    priority: "high",
    riskScore: 76,
    entityIds: ["ENT-013", "ENT-018", "ENT-007"],
    transactionIds: ["TX-0058"],
    flags: ["REAL-ESTATE", "PEP-ADJACENT", "RELATED-ENTITIES", "CIRCULAR-INVESTMENT-SUSPECTED"],
    source: "rule_engine",
    assignedTo: "analyst_02",
    createdAt: "2024-11-17T09:00:00Z",
    updatedAt: "2024-11-17T09:00:00Z",
    dueBy: "2024-12-10T00:00:00Z",
    notes: [],
    alertIds: ["ALT-20241117-055"],
    relatedCaseIds: ["CASE-007"],
    aiSummary: undefined, // dirty: no summary generated
    tags: ["real-estate", "pep", "circular", "bahrain", "uae"],
  },
  {
    id: "CASE-011",
    title: "Helios Import Export — Possible Duplicate Entity",
    description:
      "Two entity records — Helios Import & Export GmbH (ENT-010) and Helios Import Export (ENT-019) — appear to be the same company. Name discrepancy found in SWIFT messages. Invoice INV H-2024-1122 was paid and immediately refunded same-day between these entities.",
    status: "pending_info",
    priority: "low",
    riskScore: 28,
    entityIds: ["ENT-010", "ENT-019", "ENT-015"],
    transactionIds: ["TX-0017", "TX-0018", "TX-0028", "TX-0029", "TX-0048", "TX-0049"],
    flags: ["DUPLICATE-ENTITY-SUSPECTED", "IMMEDIATE-REVERSAL", "DATA-QUALITY"],
    source: "rule_engine",
    assignedTo: "analyst_02",
    createdAt: "2024-11-05T10:00:00Z",
    updatedAt: "2024-11-07T11:00:00Z",
    dueBy: undefined, // dirty: no deadline
    notes: [
      {
        authorId: "analyst_02",
        text: "German commercial register shows only one entity matching this address. ENT-019 is likely data entry error during onboarding. Low risk but needs cleanup.",
        timestamp: "2024-11-07T11:00:00Z",
      },
    ],
    alertIds: ["ALT-DEDUP-002", "ALT-20241105-011"],
    relatedCaseIds: [],
    aiSummary: "Likely data quality issue rather than financial crime. Recommend entity merge and close.",
    tags: ["data-quality", "duplicate", "germany", "trade-finance"],
  },
  {
    id: "CASE-012",
    title: "Stale — Lim Wei Technologies Routine Review",
    description:
      "Annual review of Lim Wei Technologies (ENT-008). Low risk, clean transaction history, verified KYC. No concerns identified. Case opened as part of periodic CDD refresh cycle.",
    status: "closed_no_action",
    priority: "low",
    riskScore: 11,
    entityIds: ["ENT-008", "ENT-004", "ENT-017"],
    transactionIds: ["TX-0015", "TX-0016", "TX-0031", "TX-0032", "TX-0033", "TX-0050"],
    flags: [],
    source: "manual",
    assignedTo: "analyst_02",
    createdAt: "2024-09-01T09:00:00Z",
    updatedAt: "2024-10-01T09:00:00Z", // dirty: stale, not updated in months
    dueBy: "2024-10-01T00:00:00Z",
    notes: [
      {
        authorId: "analyst_02",
        text: "CDD complete. No concerns. Recommending close.",
        timestamp: "2024-10-01T09:00:00Z",
      },
    ],
    alertIds: [],
    relatedCaseIds: [],
    aiSummary: "Low risk entity. No suspicious activity. Routine CDD closure.",
    tags: ["cdd", "periodic-review", "low-risk", "singapore", "closed"],
  },
];

export const getCaseById = (id: string): Case | undefined =>
  cases.find((c) => c.id === id);

export const getOpenCases = (): Case[] =>
  cases.filter((c) => c.status !== "closed_no_action" && c.status !== "closed_sars");

export const getCasesByEntity = (entityId: string): Case[] =>
  cases.filter((c) => c.entityIds.includes(entityId));

export const getCasesByPriority = (priority: CasePriority): Case[] =>
  cases.filter((c) => c.priority === priority);

export const priorityOrder: Record<CasePriority, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

export const statusLabel: Record<CaseStatus, string> = {
  open: "Open",
  under_review: "Under Review",
  escalated: "Escalated",
  closed_sars: "Closed — SAR Filed",
  closed_no_action: "Closed — No Action",
  pending_info: "Pending Info",
};