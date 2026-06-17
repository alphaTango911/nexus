// entities.ts
// Intentionally messy: inconsistent country codes, missing fields,
// mixed name formats, duplicate-ish entries, typos in tags — real-world data.

export type EntityType = "individual" | "company" | "shell" | "bank" | "unknown";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface Entity {
  id: string;
  name: string;
  type: EntityType;
  riskLevel: RiskLevel;
  riskScore: number; // 0–100
  linkedIds: string[]; // IDs of related entities
  country?: string; // ISO 3166-1 alpha-2 — sometimes missing or malformed
  registrationNumber?: string;
  tags: string[];
  address?: string;
  dob?: string; // individuals only — mixed formats: YYYY-MM-DD vs DD/MM/YYYY
  incorporatedAt?: string;
  notes?: string; // raw analyst notes, unstructured
  lastSeenAt: string; // ISO timestamp
  verified: boolean;
}

export const entities: Entity[] = [
  {
    id: "ENT-001",
    name: "Arjun Mehra",
    type: "individual",
    riskLevel: "high",
    riskScore: 78,
    linkedIds: ["ENT-005", "ENT-009", "ENT-014"],
    country: "IN",
    tags: ["pep", "high-volume", "cross-border"],
    address: "14B, Juhu Scheme, Mumbai, Maharashtra",
    dob: "1974-03-22",
    notes: "Multiple inbound wires from UAE in Q3. Flagged by rule R-204.",
    lastSeenAt: "2024-11-18T09:42:00Z",
    verified: true,
  },
  {
    id: "ENT-002",
    name: "VOLTEX TRADING LLC",
    type: "company",
    riskLevel: "critical",
    riskScore: 94,
    linkedIds: ["ENT-007", "ENT-011", "ENT-003"],
    country: "AE",
    registrationNumber: "AE-DXB-2021-884432",
    tags: ["shell-suspected", "high-volume", "sanctioned-region"],
    address: "Office 407, Deira Tower, Dubai, UAE",
    incorporatedAt: "2021-02-14",
    notes: "No clear business activity. Receives large round-number transfers.",
    lastSeenAt: "2024-11-20T14:05:00Z",
    verified: false,
  },
  {
    id: "ENT-003",
    name: "Sofia Reyes-Montoya",
    type: "individual",
    riskLevel: "medium",
    riskScore: 51,
    linkedIds: ["ENT-002", "ENT-006"],
    country: "MX",
    tags: ["cross-border", "cash-intensive"],
    address: "Calle 5 de Mayo 118, Col. Centro, CDMX",
    dob: "12/07/1989", // dirty: DD/MM/YYYY format
    lastSeenAt: "2024-10-30T11:17:00Z",
    verified: true,
  },
  {
    id: "ENT-004",
    name: "Priya K.", // dirty: name truncated, no last name
    type: "individual",
    riskLevel: "low",
    riskScore: 18,
    linkedIds: ["ENT-008"],
    country: "SG",
    tags: ["retail"],
    dob: "1995-08-10",
    lastSeenAt: "2024-09-15T08:00:00Z",
    verified: false, // not yet verified despite low risk
  },
  {
    id: "ENT-005",
    name: "Meridian Capital Partners",
    type: "shell",
    riskLevel: "critical",
    riskScore: 97,
    linkedIds: ["ENT-001", "ENT-002", "ENT-012", "ENT-016"],
    country: "KY", // Cayman Islands
    registrationNumber: "KY-2019-00443",
    tags: ["shell", "layering-suspected", "offshore", "high-volume"],
    incorporatedAt: "2019-07-01",
    notes:
      "Registered agent only. No employees on record. Funds flow in from IN, out to AE.",
    lastSeenAt: "2024-11-21T00:00:00Z",
    verified: false,
  },
  {
    id: "ENT-006",
    name: "Banco Nacional de Comercio (Branch)",
    type: "bank",
    riskLevel: "low",
    riskScore: 12,
    linkedIds: ["ENT-003"],
    country: "MX",
    tags: ["correspondent-bank"],
    lastSeenAt: "2024-11-01T00:00:00Z",
    verified: true,
  },
  {
    id: "ENT-007",
    name: "Yusuf Al-Rashidi",
    type: "individual",
    riskLevel: "high",
    riskScore: 81,
    linkedIds: ["ENT-002", "ENT-013", "ENT-018"],
    country: "AE",
    tags: ["pep", "sanctioned-region", "cash-intensive"],
    dob: "1968-11-04",
    address: "Villa 22, Al Barsha 1, Dubai",
    notes: "Politically exposed — former ministry official. Active since 2022.",
    lastSeenAt: "2024-11-19T17:30:00Z",
    verified: true,
  },
  {
    id: "ENT-008",
    name: "Lim Wei Technologies Pte Ltd",
    type: "company",
    riskLevel: "low",
    riskScore: 22,
    linkedIds: ["ENT-004", "ENT-017"],
    country: "SG",
    registrationNumber: "SG-T21LL1234A",
    tags: ["tech", "retail"],
    incorporatedAt: "2021-05-20",
    lastSeenAt: "2024-10-10T12:00:00Z",
    verified: true,
  },
  {
    id: "ENT-009",
    name: "ARJUN MEHRA", // dirty: duplicate of ENT-001, all caps, slightly different record
    type: "individual",
    riskLevel: "high",
    riskScore: 75,
    linkedIds: ["ENT-001", "ENT-005"],
    country: "IN",
    tags: ["pep", "duplicate-suspected"],
    dob: "22-03-1974", // dirty: DD-MM-YYYY
    notes: "May be same person as ENT-001. Created by different onboarding branch.",
    lastSeenAt: "2024-08-03T10:10:00Z",
    verified: false,
  },
  {
    id: "ENT-010",
    name: "Helios Import & Export GmbH",
    type: "company",
    riskLevel: "medium",
    riskScore: 47,
    linkedIds: ["ENT-015", "ENT-019"],
    country: "DE",
    registrationNumber: "HRB 220445 B",
    tags: ["trade-finance", "cross-border"],
    incorporatedAt: "2017-03-10",
    lastSeenAt: "2024-11-05T09:00:00Z",
    verified: true,
  },
  {
    id: "ENT-011",
    name: "Crystal Bay Holdings",
    type: "shell",
    riskLevel: "critical",
    riskScore: 91,
    linkedIds: ["ENT-002", "ENT-005", "ENT-020"],
    country: "VG", // British Virgin Islands — dirty: sometimes listed as "BVI"
    registrationNumber: "BVI-2020-112983",
    tags: ["shell", "offshore", "layering-suspected", "round-tripping"],
    incorporatedAt: "2020-01-15",
    notes: "Receives and re-sends funds same day. No invoice records found.",
    lastSeenAt: "2024-11-22T03:00:00Z",
    verified: false,
  },
  {
    id: "ENT-012",
    name: "Nalini Subramaniam",
    type: "individual",
    riskLevel: "medium",
    riskScore: 56,
    linkedIds: ["ENT-005", "ENT-014"],
    country: "IN",
    tags: ["high-volume", "cross-border"],
    dob: "1981-06-28",
    address: "22 Anna Salai, Chennai 600002",
    lastSeenAt: "2024-10-22T14:45:00Z",
    verified: true,
  },
  {
    id: "ENT-013",
    name: "Gulf Star Investments W.L.L.",
    type: "company",
    riskLevel: "high",
    riskScore: 73,
    linkedIds: ["ENT-007", "ENT-011"],
    country: "BH",
    registrationNumber: "BH-CR-2018-77234",
    tags: ["investment", "sanctioned-region", "high-volume"],
    incorporatedAt: "2018-09-01",
    lastSeenAt: "2024-11-10T08:20:00Z",
    verified: false,
  },
  {
    id: "ENT-014",
    name: "Ravi Shankar Iyer",
    type: "individual",
    riskLevel: "medium",
    riskScore: 43,
    linkedIds: ["ENT-001", "ENT-012"],
    country: "IN",
    tags: ["cross-border", "trade-finance"],
    dob: "1977-09-14",
    address: "Plot 7, Koramangala 4th Block, Bengaluru",
    lastSeenAt: "2024-10-18T16:00:00Z",
    verified: true,
  },
  {
    id: "ENT-015",
    name: "Nordic Freight Solutions AS",
    type: "company",
    riskLevel: "low",
    riskScore: 9,
    linkedIds: ["ENT-010"],
    country: "NO",
    registrationNumber: "NO-987654321",
    tags: ["logistics", "trade-finance"],
    incorporatedAt: "2013-06-15",
    lastSeenAt: "2024-09-30T11:00:00Z",
    verified: true,
  },
  {
    id: "ENT-016",
    name: "Meridian Capital Prtnrs", // dirty: typo/abbreviation of ENT-005
    type: "shell",
    riskLevel: "critical",
    riskScore: 95,
    linkedIds: ["ENT-005", "ENT-020"],
    country: "KY",
    tags: ["shell", "offshore", "duplicate-suspected"],
    notes: "Possibly same entity as ENT-005 — name discrepancy in wire instructions.",
    lastSeenAt: "2024-11-20T22:00:00Z",
    verified: false,
  },
  {
    id: "ENT-017",
    name: "Tan Boon Huat",
    type: "individual",
    riskLevel: "low",
    riskScore: 14,
    linkedIds: ["ENT-008"],
    country: "SG",
    tags: ["retail"],
    dob: "1990-02-17",
    lastSeenAt: "2024-08-20T09:30:00Z",
    verified: true,
  },
  {
    id: "ENT-018",
    name: "Al Faris Real Estate LLC",
    type: "company",
    riskLevel: "high",
    riskScore: 69,
    linkedIds: ["ENT-007", "ENT-002"],
    country: "AE",
    registrationNumber: "AE-DXB-2016-221198",
    tags: ["real-estate", "cash-intensive", "sanctioned-region"],
    incorporatedAt: "2016-04-20",
    notes: "Real estate used as layering vehicle. Linked to ENT-007.",
    lastSeenAt: "2024-11-15T13:00:00Z",
    verified: true,
  },
  {
    id: "ENT-019",
    name: "Helios Import Export", // dirty: same company as ENT-010 without "GmbH" and "&"
    type: "company",
    riskLevel: "medium",
    riskScore: 50,
    linkedIds: ["ENT-010", "ENT-015"],
    country: "DE",
    tags: ["trade-finance", "duplicate-suspected"],
    notes: "Appears to be same legal entity as ENT-010. Name mismatch in SWIFT messages.",
    lastSeenAt: "2024-10-28T10:00:00Z",
    verified: false,
  },
  {
    id: "ENT-020",
    name: "Unknown Beneficiary", // dirty: genuinely unknown, placeholder
    type: "unknown",
    riskLevel: "critical",
    riskScore: 99,
    linkedIds: ["ENT-011", "ENT-016"],
    country: undefined, // missing
    tags: ["unidentified", "layering-suspected", "no-kyc"],
    notes: "Beneficiary on 3 wires. No KYC data. No address. Flagged for immediate review.",
    lastSeenAt: "2024-11-23T01:00:00Z",
    verified: false,
  },
];

export const getEntityById = (id: string): Entity | undefined =>
  entities.find((e) => e.id === id);

export const getLinkedEntities = (id: string): Entity[] => {
  const entity = getEntityById(id);
  if (!entity) return [];
  return entity.linkedIds
    .map((lid) => getEntityById(lid))
    .filter(Boolean) as Entity[];
};

export const riskLevelOrder: Record<RiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};