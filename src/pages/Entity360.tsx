import { useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

import { entities, getEntityById, getLinkedEntities, type Entity } from "../data/entities";
import { getTransactionsByEntity } from "../data/transactions";
import { getCasesByEntity } from "../data/cases";

function fmtUSD(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function riskColors(level: Entity["riskLevel"]) {
  return {
    critical: { bg: "bg-red-50",    text: "text-red-600",    border: "border-red-200",    dot: "bg-red-500"    },
    high:     { bg: "bg-orange-50", text: "text-orange-600", border: "border-orange-200", dot: "bg-orange-500" },
    medium:   { bg: "bg-yellow-50", text: "text-yellow-700", border: "border-yellow-200", dot: "bg-yellow-400" },
    low:      { bg: "bg-green-50",  text: "text-green-700",  border: "border-green-200",  dot: "bg-green-500"  },
  }[level];
}

function KpiCard({ label, value, sub, highlight }: {
  label: string; value: string | number; sub?: string; highlight?: string;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4">
      <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-xl font-semibold ${highlight ?? "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function EntityPicker() {
  const navigate = useNavigate();
  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-2xl font-semibold text-gray-900 mb-1">Entity 360</h1>
      <p className="text-gray-400 text-sm mb-6">Select an entity to view its full profile</p>
      <div className="grid grid-cols-2 gap-3">
        {entities.map((e) => {
          const c = riskColors(e.riskLevel);
          return (
            <button
              key={e.id}
              onClick={() => navigate(`/entity/${e.id}`)}
              className={`text-left p-4 rounded-xl border ${c.border} ${c.bg} hover:opacity-80 transition-opacity`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-500 uppercase">{e.type}</span>
                <span className={`text-xs font-semibold ${c.text}`}>Risk {e.riskScore}</span>
              </div>
              <p className="text-sm font-medium text-gray-900 leading-tight">{e.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">{e.id} · {e.country ?? "Unknown"}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Entity360() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // ALL hooks must be called before any early returns — React rule
  const entity     = id ? getEntityById(id) : undefined;
  const linkedEnts = useMemo(() => entity ? getLinkedEntities(entity.id) : [], [entity]);
  const txs        = useMemo(() => entity ? getTransactionsByEntity(entity.id) : [], [entity]);
  const relCases   = useMemo(() => entity ? getCasesByEntity(entity.id) : [], [entity]);

  const monthlyVolume = useMemo(() => {
    const byMonth: Record<string, number> = {};
    txs.forEach((tx) => {
      const raw = tx.timestamp;
      if (!raw || raw.length < 7) return;
      const month = raw.slice(0, 7);
      byMonth[month] = (byMonth[month] ?? 0) + (tx.amountUSD ?? tx.amount);
    });
    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, total]) => ({
        name: new Date(month + "-01").toLocaleDateString("en-GB", { month: "short" }),
        total,
        flagged: txs
          .filter((t) => t.flagged && t.timestamp.startsWith(month))
          .reduce((s, t) => s + (t.amountUSD ?? t.amount), 0),
      }));
  }, [txs]);

  const riskTrend = useMemo(() => {
    const base = entity?.riskScore ?? 50;
    return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"].map((m, i) => ({
      name: m,
      score: Math.min(100, Math.round(base * (0.5 + (i / 20)) + (i % 3 - 1))),
    }));
  }, [entity?.riskScore]);

  // Early returns AFTER all hooks
  if (!id) return <EntityPicker />;
  if (!entity) {
    return (
      <div className="p-8">
        <p className="text-gray-500">Entity not found.</p>
        <Link to="/entity" className="text-blue-500 text-sm mt-2 inline-block">← All entities</Link>
      </div>
    );
  }

  const colors     = riskColors(entity.riskLevel);
  const totalVol   = txs.reduce((s, t) => s + (t.amountUSD ?? 0), 0);
  const flaggedTxs = txs.filter((t) => t.flagged);

  return (
    <div className="p-6 max-w-7xl">

      <button onClick={() => navigate("/entity")} className="text-xs text-gray-400 hover:text-gray-600 mb-4 flex items-center gap-1">
        ← All entities
      </button>

      {/* Entity hero */}
      <div className={`rounded-xl border p-5 mb-5 ${colors.border} ${colors.bg}`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{entity.type}</span>
              <span className="text-xs text-gray-400">·</span>
              <span className="text-xs text-gray-500">{entity.id}</span>
              {!entity.verified && (
                <span className="text-[10px] bg-amber-100 text-amber-600 px-1.5 py-0.5 rounded font-medium">Unverified</span>
              )}
            </div>
            <h1 className="text-xl font-semibold text-gray-900">{entity.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {entity.country ?? "Unknown country"}
              {entity.address && ` · ${entity.address}`}
            </p>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {entity.tags.map((t) => (
                <span key={t} className="text-[10px] bg-white/70 text-gray-600 px-2 py-0.5 rounded border border-gray-200">{t}</span>
              ))}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Risk score</p>
            <p className={`text-4xl font-bold ${colors.text}`}>{entity.riskScore}</p>
            <p className={`text-sm font-medium capitalize ${colors.text}`}>{entity.riskLevel} risk</p>
          </div>
        </div>
        {entity.notes && (
          <div className="mt-4 pt-4 border-t border-white/50">
            <p className="text-xs text-gray-500 font-medium mb-1">Analyst notes</p>
            <p className="text-sm text-gray-700">{entity.notes}</p>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        <KpiCard label="Total volume (USD)"   value={fmtUSD(totalVol)}     sub={`${txs.length} transactions`} />
        <KpiCard label="Flagged transactions" value={flaggedTxs.length}    sub={`of ${txs.length} total`} highlight={flaggedTxs.length > 0 ? "text-red-600" : undefined} />
        <KpiCard label="Linked entities"      value={linkedEnts.length}    sub="direct connections" />
        <KpiCard label="Active cases"         value={relCases.length}      sub="investigations" highlight={relCases.length > 0 ? "text-amber-600" : undefined} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Transaction volume by month (USD)</p>
          </div>
          <div className="p-4">
            {monthlyVolume.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-sm text-gray-400">No transaction data</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={monthlyVolume} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => fmtUSD(Number(v))} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={50} />
                  <Tooltip formatter={(value) => [fmtUSD(Number(value)), "Volume"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                  <Bar dataKey="total"   fill="#bfdbfe" radius={[3,3,0,0]} />
                  <Bar dataKey="flagged" fill="#fca5a5" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="px-4 pb-3 flex gap-4">
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-blue-200"/><span className="text-xs text-gray-400">Total</span></div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-red-300"/><span className="text-xs text-gray-400">Flagged</span></div>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Risk score trend (simulated)</p>
          </div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={riskTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={30} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke={entity.riskScore >= 75 ? "#ef4444" : entity.riskScore >= 50 ? "#f59e0b" : "#22c55e"}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Linked entities + cases */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Linked entities · {linkedEnts.length}</p>
          </div>
          <div className="divide-y divide-gray-50">
            {linkedEnts.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-400 text-center">No linked entities</p>
            ) : linkedEnts.map((e) => {
              const ec = riskColors(e.riskLevel);
              return (
                <button key={e.id} onClick={() => navigate(`/entity/${e.id}`)} className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{e.name}</p>
                    <p className="text-xs text-gray-400">{e.id} · {e.type} · {e.country ?? "—"}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ec.bg} ${ec.text}`}>{e.riskScore}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Active cases · {relCases.length}</p>
          </div>
          <div className="divide-y divide-gray-50">
            {relCases.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-400 text-center">No active cases</p>
            ) : relCases.map((c) => (
              <button key={c.id} onClick={() => navigate(`/case/${c.id}`)} className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-800 leading-tight">{c.title}</p>
                  <span className="text-xs font-semibold text-red-500 ml-2 shrink-0">{c.riskScore}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{c.id} · {c.status.replace("_", " ")}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Recent transactions · {txs.length}</p>
          <p className="text-[11px] text-gray-400">{flaggedTxs.length} flagged</p>
        </div>
        <div className="grid grid-cols-[80px_1fr_1fr_110px_80px_90px] bg-gray-50 border-b border-gray-100">
          {["TX ID","From","To","Amount","Date","Status"].map((h) => (
            <div key={h} className="px-3 py-2 text-[10px] font-medium text-gray-400 uppercase tracking-wider">{h}</div>
          ))}
        </div>
        {txs.slice(0, 15).map((tx) => (
          <div key={tx.id} className={`grid grid-cols-[80px_1fr_1fr_110px_80px_90px] border-b border-gray-50 items-center text-xs ${tx.flagged ? "bg-red-50/20" : ""}`}>
            <div className="px-3 py-2.5 font-mono text-gray-400 text-[10px]">{tx.id}</div>
            <div className="px-3 py-2.5 text-gray-600 truncate">{getEntityById(tx.fromId)?.name ?? tx.fromId}</div>
            <div className="px-3 py-2.5 text-gray-600 truncate">{getEntityById(tx.toId)?.name ?? tx.toId}</div>
            <div className="px-3 py-2.5 font-medium text-gray-900">{tx.amountUSD != null ? fmtUSD(tx.amountUSD) : `${tx.amount} ${tx.currency}`}</div>
            <div className="px-3 py-2.5 text-gray-400">{new Date(tx.timestamp).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</div>
            <div className="px-3 py-2.5">
              {tx.flagged
                ? <span className="text-[10px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded font-medium">⚑ Flagged</span>
                : <span className="text-[10px] text-gray-400">Clear</span>}
            </div>
          </div>
        ))}
        {txs.length > 15 && (
          <div className="px-4 py-3 text-xs text-gray-400 text-center">Showing 15 of {txs.length} transactions</div>
        )}
      </div>

    </div>
  );
}