// InvestigationDetail.tsx

import { useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import type { Node, Edge, NodeTypes } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { getCaseById, type Case, statusLabel } from "../data/cases";
import { getEntityById, type Entity } from "../data/entities";
import { getTransactionsByCase } from "../data/transactions";
import AIExplainPanel from "../components/AIExplainPanel";

// ─── helpers ───────────────────────────────────────────────────────────────

function fmtUSD(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function riskColor(level: Entity["riskLevel"]) {
  return {
    critical: { bg: "#fef2f2", border: "#fca5a5", text: "#dc2626" },
    high:     { bg: "#fff7ed", border: "#fdba74", text: "#ea580c" },
    medium:   { bg: "#fefce8", border: "#fde047", text: "#ca8a04" },
    low:      { bg: "#f0fdf4", border: "#86efac", text: "#16a34a" },
  }[level];
}

function priorityBadge(p: Case["priority"]) {
  const cls = {
    critical: "bg-red-50 text-red-600",
    high:     "bg-orange-50 text-orange-600",
    medium:   "bg-yellow-50 text-yellow-700",
    low:      "bg-green-50 text-green-700",
  }[p];
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${cls}`}>{p}</span>;
}

function statusBadge(s: Case["status"]) {
  const cls = {
    open:             "bg-blue-50 text-blue-600",
    under_review:     "bg-sky-50 text-sky-600",
    escalated:        "bg-purple-50 text-purple-600",
    closed_sars:      "bg-gray-100 text-gray-500",
    closed_no_action: "bg-gray-100 text-gray-400",
    pending_info:     "bg-slate-50 text-slate-500",
  }[s];
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{statusLabel[s]}</span>;
}

// ─── custom React Flow node ─────────────────────────────────────────────────
function EntityNode({ data }: { data: { entity: Entity } }) {
  const { entity } = data;
  const colors = riskColor(entity.riskLevel);

  return (
    <>
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div
        style={{
          background: colors.bg,
          border: `1.5px solid ${colors.border}`,
          borderRadius: 10,
          padding: "8px 12px",
          minWidth: 130,
          maxWidth: 180,
          cursor: "pointer",
        }}
      >
        {/* Entity type label */}
        <div style={{ fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: colors.text, marginBottom: 3 }}>
          {entity.type}
        </div>
        {/* Entity name */}
        <div style={{ fontSize: 12, fontWeight: 600, color: "#1a1a1a", lineHeight: 1.3 }}>
          {entity.name}
        </div>
        {/* Country + risk score */}
        <div style={{ fontSize: 10, color: "#6b7280", marginTop: 4, display: "flex", justifyContent: "space-between" }}>
          <span>{entity.country ?? "—"}</span>
          <span style={{ fontWeight: 600, color: colors.text }}>Risk {entity.riskScore}</span>
        </div>
        {/* Tags */}
        {entity.tags.slice(0, 2).map((t) => (
          <span key={t} style={{ fontSize: 9, background: "#f1f5f9", color: "#64748b", padding: "1px 5px", borderRadius: 3, marginTop: 4, marginRight: 3, display: "inline-block" }}>
            {t}
          </span>
        ))}
      </div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </>
  );
}

// Register our custom node type so React Flow knows to use it
const nodeTypes: NodeTypes = { entityNode: EntityNode };

// ─── build graph nodes + edges from entity IDs ──────────────────────────────
// This converts our flat entity data into the shape React Flow needs.
function buildGraph(entityIds: string[]) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const seen = new Set<string>();

  // Layout: arrange nodes in a rough circle / rows
  const positions = [
    { x: 50,  y: 150 }, { x: 280, y: 50  }, { x: 280, y: 150 },
    { x: 280, y: 250 }, { x: 510, y: 100 }, { x: 510, y: 200 },
    { x: 50,  y: 280 }, { x: 510, y: 300 },
  ];

  entityIds.forEach((id, i) => {
    const entity = getEntityById(id);
    if (!entity || seen.has(id)) return;
    seen.add(id);

    nodes.push({
      id,
      type: "entityNode",
      position: positions[i] ?? { x: 100 + (i % 4) * 200, y: 100 + Math.floor(i / 4) * 150 },
      data: { entity },
    });

    // For each linked entity that is also in this case, draw an edge
    entity.linkedIds.forEach((linkedId) => {
      if (entityIds.includes(linkedId)) {
        const edgeId = [id, linkedId].sort().join("--");
        // Avoid duplicate edges (A→B and B→A would both draw)
        if (!edges.find((e) => e.id === edgeId)) {
          edges.push({
            id: edgeId,
            source: id,
            target: linkedId,
            style: { stroke: "#cbd5e1", strokeWidth: 1.5 },
            animated: true, // dashes animate along the edge
          });
        }
      }
    });
  });

  return { nodes, edges };
}

// ─── main component ─────────────────────────────────────────────────────────
export default function InvestigationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
const [aiOpen, setAiOpen] = useState(false);
  // Evidence citation → highlight the cited transaction row for a moment
  const [citedTx, setCitedTx] = useState<string | null>(null);
  // Bumped when the analyst logs a decision, so the notes list re-renders
  const [, setNotesVersion] = useState(0);

  const [citeAnnounce, setCiteAnnounce] = useState("");

  const handleCite = (txId: string) => {
    setCitedTx(null); // restart the animation even for the same row
    requestAnimationFrame(() => {
      setCitedTx(txId);
      const row = document.getElementById(`tx-row-${txId}`);
      row?.scrollIntoView({ behavior: "smooth", block: "center" });
      // Move real focus to the row so screen-reader position follows the
      // evidence — a visual highlight alone is invisible to non-sighted users.
      (row as HTMLElement | null)?.focus({ preventScroll: true });
      setCiteAnnounce(`Transaction ${txId} highlighted in the table.`);
    });
    window.setTimeout(() => setCitedTx((cur) => (cur === txId ? null : cur)), 2000);
  };

  // Look up the case from our data file
  const caseData = id ? getCaseById(id) : undefined;

  // Get all transactions that belong to this case
  const txs = useMemo(
    () => (caseData ? getTransactionsByCase(caseData.id) : []),
    [caseData]
  );

  // Build the React Flow graph
  const { nodes, edges } = useMemo(
    () => (caseData ? buildGraph(caseData.entityIds) : { nodes: [], edges: [] }),
    [caseData]
  );

  // If no case found (bad URL), show an error
  if (!caseData) {
    return (
      <div className="p-8">
        <p className="text-gray-500">Case not found.</p>
        <Link to="/" className="text-blue-500 text-sm mt-2 inline-block">← Back to inbox</Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl">

      {/* ── Back link + header ── */}
      <button onClick={() => navigate("/")} className="text-xs text-gray-400 hover:text-gray-600 mb-4 flex items-center gap-1">
        ← Back to inbox
      </button>

      <div className="flex items-start justify-between mb-5 gap-4">
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">{caseData.id}</p>
          <h1 className="text-xl font-semibold text-gray-900 leading-tight">{caseData.title}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {priorityBadge(caseData.priority)}
            {statusBadge(caseData.status)}
            <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
              Risk {caseData.riskScore}/100
            </span>
            <span className="text-xs text-gray-400">
              {caseData.assignedTo
                ? `Assigned to ${caseData.assignedTo.replace("analyst_", "Analyst ")}`
                : <span className="text-red-400">Unassigned</span>}
            </span>
          </div>
        </div>
        {/* AI explain button — toggles the AI panel */}
      <button
        onClick={() => setAiOpen(true)} 
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors whitespace-nowrap"
        >
       ✦ Explain with AI
      </button>
     </div>

      {/* ── AI panel (shown/hidden by state) ── */}
      <AIExplainPanel
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        subject={caseData}
        type="case"
        onCite={handleCite}
        onDecision={() => setNotesVersion((v) => v + 1)}
        />

      {/* ── Two column layout: graph + description ── */}
      <div className="grid grid-cols-2 gap-4 mb-4">

        {/* Entity graph */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Entity relationship graph</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Drag to explore · scroll to zoom</p>
          </div>
          {/* ReactFlow needs an explicit height */}
          <div style={{ height: 300 }}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#f1f5f9" gap={16} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </div>

        {/* Case description + flags */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Case description</p>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-600 leading-relaxed">{caseData.description}</p>
          </div>
          <div className="px-4 pb-4 flex flex-wrap gap-1.5">
            {caseData.flags.map((f) => (
              <span key={f} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-medium">
                {f}
              </span>
            ))}
          </div>
          {/* Meta info */}
          <div className="px-4 pb-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Source</p>
              <p className="text-xs text-gray-700 font-medium capitalize">{caseData.source.replace("_", " ")}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Created</p>
              <p className="text-xs text-gray-700 font-medium">{fmtDate(caseData.createdAt)}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Due by</p>
              <p className="text-xs text-gray-700 font-medium">{caseData.dueBy ? fmtDate(caseData.dueBy) : "—"}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Related cases</p>
              <div className="flex flex-wrap gap-1">
                {caseData.relatedCaseIds?.length
                  ? caseData.relatedCaseIds.map((rid) => (
                      <button key={rid} onClick={() => navigate(`/case/${rid}`)} className="text-[10px] text-blue-500 hover:underline">
                        {rid}
                      </button>
                    ))
                  : <span className="text-xs text-gray-400">—</span>
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Transactions table ── */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Transactions · {txs.length} records
            <span aria-live="polite" className="sr-only">{citeAnnounce}</span>
          </p>
          <p className="text-[11px] text-gray-400">
            {txs.filter((t) => t.flagged).length} flagged
          </p>
        </div>
        {/* Header */}
        <div className="grid grid-cols-[90px_1fr_1fr_110px_90px_80px] bg-gray-50 border-b border-gray-100">
          {["TX ID", "From", "To", "Amount", "Date", "Status"].map((h) => (
            <div key={h} className="px-3 py-2 text-[10px] font-medium text-gray-400 uppercase tracking-wider">{h}</div>
          ))}
        </div>
        {txs.map((tx, i) => {
          const from = getEntityById(tx.fromId);
          const to   = getEntityById(tx.toId);
          return (
            <div
              key={tx.id}
              id={`tx-row-${tx.id}`}
              tabIndex={-1}
              style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}
              className={`fade-in-up grid grid-cols-[90px_1fr_1fr_110px_90px_80px] border-b border-gray-50 items-center text-xs transition-colors ${tx.flagged ? "bg-red-50/30" : ""} ${citedTx === tx.id ? "cite-highlight" : ""}`}
            >
              <div className="px-3 py-2.5 font-mono text-gray-500">{tx.id}</div>
              <div className="px-3 py-2.5 text-gray-700 truncate">{from?.name ?? tx.fromId}</div>
              <div className="px-3 py-2.5 text-gray-700 truncate">{to?.name ?? tx.toId}</div>
              <div className="px-3 py-2.5 font-medium text-gray-900">
                {tx.amountUSD != null ? fmtUSD(tx.amountUSD) : `${tx.amount} ${tx.currency}`}
              </div>
              <div className="px-3 py-2.5 text-gray-400">
                {new Date(tx.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </div>
              <div className="px-3 py-2.5">
                {tx.flagged
                  ? <span className="text-[10px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded font-medium">⚑ Flagged</span>
                  : <span className="text-[10px] text-gray-400">Clear</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Analyst notes ── */}
      {caseData.notes.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Analyst notes · {caseData.notes.length}</p>
          </div>
          {caseData.notes.map((note, i) => (
            <div key={i} className="px-4 py-3 border-b border-gray-50 last:border-b-0">
              <p className="text-[11px] text-gray-400 mb-1">
                {note.authorId.replace("analyst_", "Analyst ")} · {fmtDate(note.timestamp)}
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">{note.text}</p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}