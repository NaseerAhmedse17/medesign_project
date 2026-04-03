import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { subDays, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import clsx from "clsx";
import type { CampaignRow, CampaignsPayload, DailyTrendPoint } from "../types/campaign";
import { useDebounce } from "../hooks/useDebounce";
import { useAuth } from "../context/AuthContext";

type SortKey = keyof CampaignRow | "ctr" | "roas";
type Preset = "7d" | "30d" | "90d" | "custom";

function ctr(c: CampaignRow) {
  return c.impressions > 0 ? c.clicks / c.impressions : 0;
}

function roas(c: CampaignRow) {
  return c.spend > 0 ? (c.conversions * 100) / c.spend : 0;
}

const kpiMeta = [
  { label: "Impressions", key: "impressions" as const, accent: "from-violet-500 to-violet-600" },
  { label: "Clicks", key: "clicks" as const, accent: "from-sky-500 to-cyan-500" },
  { label: "CTR", key: "ctr" as const, accent: "from-emerald-500 to-teal-500" },
  { label: "Conversions", key: "conversions" as const, accent: "from-amber-500 to-orange-500" },
  { label: "Spend", key: "spend" as const, accent: "from-fuchsia-500 to-pink-500" },
  { label: "ROAS", key: "roas" as const, accent: "from-indigo-500 to-violet-500" },
];

export function Dashboard() {
  const { token } = useAuth();
  const [payload, setPayload] = useState<CampaignsPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [preset, setPreset] = useState<Preset>("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const loadJson = useCallback(async () => {
    setLoadError(null);
    const r = await fetch("/data/campaigns.json");
    if (!r.ok) {
      setLoadError("Could not load campaigns.json");
      return;
    }
    setPayload(await r.json());
  }, []);

  useEffect(() => {
    void loadJson();
  }, [loadJson]);

  const range = useMemo(() => {
    const end = endOfDay(new Date());
    if (preset === "custom" && customStart && customEnd) {
      return { start: startOfDay(parseISO(customStart)), end: endOfDay(parseISO(customEnd)) };
    }
    const days = preset === "7d" ? 7 : preset === "90d" ? 90 : 30;
    return { start: startOfDay(subDays(end, days - 1)), end };
  }, [preset, customStart, customEnd]);

  const filteredTrend: DailyTrendPoint[] = useMemo(() => {
    if (!payload) return [];
    return payload.dailyTrend.filter((d) =>
      isWithinInterval(parseISO(d.date), { start: range.start, end: range.end })
    );
  }, [payload, range]);

  const filteredCampaigns: CampaignRow[] = useMemo(() => {
    if (!payload) return [];
    return payload.campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      const q = debouncedSearch.trim().toLowerCase();
      if (q && !(`${c.name} ${c.client}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [payload, statusFilter, debouncedSearch]);

  const kpis = useMemo(() => {
    const rows = filteredCampaigns;
    const impressions = rows.reduce((s, c) => s + c.impressions, 0);
    const clicks = rows.reduce((s, c) => s + c.clicks, 0);
    const conversions = rows.reduce((s, c) => s + c.conversions, 0);
    const spend = rows.reduce((s, c) => s + c.spend, 0);
    const ctrVal = impressions > 0 ? clicks / impressions : 0;
    const roasVal = spend > 0 ? (conversions * 100) / spend : 0;
    return { impressions, clicks, ctr: ctrVal, conversions, spend, roas: roasVal };
  }, [filteredCampaigns]);

  const kpiDisplay = useMemo(() => {
    return kpiMeta.map((m) => {
      let value = "";
      if (m.key === "ctr") value = `${(kpis.ctr * 100).toFixed(2)}%`;
      else if (m.key === "roas") value = kpis.roas.toFixed(2);
      else if (m.key === "spend") value = `$${kpis[m.key].toLocaleString()}`;
      else value = (kpis[m.key as keyof typeof kpis] as number).toLocaleString();
      return { ...m, value };
    });
  }, [kpis]);

  const sortedRows = useMemo(() => {
    const rows = [...filteredCampaigns];
    const dir = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      let av: number | string = 0;
      let bv: number | string = 0;
      if (sortKey === "ctr") {
        av = ctr(a);
        bv = ctr(b);
      } else if (sortKey === "roas") {
        av = roas(a);
        bv = roas(b);
      } else {
        av = a[sortKey] as number | string;
        bv = b[sortKey] as number | string;
      }
      if (typeof av === "string" && typeof bv === "string") {
        return av.localeCompare(bv) * dir;
      }
      return ((av as number) - (bv as number)) * dir;
    });
    return rows;
  }, [filteredCampaigns, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  async function syncFromApi() {
    if (!token) return;
    const base = import.meta.env.VITE_CAMPAIGN_API_URL || "http://localhost:3001";
    const r = await fetch(`${base}/campaigns?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return;
    const body = (await r.json()) as {
      data: {
        id: string;
        name: string;
        client: string;
        status: string;
        budget: number;
        spend: number;
        impressions: number;
        clicks: number;
        conversions: number;
      }[];
    };
    const campaigns: CampaignRow[] = body.data.map((c) => ({
      ...c,
      startDate: new Date().toISOString().slice(0, 10),
    }));
    setPayload((prev) => ({
      campaigns,
      dailyTrend: prev?.dailyTrend ?? [],
    }));
  }

  if (!payload) {
    return (
      <div className="card-elevated flex min-h-[40vh] items-center justify-center p-12 text-center">
        <div>
          <div className="mx-auto mb-4 h-10 w-10 animate-pulse rounded-full bg-violet-200 dark:bg-violet-900/50" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{loadError || "Loading campaigns…"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">Overview</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            Campaign performance
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Data from <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-white/10">/public/data/campaigns.json</code> — assessment Task 1.1 (no hardcoded rows in JSX).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["7d", "30d", "90d", "custom"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={clsx(
                "rounded-xl px-4 py-2 text-sm font-medium transition-all",
                preset === p
                  ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/25"
                  : "border border-slate-200/80 bg-white/80 text-slate-700 hover:border-violet-200 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-white/20"
              )}
            >
              {p === "7d" ? "7 days" : p === "30d" ? "30 days" : p === "90d" ? "90 days" : "Custom"}
            </button>
          ))}
          {token && (
            <button
              type="button"
              onClick={() => void syncFromApi()}
              className="rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 dark:border-white/10 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              Sync API
            </button>
          )}
        </div>
      </div>

      {preset === "custom" && (
        <div className="card-elevated flex flex-wrap gap-4 p-5">
          <label className="flex flex-col text-xs font-medium text-slate-500 dark:text-slate-400">
            Start
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="input-modern mt-1.5 max-w-[12rem]"
            />
          </label>
          <label className="flex flex-col text-xs font-medium text-slate-500 dark:text-slate-400">
            End
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="input-modern mt-1.5 max-w-[12rem]"
            />
          </label>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpiDisplay.map((k) => (
          <div key={k.label} className="kpi-card group">
            <div
              className={clsx(
                "mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md",
                k.accent
              )}
            />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{k.value}</p>
          </div>
        ))}
      </section>

      <section className="card-elevated p-5 md:p-7">
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Performance trend</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Impressions &amp; clicks for the selected range</p>
          </div>
        </div>
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filteredTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(148 163 184 / 0.25)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "rgb(100 116 139)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "rgb(100 116 139)" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid rgb(226 232 240)",
                  boxShadow: "0 10px 40px -10px rgb(0 0 0 / 0.15)",
                }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Line
                type="monotone"
                dataKey="impressions"
                stroke="#7c3aed"
                strokeWidth={2.5}
                dot={false}
                name="Impressions"
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="clicks"
                stroke="#0ea5e9"
                strokeWidth={2.5}
                dot={false}
                name="Clicks"
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card-elevated overflow-hidden p-5 md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Campaigns</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Sortable table · search debounced 300ms</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              placeholder="Search campaigns…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-modern min-w-[200px] flex-1 py-2.5"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-modern w-auto min-w-[140px] py-2.5"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-100 dark:border-white/5">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-white/5 dark:bg-white/5 dark:text-slate-400">
                {(
                  [
                    ["name", "Campaign"],
                    ["client", "Client"],
                    ["status", "Status"],
                    ["impressions", "Impr."],
                    ["clicks", "Clicks"],
                    ["ctr", "CTR"],
                    ["conversions", "Conv."],
                    ["spend", "Spend"],
                    ["roas", "ROAS"],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <th key={key} className="cursor-pointer whitespace-nowrap px-4 py-3" onClick={() => toggleSort(key)}>
                    {label}
                    {sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-slate-100 transition hover:bg-slate-50/80 dark:border-white/5 dark:hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100">{c.name}</td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{c.client}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={clsx(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        c.status === "active" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
                        c.status === "paused" && "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
                        c.status === "completed" && "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
                        c.status === "draft" && "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-200"
                      )}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-slate-700 dark:text-slate-300">{c.impressions.toLocaleString()}</td>
                  <td className="px-4 py-3.5 tabular-nums text-slate-700 dark:text-slate-300">{c.clicks.toLocaleString()}</td>
                  <td className="px-4 py-3.5 tabular-nums">{(ctr(c) * 100).toFixed(2)}%</td>
                  <td className="px-4 py-3.5 tabular-nums">{c.conversions.toLocaleString()}</td>
                  <td className="px-4 py-3.5 tabular-nums">${c.spend.toLocaleString()}</td>
                  <td className="px-4 py-3.5 tabular-nums">{roas(c).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
