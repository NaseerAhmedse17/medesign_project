import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "../context/AuthContext";

type AlertItem = {
  id: string;
  campaignId: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75v-.102V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
      />
    </svg>
  );
}

export function NotificationCenter() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AlertItem[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);

  const base = import.meta.env.VITE_CAMPAIGN_API_URL || "http://localhost:3001";

  useEffect(() => {
    if (!token) {
      setSocket(null);
      return;
    }
    const s = io(base, {
      transports: ["websocket", "polling"],
      auth: { token },
      query: { token },
    });
    s.on("alert", (payload: { id: string; campaignId: string; message: string; createdAt: string }) => {
      setItems((prev) => [
        {
          id: payload.id,
          campaignId: payload.campaignId,
          message: payload.message,
          readAt: null,
          createdAt: payload.createdAt,
        },
        ...prev,
      ]);
    });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [token, base]);

  useEffect(() => {
    if (!token) {
      setItems([]);
      return;
    }
    (async () => {
      const r = await fetch(`${base}/alerts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) return;
      const data = (await r.json()) as {
        data: {
          id: string;
          campaignId: string;
          message: string;
          readAt: string | null;
          createdAt: string;
        }[];
      };
      setItems(
        data.data.map((d) => ({
          id: d.id,
          campaignId: d.campaignId,
          message: d.message,
          readAt: d.readAt,
          createdAt: d.createdAt,
        }))
      );
    })();
  }, [token, base]);

  const unread = items.filter((a) => !a.readAt).length;

  async function markRead(id: string) {
    if (!token) return;
    await fetch(`${base}/alerts/${id}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems((prev) =>
      prev.map((a) => (a.id === id ? { ...a, readAt: new Date().toISOString() } : a))
    );
  }

  if (!token) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-600 shadow-sm backdrop-blur-sm transition hover:bg-white hover:text-violet-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-violet-300"
        aria-label="Notifications"
      >
        <BellIcon className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-1 text-[11px] font-bold text-white shadow-sm">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-[min(24rem,70vh)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl shadow-slate-300/30 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95 dark:shadow-black/40">
          <div className="border-b border-slate-100 px-4 py-3 dark:border-white/5">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Alerts</p>
            {socket?.connected === false && (
              <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">Connecting…</p>
            )}
          </div>
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">You&apos;re all caught up.</div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {items.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
                    onClick={() => !a.readAt && markRead(a.id)}
                  >
                    <p
                      className={
                        a.readAt
                          ? "text-sm text-slate-500 dark:text-slate-400"
                          : "text-sm font-medium text-slate-900 dark:text-slate-100"
                      }
                    >
                      {a.message}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{new Date(a.createdAt).toLocaleString()}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
