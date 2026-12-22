"use client";

import { useEffect, useState } from "react";

import { track } from "./client";

interface Ping { id: string; t: number; text: string }

/* Shows Ali's live messages one at a time. Checks every 15 seconds while the page is visible. */
export function PingPopup() {
  const [queue, setQueue] = useState<Ping[]>([]);
  const [reply, setReply] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const check = () => {
      if (document.hidden) return;
      fetch("/api/remas/ping", { cache: "no-store" })
        .then(r => r.json())
        .then((d: { pings?: Ping[] }) => {
          if (!d.pings?.length) return;
          setQueue(q => [...q, ...d.pings!.filter(p => !q.some(x => x.id === p.id))]);
        })
        .catch(() => {});
    };
    check();
    const t = setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, []);

  const current = queue[0];
  useEffect(() => {
    if (current) try { navigator.vibrate?.([80, 60, 80]); } catch {}
  }, [current]);
  if (!current) return null;

  const close = () => {
    fetch("/api/remas/ping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: current.id }), keepalive: true }).catch(() => {});
    const text = reply.trim();
    if (text && !sent) track("reply", text);
    setReply(""); setSent(false);
    setQueue(q => q.slice(1));
  };
  const sendReply = () => {
    const text = reply.trim();
    if (!text) return;
    track("reply", text);
    setSent(true);
  };

  return (
    <div className="remas-ping" role="dialog" aria-modal="true" aria-labelledby="remas-ping-from" onClick={(e) => e.stopPropagation()}>
      <div className="remas-ping__card" key={current.id}>
        <p className="remas-ping__from" id="remas-ping-from">رسالة من علي، الحين 💌</p>
        <p className="remas-ping__text">{current.text}</p>
        <time>{new Date(current.t).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" })}</time>
        {sent ? <p className="remas-ping__sent">وصله ردّك 💙</p> : (
          <div className="remas-field">
            <input value={reply} onChange={(e) => setReply(e.target.value)} maxLength={300} placeholder="ردّي عليه..." aria-label="ردّك" onKeyDown={(e) => { if (e.key === "Enter") sendReply(); }} />
            <button className="remas-ghost" onClick={sendReply} disabled={!reply.trim()}>ردّي</button>
          </div>
        )}
        <button className="remas-ping__close" onClick={close} autoFocus>{queue.length > 1 ? `التالية (${queue.length - 1})` : "💙 وصلت"}</button>
      </div>
    </div>
  );
}
