"use client";

import { useMemo, useState } from "react";

import type { RemasUpdate } from "@/lib/remas-db";

import { save, shortDate, track } from "./client";
import { UPDATES } from "./updates";

/* Bell with a dot when something is new. Opening it marks everything as seen (saved in the database). */
export function UpdatesBell({ posted, seen, onSeen, ready }: {
  posted: RemasUpdate[]; seen: string[]; onSeen: (ids: string[]) => void; ready: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const all = useMemo(() => [...posted, ...UPDATES].sort((a, b) => b.t - a.t), [posted]);
  const unread = ready ? all.filter(u => !seen.includes(u.id)).map(u => u.id) : [];

  const toggle = () => {
    if (open) { setOpen(false); return; }
    setFresh(unread);
    setOpen(true);
    if (unread.length) {
      const ids = all.map(u => u.id);
      onSeen(ids);
      save("seenUpdates", ids);
      track("updates", `${unread.length} جديد`);
    }
  };

  return (
    <div className="remas-bell" dir="rtl" onClick={(e) => e.stopPropagation()}>
      <button className="remas-bell__btn" onClick={toggle} aria-expanded={open}
        aria-label={unread.length ? `الجديد: ${unread.length}` : "الجديد"}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10z" />
          <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
        </svg>
        {unread.length > 0 && <span className="remas-bell__dot">{unread.length}</span>}
      </button>
      {open && (
        <section className="remas-bell__panel" aria-label="الجديد">
          <header><b>وش الجديد؟</b><button onClick={() => setOpen(false)} aria-label="إغلاق">✕</button></header>
          <ul>
            {all.map(u => (
              <li key={u.id} className={fresh.includes(u.id) ? "remas-bell__new" : ""}>
                <p>{u.title}{fresh.includes(u.id) && <em>جديد</em>}</p>
                {u.text && <span>{u.text}</span>}
                <time>{shortDate(u.t)}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
