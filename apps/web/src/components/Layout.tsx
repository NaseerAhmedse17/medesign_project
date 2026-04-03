import { NavLink, Outlet, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { NotificationCenter } from "./NotificationCenter";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "./ThemeToggle";

const nav = [
  {
    to: "/dashboard",
    label: "Campaigns",
    end: true,
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
      </svg>
    ),
  },
  {
    to: "/brief",
    label: "Creative brief",
    end: false,
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
    ),
  },
  {
    to: "/settings",
    label: "Settings",
    end: false,
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      </svg>
    ),
  },
];

function SignOutButton({ className }: { className?: string }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        logout();
        navigate("/login", { replace: true });
      }}
      className={className}
    >
      <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
      </svg>
      Sign out
    </button>
  );
}

export function Layout() {
  const { email } = useAuth();

  return (
    <div className="flex min-h-screen bg-[var(--app-bg)]">
      {/* Sidebar: full viewport height, nav scrolls, account + sign out always pinned at bottom */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col border-r border-slate-200/70 bg-gradient-to-b from-white via-white to-slate-50/90 shadow-[4px_0_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-xl dark:border-white/[0.06] dark:from-slate-950 dark:via-slate-950 dark:to-slate-950/95 dark:shadow-[4px_0_32px_-8px_rgba(0,0,0,0.5)] md:flex">
        <div className="shrink-0 border-b border-slate-200/60 px-5 py-6 dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-lg font-bold text-white shadow-lg shadow-violet-500/30">
              N
            </div>
            <div className="min-w-0">
              <p className="font-display truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                Northside
              </p>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">Campaign hub</p>
            </div>
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3">
          <p className="mb-1 px-3 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
            Menu
          </p>
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-violet-600/15 to-fuchsia-600/10 text-violet-800 shadow-sm ring-1 ring-violet-500/20 dark:from-violet-500/20 dark:to-fuchsia-500/10 dark:text-violet-100 dark:ring-violet-500/25"
                    : "text-slate-600 hover:translate-x-0.5 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={clsx(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isActive
                        ? "bg-violet-600 text-white shadow-md shadow-violet-500/25 dark:bg-violet-500"
                        : "bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700 dark:bg-white/5 dark:text-slate-400 dark:group-hover:bg-white/10 dark:group-hover:text-slate-200"
                    )}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-200/60 bg-white/50 p-3 dark:border-white/[0.06] dark:bg-slate-950/50">
          <div className="mx-auto mb-3 max-w-[220px] rounded-xl bg-slate-50/90 px-3 py-3 text-center dark:bg-white/[0.04]">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Signed in
            </p>
            <p className="mt-1 truncate text-xs font-medium text-slate-800 dark:text-slate-100">{email ?? "Account"}</p>
          </div>
          <SignOutButton className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex flex-wrap items-center gap-3 border-b border-slate-200/60 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-white/[0.06] dark:bg-slate-950/80 md:px-6">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 md:contents">
            <span className="font-display font-semibold text-slate-900 dark:text-white md:hidden">Northside</span>
            <nav className="flex flex-wrap items-center gap-1.5 md:hidden">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    clsx(
                      "rounded-lg px-2.5 py-1 text-xs font-medium",
                      isActive ? "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200" : "text-slate-600 dark:text-slate-400"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            {/* Mobile / small screens: account + sign out always visible (no sidebar) */}
            <div className="flex w-full min-w-0 items-center gap-2 border-t border-slate-100 pt-2 dark:border-white/5 md:hidden">
              <div className="min-w-0 flex-1 rounded-lg bg-slate-50 px-2 py-1.5 text-center dark:bg-white/5">
                <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">Signed in</p>
                <p className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-200">{email ?? ""}</p>
              </div>
              <SignOutButton className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-auto">
            <NotificationCenter />
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
