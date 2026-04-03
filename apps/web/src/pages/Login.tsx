import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../components/ThemeToggle";

export function Login() {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "/dashboard";

  const [email, setEmail] = useState("manager@agency.test");
  const [password, setPassword] = useState("agency123");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) navigate(from, { replace: true });
  }, [token, navigate, from]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--app-bg)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(124,58,237,0.28),transparent)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(139,92,246,0.18),transparent)]" />
      <div className="pointer-events-none absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-3xl dark:bg-fuchsia-500/10" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative flex min-h-screen flex-col md:flex-row">
        {/* Left: one column — logo, headline, and form share identical width & left edge */}
        <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-8 md:px-10 lg:px-14 xl:px-16">
          <div className="mx-auto w-full max-w-[420px]">
            <header className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-lg font-bold text-white shadow-lg shadow-violet-500/30">
                  N
                </div>
                <div className="min-w-0">
                  <p className="font-display truncate text-lg font-semibold text-slate-900 dark:text-white">
                    Northside Digital
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Campaign intelligence</p>
                </div>
              </div>
              <ThemeToggle className="shrink-0" />
            </header>

            <div className="mt-12">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white md:text-4xl">
                Welcome back
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Sign in to manage campaigns, creative briefs, and real-time alerts.
              </p>
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-500">
                Demo account:{" "}
                <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-800 dark:bg-white/10 dark:text-slate-300">
                  manager@agency.test
                </code>
              </p>
            </div>

            <form onSubmit={onSubmit} className="mt-10 space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-modern"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input-modern"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {err && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                  {err}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105 disabled:opacity-50"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>
        </div>

        <div className="relative hidden min-h-[320px] flex-1 md:flex md:min-h-0">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-violet-900" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.06\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-50" />
          <div className="relative flex min-h-full flex-1 items-center justify-center p-8 lg:p-12">
            <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl shadow-black/25 backdrop-blur-md lg:p-10">
              <p className="font-display text-2xl font-semibold leading-snug text-white lg:text-3xl">
                Full-stack assessment build — dashboard, AI briefs, REST API, and live notifications.
              </p>
              <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-white/90">
                Task 1.1–2.3: React + Tailwind, PostgreSQL, JWT, Socket.io, OpenAI integration.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
