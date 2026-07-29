// InvestigationInbox.tsx

import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { cases, type Case, type CasePriority, type CaseStatus, statusLabel } from "../data/cases";

function priorityClass(p: CasePriority): string {
  return {
    critical: "bg-red-50 text-red-600",
    high:     "bg-orange-50 text-orange-600",
    medium:   "bg-yellow-50 text-yellow-700",
    low:      "bg-green-50 text-green-700",
  }[p];
}

function statusClass(s: CaseStatus): string {
  return {
    open:              "bg-blue-50 text-blue-600",
    under_review:      "bg-sky-50 text-sky-600",
    escalated:         "bg-purple-50 text-purple-600",
    closed_sars:       "bg-gray-100 text-gray-500",
    closed_no_action:  "bg-gray-100 text-gray-400",
    pending_info:      "bg-slate-50 text-slate-500",
  }[s];
}

function scoreColor(n: number): string {
  if (n >= 75) return "bg-red-500";
  if (n >= 50) return "bg-amber-400";
  return "bg-green-400";
}

function fmtDate(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function StatCard({ value, label, highlight = "" }: {
  value: number;
  label: string;
  highlight?: string;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4">
      <div className={`text-2xl font-semibold ${highlight || "text-gray-900"}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}

export default function InvestigationInbox() {
  const navigate = useNavigate();

  const [search, setSearch]               = useState("");
  const [priorityFilter, setPriorityFilter] = useState<CasePriority | "all">("all");
  const [statusFilter, setStatusFilter]   = useState<CaseStatus | "all">("all");
  const [sortBy, setSortBy]               = useState<"riskScore" | "createdAt" | "dueBy">("riskScore");

  const filteredCases = useMemo(() => {
    return cases
      .filter((c) => {
        if (!search) return true;
        return (
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.id.toLowerCase().includes(search.toLowerCase())
        );
      })
      .filter((c) => priorityFilter === "all" || c.priority === priorityFilter)
      .filter((c) => statusFilter === "all" || c.status === statusFilter)
      .sort((a, b) => {
        if (sortBy === "riskScore") return b.riskScore - a.riskScore;
        if (sortBy === "createdAt") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sortBy === "dueBy") {
          if (!a.dueBy) return 1;
          if (!b.dueBy) return -1;
          return new Date(a.dueBy).getTime() - new Date(b.dueBy).getTime();
        }
        return 0;
      });
  }, [search, priorityFilter, statusFilter, sortBy]);

  const stats = useMemo(() => ({
    critical:   cases.filter((c) => c.priority === "critical").length,
    escalated:  cases.filter((c) => c.status === "escalated").length,
    total:      cases.length,
    unassigned: cases.filter((c) => !c.assignedTo).length,
  }), []);

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Investigation Inbox</h1>
        <p className="text-gray-400 text-sm mt-1">{cases.length} cases · real-time risk intelligence</p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard value={stats.critical}   label="Critical"    highlight="text-red-600" />
        <StatCard value={stats.escalated}  label="Escalated"   highlight="text-purple-600" />
        <StatCard value={stats.total}      label="Total cases" />
        <StatCard value={stats.unassigned} label="Unassigned"  highlight="text-amber-600" />
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-100">
          <input
            type="text"
            placeholder="Search cases or IDs..."
            aria-label="Search cases"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 outline-none focus:border-blue-300"
          />
          <select aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as CasePriority | "all")} className="text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 outline-none">
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as CaseStatus | "all")} className="text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 outline-none">
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="under_review">Under review</option>
            <option value="escalated">Escalated</option>
            <option value="pending_info">Pending info</option>
            <option value="closed_no_action">Closed</option>
          </select>
          <select aria-label="Sort cases" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 outline-none">
            <option value="riskScore">Sort: Risk score</option>
            <option value="createdAt">Sort: Newest</option>
            <option value="dueBy">Sort: Due date</option>
          </select>
          <span className="text-xs text-gray-400 whitespace-nowrap">{filteredCases.length} of {cases.length}</span>
          {/* Screen-reader announcement — filters and sorting rerender the list
              silently otherwise (the classic dense-table failure). */}
          <span aria-live="polite" className="sr-only">
            {filteredCases.length} cases shown, sorted by {sortBy === "riskScore" ? "risk score" : sortBy === "createdAt" ? "newest" : "due date"}
          </span>
        </div>

        <div className="grid grid-cols-[2fr_90px_120px_130px_100px_80px] bg-gray-50 border-b border-gray-100">
          {["Case", "Priority", "Status", "Risk score", "Assigned", "Due"].map((h) => (
            <div key={h} className="px-4 py-2.5 text-[11px] font-medium text-gray-400 uppercase tracking-wider">{h}</div>
          ))}
        </div>

        {filteredCases.length === 0 ? (
          <div className="text-center py-16 text-sm text-gray-400">No cases match your filters</div>
        ) : (
          filteredCases.map((c: Case, i: number) => (
            <div
              key={c.id}
              role="link"
              tabIndex={0}
              aria-label={`Open case ${c.id}: ${c.title}, priority ${c.priority}, risk score ${c.riskScore}`}
              onClick={() => navigate(`/case/${c.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(`/case/${c.id}`);
                }
              }}
              style={{ animationDelay: `${Math.min(i * 35, 380)}ms` }}
              className="fade-in-up grid grid-cols-[2fr_90px_120px_130px_100px_80px] border-b border-gray-50 hover:bg-blue-50/40 cursor-pointer transition-colors items-center outline-none focus-visible:bg-blue-50/60 focus-visible:shadow-[inset_0_0_0_2px_rgb(96,165,250)]"
            >
              <div className="px-4 py-3">
                <div className="text-sm font-medium text-gray-900 leading-tight">{c.title}</div>
                <div className="text-xs text-gray-400 mt-0.5">{c.id} · {c.transactionIds.length} transactions</div>
                {c.flags.length > 0 && (
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {c.flags.slice(0, 3).map((f) => (
                      <span key={f} className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{f}</span>
                    ))}
                    {c.flags.length > 3 && <span className="text-[10px] text-gray-400">+{c.flags.length - 3} more</span>}
                  </div>
                )}
              </div>
              <div className="px-4 py-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${priorityClass(c.priority)}`}>{c.priority}</span>
              </div>
              <div className="px-4 py-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusClass(c.status)}`}>{statusLabel[c.status]}</span>
              </div>
              <div className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${scoreColor(c.riskScore)}`} style={{ width: `${c.riskScore}%` }} />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{c.riskScore}</span>
                </div>
              </div>
              <div className="px-4 py-3 text-xs text-gray-500">
                {c.assignedTo ? c.assignedTo.replace("analyst_", "Analyst ") : <span className="text-red-400 font-medium">Unassigned</span>}
              </div>
              <div className="px-4 py-3 text-xs text-gray-400">{fmtDate(c.dueBy)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}