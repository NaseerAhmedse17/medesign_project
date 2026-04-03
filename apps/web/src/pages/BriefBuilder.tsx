import clsx from "clsx";
import { useState } from "react";
import { jsPDF } from "jspdf";
import { useAuth } from "../context/AuthContext";

type Step = 1 | 2 | 3 | 4;

const initial = {
  clientName: "",
  industry: "",
  website: "",
  competitors: [] as string[],
  competitorInput: "",
  objective: "awareness" as "awareness" | "consideration" | "conversion",
  audience: "",
  budget: 25000,
  tone: "",
  imageryStyle: "",
  colorDirection: "",
  dosAndDonts: "",
};

const stepLabels = ["Client", "Objective", "Creative", "Review"];

export function BriefBuilder() {
  const { token } = useAuth();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function addCompetitor() {
    const t = form.competitorInput.trim();
    if (!t) return;
    setForm((f) => ({
      ...f,
      competitors: [...f.competitors, t],
      competitorInput: "",
    }));
  }

  async function submit() {
    if (!token) {
      setError("Sign in to generate a brief (API key stays on the server).");
      return;
    }
    setLoading(true);
    setError(null);
    const base = import.meta.env.VITE_CAMPAIGN_API_URL || "http://localhost:3001";
    const body = {
      clientName: form.clientName,
      industry: form.industry,
      website: form.website,
      competitors: form.competitors,
      objective: form.objective,
      audience: form.audience,
      budget: form.budget,
      tone: form.tone,
      imageryStyle: form.imageryStyle,
      colorDirection: form.colorDirection,
      dosAndDonts: form.dosAndDonts,
    };
    try {
      const r = await fetch(`${base}/brief/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error((data as { error?: string }).error || "Request failed");
      setResult((data as { result: Record<string, unknown> }).result);
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  function exportPdf() {
    if (!result) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 48;
    let y = margin;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Creative direction", margin, y);
    y += 28;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    const text = JSON.stringify(result, null, 2);
    const lines = doc.splitTextToSize(text, 515);
    doc.text(lines, margin, y);
    doc.save("creative-brief.pdf");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">Task 1.2</p>
        <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Creative brief builder
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Multi-step brief → server-side OpenAI → structured output → PDF export.
        </p>
      </div>

      <div className="card-elevated p-6">
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {([1, 2, 3, 4] as const).map((s, i) => (
            <div key={s} className="flex flex-col items-center text-center">
              <div
                className={clsx(
                  "flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all",
                  step >= s
                    ? "bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/30"
                    : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                )}
              >
                {s}
              </div>
              <span className="mt-2 hidden text-[11px] font-medium text-slate-600 dark:text-slate-400 sm:block">
                {stepLabels[i]}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all duration-500 ease-out"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
      </div>

      {step === 1 && (
        <div className="card-elevated space-y-5 p-6 md:p-8">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Client name</span>
            <input className="input-modern" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Industry</span>
            <input className="input-modern" value={form.industry} onChange={(e) => update("industry", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Website</span>
            <input className="input-modern" value={form.website} onChange={(e) => update("website", e.target.value)} />
          </label>
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Key competitors</p>
            <div className="flex gap-2">
              <input
                className="input-modern flex-1"
                value={form.competitorInput}
                onChange={(e) => update("competitorInput", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCompetitor())}
              />
              <button
                type="button"
                onClick={addCompetitor}
                className="rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white dark:border-white/10 dark:bg-white dark:text-slate-900"
              >
                Add
              </button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {form.competitors.map((c) => (
                <li
                  key={c}
                  className="rounded-lg bg-slate-100 px-3 py-1 text-sm text-slate-700 dark:bg-white/10 dark:text-slate-200"
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="card-elevated space-y-5 p-6 md:p-8">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Objective</span>
            <select
              className="input-modern"
              value={form.objective}
              onChange={(e) => update("objective", e.target.value as typeof form.objective)}
            >
              <option value="awareness">Awareness</option>
              <option value="consideration">Consideration</option>
              <option value="conversion">Conversion</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Target audience</span>
            <textarea
              className="input-modern min-h-[120px] resize-y"
              rows={4}
              value={form.audience}
              onChange={(e) => update("audience", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Budget (USD)</span>
            <input
              type="number"
              className="input-modern"
              value={form.budget}
              onChange={(e) => update("budget", Number(e.target.value))}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium dark:border-white/10"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card-elevated space-y-5 p-6 md:p-8">
          {(
            [
              ["tone", "Tone"],
              ["imageryStyle", "Imagery style"],
              ["colorDirection", "Color direction"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
              <input className="input-modern" value={form[key]} onChange={(e) => update(key, e.target.value)} />
            </label>
          ))}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Do&apos;s and don&apos;ts</span>
            <textarea
              className="input-modern min-h-[100px]"
              rows={4}
              value={form.dosAndDonts}
              onChange={(e) => update("dosAndDonts", e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium dark:border-white/10"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25"
            >
              Review
            </button>
          </div>
        </div>
      )}

      {step === 4 && !result && (
        <div className="card-elevated space-y-5 p-6 md:p-8">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Summary</h2>
          <pre className="max-h-64 overflow-auto rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs dark:border-white/5 dark:bg-slate-950/80">
            {JSON.stringify({ ...form, competitorInput: undefined }, null, 2)}
          </pre>
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium dark:border-white/10"
            >
              Back
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void submit()}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 disabled:opacity-50"
            >
              {loading ? "Sending…" : "Submit to AI"}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="card-elevated space-y-5 p-6 md:p-8 print:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">AI creative direction</h2>
            <button
              type="button"
              onClick={exportPdf}
              className="rounded-xl border border-slate-200 bg-slate-900 px-5 py-2.5 text-sm font-medium text-white print:hidden dark:border-white/10 dark:bg-white dark:text-slate-900"
            >
              Export PDF
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-5 text-sm leading-relaxed dark:border-white/5 dark:bg-slate-950/80">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
