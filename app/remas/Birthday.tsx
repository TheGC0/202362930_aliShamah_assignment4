"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { HERS, LINES, NAMED, SKY } from "./birthSky";
import { BALLOON_WORDS, BDAY_LETTER, BIRTH_SKY, FINAL_GIFT, MOON_LINES, NIGHT, QUIZ } from "./bdayText";
import { startBlow } from "./blow";
import { track } from "./client";
import "./birthday.css";

/* What she did on the birthday tab, saved with the rest of her state. */
export interface BdaySave { opened?: boolean; done?: string[]; balloons?: number[]; night?: Record<string, string> }
interface Props {
  now: Date;
  age: number;
  born: number; /* the instant her birth day started, Riyadh time */
  saved: BdaySave;
  onSave: (change: (latest: BdaySave) => BdaySave) => void; /* gets the latest state, so slow steps never drop progress */
  hearts: (x: number, y: number, count?: number, emojis?: string[]) => void;
  /* pauses her song if it is playing; the returned function brings it back */
  hushSong: () => () => void;
}

const STEPS = [
  { id: "cake", icon: "🎂", name: "الكيكة" },
  { id: "sky", icon: "🎆", name: "الألعاب النارية" },
  { id: "balloons", icon: "🎈", name: "البالونات" },
  { id: "moon", icon: "🌙", name: "أقمارك" },
  { id: "stars", icon: "🌌", name: "سماء ميلادك" },
  { id: "quiz", icon: "💯", name: "الاختبار" },
  { id: "night", icon: "🎟️", name: "ليلتك" },
  { id: "card", icon: "🖼️", name: "بطاقتك" },
  { id: "letter", icon: "💌", name: "الرسالة" },
];
const CONFETTI = ["#f3e6c4", "#e8a7a5", "#8fb8ff", "#d9b45f", "#ffffff"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Confetti over the whole screen, removes itself ─────────────────── */
function confetti(amount = 150) {
  const root = document.querySelector(".remas-root");
  if (!root || calm()) return;
  const c = document.createElement("canvas");
  c.className = "remas-b-confetti";
  const w = (c.width = window.innerWidth), h = (c.height = window.innerHeight);
  root.appendChild(c);
  const ctx = c.getContext("2d")!;
  const bits = Array.from({ length: amount }, (_, i) => {
    const left = i % 2 === 0;
    const a = (left ? -1.05 : -2.09) + (Math.random() - 0.5) * 0.8, v = h * (0.011 + Math.random() * 0.011);
    return { x: left ? 0 : w, y: h * 0.82, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: CONFETTI[i % CONFETTI.length] };
  });
  const start = performance.now();
  let last = start;
  const step = (t: number) => {
    const k = Math.min(3, (t - last) / 16.7); last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, Math.min(1, (4200 - (t - start)) / 900));
    for (const b of bits) {
      b.vy += h * 0.00022 * k; b.vx *= 1 - 0.012 * k; b.vy *= 1 - 0.008 * k;
      b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.cos(b.r * 2));
      ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.6); ctx.restore();
    }
    if (t - start < 4200 && c.isConnected) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

/* ── Happy Birthday on a music box: [note in Hz, beats] ─────────────── */
const G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
const MELODY: [number, number][] = [
  [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
  [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [D5, 1], [C5, 2],
  [G4, 0.75], [G4, 0.25], [G5, 1], [E5, 1], [C5, 1], [B4, 1], [A4, 2],
  [F5, 0.75], [F5, 0.25], [E5, 1], [C5, 1], [D5, 1], [C5, 3],
];

function useMusicBox(hushSong: Props["hushSong"]) {
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const play = useCallback(() => {
    if (stopRef.current) { stopRef.current(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    ctx.resume().catch(() => {});
    const back = hushSong();
    let t = ctx.currentTime + 0.15;
    for (const [f, beats] of MELODY) {
      for (const [mult, vol] of [[1, 0.2], [2, 0.08], [3, 0.025]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f * 2 * mult;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + 1.7);
      }
      t += beats * 0.52;
    }
    const stop = () => { clearTimeout(timer); ctx.close().catch(() => {}); stopRef.current = null; setPlaying(false); back(); };
    const timer = setTimeout(stop, (t - ctx.currentTime + 0.8) * 1000);
    stopRef.current = stop;
    setPlaying(true);
  }, [hushSong]);
  useEffect(() => () => stopRef.current?.(), []);
  return { playing, play };
}

/* ── The gift that opens the tab ────────────────────────────────────── */
function Gift({ onOpen }: { onOpen: () => void }) {
  const [taps, setTaps] = useState(0);
  const opening = taps >= 3;
  const tap = () => {
    if (opening) return;
    setTaps(taps + 1);
    try { navigator.vibrate?.(40); } catch {}
    if (taps + 1 === 3) onOpen();
  };
  return (
    <section className="remas-card remas-b-gift">
      <button className={`remas-b-gift__btn ${opening ? "is-open" : ""}`} onClick={tap} aria-label="افتحي هديتك">
        <svg viewBox="0 0 200 190" key={taps} className={taps && !opening ? "is-shaking" : ""} aria-hidden>
          <rect x="34" y="84" width="132" height="92" rx="4" fill="#24406f" />
          <rect x="90" y="84" width="20" height="92" fill="#e8a7a5" />
          <g className="remas-b-gift__lid">
            <rect x="26" y="60" width="148" height="28" rx="4" fill="#2f5290" />
            <rect x="90" y="60" width="20" height="28" fill="#f0bcba" />
            <path d="M100 60 C 70 18, 42 32, 60 50 C 70 60, 88 60, 100 60 C 112 60, 130 60, 140 50 C 158 32, 130 18, 100 60z" fill="none" stroke="#e8a7a5" strokeWidth="9" strokeLinejoin="round" />
          </g>
        </svg>
      </button>
      <p className="remas-b-gift__title">وصلتك هدية</p>
      <p className="remas-b-gift__hint" role="status">{["اضغطي عليها", "مرة ثانية، قوية شوي", "قربت! وحدة بعد", "..."][taps]}</p>
    </section>
  );
}

/* ── Cake with 20 candles ───────────────────────────────────────────── */
const FLAVOURS = [
  { name: "فانيلا", base: "#ecdcb4", deep: "#d6bf8c", cream: "#fffaf0", ink: "#6a4a22" },
  { name: "شوكولاتة", base: "#6b4430", deep: "#4e2f20", cream: "#f3e6d4", ink: "#f8ead4" },
  { name: "فراولة", base: "#efb3b5", deep: "#d98f95", cream: "#fff3f2", ink: "#7a2f3a" },
  { name: "بحر", base: "#7fa9da", deep: "#5480b8", cream: "#f1f7ff", ink: "#12305a" },
];
const TOPPINGS = ["🍓", "🌸", "⭐", "🐚"];
/* three curved rows on the top tier, back row first */
const CANDLE_AT = [7, 7, 6].flatMap((n, row) => Array.from({ length: n }, (_, i) => {
  const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
  return { x: 160 + u * [62, 78, 62][row], y: [101, 111, 121][row] - (row - 1) * u * u * 5 };
}));

function Cake({ age, onDone, hearts, melody }: { age: number; onDone: () => void; hearts: Props["hearts"]; melody: () => void }) {
  const [fl, setFl] = useState(0);
  const [top, setTop] = useState(0);
  const [stage, setStage] = useState<"decorate" | "lit" | "out">("decorate");
  const [lit, setLit] = useState<boolean[]>(() => CANDLE_AT.map(() => false));
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [wish, setWish] = useState("");
  const [wished, setWished] = useState<null | "secret" | "ali">(null);
  const stopMic = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  const f = FLAVOURS[fl];
  const left = lit.filter(Boolean).length;

  useEffect(() => { alive.current = true; return () => { alive.current = false; stopMic.current?.(); }; }, []);

  const finished = stage === "lit" && left === 0;
  useEffect(() => {
    if (!finished) return;
    stopMic.current?.();
    setStage("out");
    confetti();
    track("bday-cake", `${FLAVOURS[fl].name} ${TOPPINGS[top]}`);
    onDone();
  // runs once, when the last candle goes out
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const light = () => { setLit(CANDLE_AT.map(() => true)); setStage("lit"); setNote(null); setWished(null); setWish(""); melody(); };
  const putOut = (i: number) => setLit(l => (l[i] ? l.map((v, k) => (k === i ? false : v)) : l));
  /* one breath takes a few candles at once */
  const breath = useCallback(() => setLit(l => { let n = 3; return l.map(v => (v && n-- > 0 ? false : v)); }), []);

  const swipe = (e: React.PointerEvent<SVGSVGElement>) => {
    if (stage !== "lit" || (e.type === "pointermove" && e.pointerType === "mouse" && !e.buttons)) return;
    const r = e.currentTarget.getBoundingClientRect(), k = 320 / r.width;
    const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    CANDLE_AT.forEach((c, i) => { if (lit[i] && Math.abs(c.x - x) < 10 && y > c.y - 50 && y < c.y + 8) putOut(i); });
  };
  const mic = async () => {
    if (listening) { stopMic.current?.(); return; }
    setNote(null);
    setListening(true);
    const stop = await startBlow({ onBlow: breath, onLevel: setLevel, onNote: setNote, onStop: () => { stopMic.current = null; setListening(false); } });
    if (!stop) { setListening(false); return; }
    if (!alive.current) { stop(); return; }
    stopMic.current = stop;
  };
  const send = (to: "secret" | "ali") => (e: React.MouseEvent) => {
    /* a secret wish never leaves her phone */
    if (to === "ali") track("bday-wish", wish.trim());
    setWished(to); setWish("");
    hearts(e.clientX, e.clientY, 14, ["🌠", "✨", "💫"]);
  };

  return (
    <section className="remas-card remas-b-cake" id="b-cake">
      <p className="remas-card__title">كيكتك الحقيقية</p>
      {stage === "decorate" && (
        <div className="remas-b-picks">
          <div role="group" aria-label="النكهة">
            {FLAVOURS.map((x, i) => <button key={x.name} className="remas-b-chip" aria-pressed={i === fl} onClick={() => setFl(i)}><i style={{ background: x.base }} />{x.name}</button>)}
          </div>
          <div role="group" aria-label="الزينة">
            {TOPPINGS.map((x, i) => <button key={x} className="remas-b-chip" aria-pressed={i === top} onClick={() => setTop(i)} aria-label={`زينة ${x}`}>{x}</button>)}
          </div>
        </div>
      )}
      <svg viewBox="0 0 320 262" className={`remas-b-cake__art ${stage === "lit" ? "is-lit" : ""}`} onPointerDown={swipe} onPointerMove={swipe} role="img" aria-label={`كيكة ${f.name} فيها ${CANDLE_AT.length} شمعة، ${left} مولّعة`}>
        <ellipse cx="160" cy="243" rx="152" ry="13" fill="rgba(243,230,196,.16)" />
        <path d="M28 176 V230 A132 17 0 0 0 292 230 V176z" fill={f.base} />
        <path d="M28 214 V230 A132 17 0 0 0 292 230 V214 A132 17 0 0 1 28 214z" fill={f.deep} />
        <ellipse cx="160" cy="176" rx="132" ry="21" fill={f.cream} />
        <path d="M28 176 a132 21 0 0 0 264 0 v7 q-11 18 -22 6 q-11 20 -24 9 q-13 18 -28 7 q-14 16 -29 5 q-15 15 -29 4 q-15 13 -29 1 q-15 11 -28 -3 q-14 9 -26 -7 q-14 7 -24 -8 q-14 6 -25 -7z" fill={f.cream} />
        <path d="M64 112 V166 A96 15 0 0 0 256 166 V112z" fill={f.base} />
        <ellipse cx="160" cy="112" rx="96" ry="19" fill={f.cream} />
        <path d="M64 112 a96 19 0 0 0 192 0 v5 q-10 16 -20 5 q-11 17 -24 8 q-13 14 -27 5 q-14 13 -26 4 q-14 12 -26 0 q-13 10 -25 -4 q-12 8 -22 -7 q-12 5 -22 -8z" fill={f.cream} />
        <text x="160" y="160" textAnchor="middle" className="remas-b-cake__name" fill={f.ink}>ريماس {age}</text>
        {[42, 72, 248, 278].map((x, i) => <text key={x} x={x} y={i % 3 === 0 ? 186 : 194} textAnchor="middle" fontSize="19">{TOPPINGS[top]}</text>)}
        {CANDLE_AT.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y})`}>
            <rect x="-2.6" y="-26" width="5.2" height="27" rx="1.4" fill={["#e8a7a5", "#d9b45f", "#8fb8ff"][i % 3]} />
            <path d="M0 -26 v-4" stroke="#3a3027" strokeWidth="1.2" />
            {lit[i] && <g className="remas-b-flame" style={{ animationDelay: `${(i % 5) * -0.13}s` }}><path d="M0 -47 C 6 -39, 5 -30, 0 -29 C -5 -30, -6 -39, 0 -47z" fill="#ffb23e" /><path d="M0 -40 C 3 -36, 2.6 -31, 0 -30.5 C -2.6 -31, -3 -36, 0 -40z" fill="#fff3c9" /></g>}
            {stage !== "decorate" && !lit[i] && <circle className="remas-b-smoke" cy="-34" r="3" />}
          </g>
        ))}
      </svg>
      {stage === "decorate" && <button className="remas-b-main" onClick={light}>ولّعي العشرين شمعة</button>}
      {stage === "lit" && (
        <>
          <p className="remas-b-line" role="status">تمنّي بقلبك، وبعدين اسحبي إصبعك على الشموع. باقي {left}</p>
          <button className={`remas-ghost ${listening ? "remas-ghost--live" : ""}`} onClick={mic}>{listening ? "انفخي الحين... (اضغطي للإيقاف)" : "🌬️ أبي أنفخ بالمايك"}</button>
          {listening && <div className="remas-mic" dir="ltr" aria-hidden><i style={{ width: `${Math.round(level * 100)}%` }} /></div>}
          {note && <p className="remas-card__foot" role="status">{note}</p>}
        </>
      )}
      {stage === "out" && (
        <div className="remas-pop">
          {wished ? (
            <p className="remas-b-line" role="status">{wished === "ali" ? "وصلتني أمنيتك، وبسوي اللي أقدر عليه 💙" : "سرّك محفوظ. ما كتبناها بأي مكان 🤫"}</p>
          ) : (
            <>
              <p className="remas-b-line">وش تمنيتي؟</p>
              <textarea className="remas-input" rows={2} maxLength={300} value={wish} onChange={(e) => setWish(e.target.value)} placeholder="أتمنى..." aria-label="أمنيتك" />
              <div className="remas-b-row">
                <button className="remas-ghost" onClick={send("ali")} disabled={!wish.trim()}>أرسليها لعلي</button>
                <button className="remas-ghost" onClick={send("secret")}>خليها سر</button>
              </div>
            </>
          )}
          <button className="remas-b-link" onClick={() => setStage("decorate")}>سوّي كيكة ثانية</button>
        </div>
      )}
    </section>
  );
}

/* ── Fireworks: tap the sky, or have it write her name ──────────────── */
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number; to?: { x: number; y: number } }
interface Rocket { x: number; y: number; ty: number; c: string; word?: string }

function Sky({ age, onDone }: { age: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sim = useRef<{ rockets: Rocket[]; sparks: Spark[]; raf: number; last: number }>({ rockets: [], sparks: [], raf: 0, last: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [busy, setBusy] = useState(false);
  const [shots, setShots] = useState(0);

  useEffect(() => {
    const s = sim.current, ts = timers.current;
    const c = ref.current!;
    const fit = () => {
      const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      c.width = r.width * d; c.height = r.height * d;
      c.getContext("2d")!.setTransform(d, 0, 0, d, 0, 0);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => { cancelAnimationFrame(s.raf); s.raf = 0; ts.forEach(clearTimeout); window.removeEventListener("resize", fit); };
  }, []);

  /* the points that make up a word, sampled from its real letters */
  const points = (word: string, w: number, h: number) => {
    const o = document.createElement("canvas");
    o.width = Math.round(w); o.height = Math.round(h);
    const g = o.getContext("2d", { willReadFrequently: true })!;
    let size = h * 0.5;
    const font = () => { g.font = `900 ${size}px "Thmanyah Serif", serif`; };
    font();
    size *= Math.min(1, (w * 0.8) / g.measureText(word).width);
    font();
    g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = "#fff";
    g.fillText(word, w / 2, h * 0.42);
    const d = g.getImageData(0, 0, o.width, o.height).data;
    const out: { x: number; y: number }[] = [];
    for (let y = 0; y < o.height; y += 4) for (let x = 0; x < o.width; x += 4) if (d[(y * o.width + x) * 4 + 3] > 128) out.push({ x: x + (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 3 });
    return out;
  };

  const run = () => {
    const s = sim.current, c = ref.current;
    if (!c || s.raf) return;
    const ctx = c.getContext("2d")!;
    s.last = performance.now();
    const step = (t: number) => {
      const w = c.clientWidth, h = c.clientHeight, k = Math.min(3, (t - s.last) / 16.7);
      s.last = t;
      /* fade the previous frame instead of clearing it: that leaves the trails */
      ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = `rgba(0,0,0,${0.16 * k})`; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      s.rockets = s.rockets.filter(r => {
        r.y -= h * 0.017 * k;
        ctx.globalAlpha = 1; ctx.fillStyle = r.c; ctx.fillRect(r.x - 1, r.y, 2, 9);
        if (r.y > r.ty) return true;
        if (r.word) {
          for (const p of points(r.word, w, h)) s.sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0, max: 190 + Math.random() * 40, c: ["#ffe3a1", "#ffc65c", "#f3a5a2"][Math.floor(Math.random() * 3)], r: 0.8 + Math.random() * 0.9, to: p });
        } else {
          const n = 70, v = 1.6 + Math.random() * 1.4;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, q = v * (i % 3 === 0 ? 0.55 : 1) * (0.9 + Math.random() * 0.2);
            s.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: 0, max: 60 + Math.random() * 30, c: i % 3 === 0 ? "#ffffff" : r.c, r: 1.7 });
          }
        }
        return false;
      });
      s.sparks = s.sparks.filter(p => {
        p.life += k;
        if (p.to && p.life < 140) { const e = 1 - Math.pow(0.9, k); p.x += (p.to.x - p.x) * e; p.y += (p.to.y - p.y) * e; }
        else { p.vy += 0.022 * k; p.vx *= 1 - 0.015 * k; p.x += p.vx * k; p.y += p.vy * k; }
        const fade = Math.max(0, 1 - p.life / p.max);
        /* letters twinkle, and are drawn plainly so their gold does not burn out to white */
        ctx.globalCompositeOperation = p.to ? "source-over" : "lighter";
        ctx.globalAlpha = p.to ? Math.min(1, fade * 3) * (0.55 + Math.random() * 0.45) : fade;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        return p.life < p.max;
      });
      if (s.rockets.length || s.sparks.length) s.raf = requestAnimationFrame(step);
      else { s.raf = 0; ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, w, h); }
    };
    s.raf = requestAnimationFrame(step);
  };
  const fire = (x: number, y: number, word?: string) => {
    const c = ref.current;
    if (!c || sim.current.rockets.length > 8) return;
    sim.current.rockets.push({ x, y: c.clientHeight, ty: y, c: CONFETTI[1 + Math.floor(Math.random() * 3)], word });
    run();
  };
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    fire(e.clientX - r.left, Math.max(20, e.clientY - r.top));
    setShots(n => n + 1);
  };
  const show = () => {
    const c = ref.current;
    if (!c || busy) return;
    setBusy(true);
    track("bday-sky");
    const w = c.clientWidth, h = c.clientHeight;
    ["ريماس", String(age), "♥", "علي"].forEach((word, i) => timers.current.push(setTimeout(() => fire(w / 2, h * 0.42, word), i * 4300)));
    for (let i = 0; i < 10; i++) timers.current.push(setTimeout(() => fire(w * (0.12 + Math.random() * 0.76), h * (0.12 + Math.random() * 0.4)), 16_900 + i * 260));
    timers.current.push(setTimeout(() => { setBusy(false); onDone(); }, 20_800));
  };

  return (
    <section className="remas-card" id="b-sky">
      <p className="remas-card__title">سماك الليلة</p>
      <canvas ref={ref} className="remas-b-sky" onPointerDown={tap} aria-label="سماء للألعاب النارية" />
      <div className="remas-b-row">
        <button className="remas-b-main" onClick={show} disabled={busy}>{busy ? "شوفي فوق..." : "خلي السماء تكتب أسماءنا"}</button>
      </div>
      <p className="remas-card__foot">{shots >= 20 ? `${shots} طلقة! الجيران صحوا 😂` : "أو اضغطي أي مكان بالسماء وأطلقي بنفسك"}</p>
    </section>
  );
}

/* ── 20 balloons ────────────────────────────────────────────────────── */
function Balloons({ popped, onPop }: { popped: number[]; onPop: (i: number, e: React.MouseEvent) => void }) {
  return (
    <section className="remas-card" id="b-balloons">
      <p className="remas-card__title">عشرين بالون، عشرين كلمة</p>
      <p className="remas-card__hint">كل بالون فيه كلمة تشبهك. فقّعيهم كلهم.</p>
      <div className="remas-b-balloons">
        {BALLOON_WORDS.map((word, i) => popped.includes(i)
          ? <span key={i} className="remas-b-word">{word}</span>
          : (
            <button key={i} className="remas-b-balloon" onClick={(e) => onPop(i, e)} aria-label={`بالون ${i + 1}`}
              style={{ "--c": ["#e8a7a5", "#d9b45f", "#7fa9da", "#f3e6c4"][(i * 3 + Math.floor(i / 5)) % 4], animationDelay: `${(i * 7 % 10) * -0.4}s` } as React.CSSProperties}>
              <svg viewBox="0 0 40 62" aria-hidden><path d="M20 42 q-6 9 0 19" fill="none" stroke="rgba(243,230,196,.4)" /><ellipse cx="20" cy="21" rx="17" ry="20" fill="var(--c)" /><path d="M16 44 l4 -5 l4 5z" fill="var(--c)" /><ellipse cx="13" cy="13" rx="3.5" ry="6" fill="#fff" opacity=".45" transform="rotate(24 13 13)" /></svg>
              <b>{i + 1}</b>
            </button>
          ))}
      </div>
      <p className="remas-card__foot" role="status">{popped.length === BALLOON_WORDS.length ? "عشرين كلمة، ولا وحدة فيهم مجاملة 💙" : `باقي ${BALLOON_WORDS.length - popped.length}`}</p>
    </section>
  );
}

/* ── The moon on each of her birthdays ──────────────────────────────── */
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
/* 0 new, 0.5 full, 1 new again. Mean lunar month: right to within about half a day. */
function moonPhase(t: number) { const p = ((t - NEW_MOON) / 86_400_000 / SYNODIC) % 1; return p < 0 ? p + 1 : p; }
function moonName(p: number) {
  const d = p * SYNODIC;
  if (d < 1.5 || d > SYNODIC - 1.5) return "محاق";
  if (d < 6) return "هلال";
  if (d < 9) return "تربيع أول";
  if (d < 13) return "أحدب متزايد";
  if (d < 16.6) return "بدر";
  if (d < 20.5) return "أحدب متناقص";
  if (d < 23.7) return "تربيع أخير";
  return "هلال آخر الشهر";
}
function moonPath(p: number, r: number) {
  const rx = Math.abs(Math.cos(2 * Math.PI * p)) * r, waxing = p < 0.5;
  const bulge = waxing ? (p < 0.25 ? 0 : 1) : (p < 0.75 ? 0 : 1);
  return `M0 ${-r} A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r} A${rx} ${r} 0 0 ${bulge} 0 ${-r}z`;
}

function Moons({ age, born, onDone }: { age: number; born: number; onDone: () => void }) {
  const [year, setYear] = useState(0);
  const max = Math.min(age, MOON_LINES.length - 1);
  const t = useMemo(() => { const b = new Date(born + 3 * 3_600_000); return Date.UTC(b.getUTCFullYear() + year, b.getUTCMonth(), b.getUTCDate(), 18); }, [born, year]); /* 9 pm Riyadh */
  const p = moonPhase(t);
  const lit = Math.round((1 - Math.cos(2 * Math.PI * p)) * 50);
  const go = (y: number) => { setYear(y); if (y === max && year !== max) { track("bday-moon"); onDone(); } };
  return (
    <section className="remas-card remas-b-moon" id="b-moon">
      <p className="remas-card__title">القمر في كل عيد ميلاد لك</p>
      <svg viewBox="-60 -60 120 120" className="remas-b-moon__disc" role="img" aria-label={`${moonName(p)}، ${lit}% مضيء`}>
        <defs><clipPath id="bMoonLit"><path d={moonPath(p, 44)} /></clipPath></defs>
        <circle r="44" fill="#131d33" stroke="rgba(243,230,196,.18)" />
        <g clipPath="url(#bMoonLit)"><circle r="44" fill="#f3e9cf" /><g fill="rgba(150,135,100,.25)"><circle cx="-14" cy="-10" r="11" /><circle cx="13" cy="9" r="14" /><circle cx="-7" cy="20" r="6" /><circle cx="18" cy="-18" r="5" /></g></g>
      </svg>
      <p className="remas-b-moon__when"><b>{year === 0 ? "ليلة ولادتك" : `عمرك ${year}`}</b>{new Date(t).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" })} · {moonName(p)}، {lit}% مضيء</p>
      <p className="remas-b-moon__line">{MOON_LINES[year]}</p>
      <input type="range" min={0} max={max} value={year} onChange={(e) => go(Number(e.target.value))} aria-label="العمر" aria-valuetext={`عمر ${year}`} />
      <div className="remas-b-moon__ends"><span>2006</span><span>الليلة</span></div>
    </section>
  );
}

/* ── The real sky of the night she was born ─────────────────────────── */
function BirthSky({ onDone, hearts }: { onDone: () => void; hearts: Props["hearts"] }) {
  const [star, setStar] = useState<number | null>(null);
  const [found, setFound] = useState(false);
  const size = (m: number) => Math.max(0.28, 1.75 - m * 0.3);
  const find = (e: React.MouseEvent) => {
    setFound(!found); setStar(null);
    if (found) return;
    hearts(e.clientX, e.clientY, 8, ["✨", "🌟", "💫"]);
    track("bday-stars"); onDone();
  };
  const s = star === null ? null : NAMED[star];
  return (
    <section className="remas-card remas-b-born" id="b-stars">
      <p className="remas-card__title">سماء ليلة ميلادك</p>
      <p className="remas-card__hint">{BIRTH_SKY.intro}</p>
      <svg viewBox="-108 -108 216 216" role="group" aria-label="خريطة السماء فوق الرياض، 26 ديسمبر 2006، الساعة 9 مساءً">
        <defs><radialGradient id="bSky"><stop offset="0" stopColor="#0a1633" /><stop offset="1" stopColor="#1a2b52" /></radialGradient></defs>
        <circle r="101" fill="url(#bSky)" stroke="rgba(243,230,196,.35)" strokeWidth=".6" />
        <g className={`remas-b-born__zoom ${found ? "is-found" : ""}`} style={{ transformOrigin: `${HERS.x}px ${HERS.y}px` }}>
          {LINES.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(159,190,240,.38)" strokeWidth=".45" />)}
          {SKY.map(([x, y, m], i) => <circle key={i} cx={x} cy={y} r={size(m)} fill="#e9effb" opacity={Math.max(0.35, 1 - m * 0.13)} />)}
          {NAMED.map((n, i) => (
            <g key={n.name} className="remas-b-born__star" role="button" tabIndex={0} aria-label={n.name} onClick={() => setStar(i)} onKeyDown={(e) => { if (e.key === "Enter") setStar(i); }}>
              <circle cx={n.x} cy={n.y} r="6.5" fill="transparent" />
              <circle cx={n.x} cy={n.y} r={size(n.m) + 0.3} fill="#ffe3a1" />
              {star === i && <circle cx={n.x} cy={n.y} r="4" fill="none" stroke="#ffe3a1" strokeWidth=".5" />}
            </g>
          ))}
          <circle cx={HERS.x} cy={HERS.y} r={found ? 1.5 : 0.6} fill={found ? "#f3a5a2" : "#e9effb"} />
          {found && <circle className="remas-b-born__ring" cx={HERS.x} cy={HERS.y} r="5" fill="none" stroke="#f3a5a2" strokeWidth=".6" />}
        </g>
        {s && !found && <text x={Math.max(-66, Math.min(66, s.x))} y={s.y < -80 ? s.y + 12 : s.y - 6} textAnchor="middle" className="remas-b-born__name">{s.name}</text>}
        {!found && [["ش", 0, -92], ["ج", 0, 98], ["ق", -94, 3], ["غ", 94, 3]].map(([d, x, y]) => <text key={d} x={x} y={y} textAnchor="middle" className="remas-b-born__dir">{d}</text>)}
      </svg>
      {found
        ? <div className="remas-pop" role="status"><p className="remas-b-born__big">{BIRTH_SKY.title}</p><p className="remas-b-line">{BIRTH_SKY.star}</p></div>
        : <p className="remas-card__foot">{BIRTH_SKY.hint}</p>}
      <button className="remas-b-main" onClick={find}>{found ? "رجّعي السماء كاملة" : "وين نجمتي؟"}</button>
    </section>
  );
}

/* ── A quiz she can't fail ──────────────────────────────────────────── */
function Quiz({ hearts, onDone }: { hearts: Props["hearts"]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [reply, setReply] = useState<string | null>(null);
  const [dodged, setDodged] = useState(false);
  const end = i >= QUIZ.length;
  const next = () => {
    setReply(null); setDodged(false); setI(i + 1);
    if (i + 1 === QUIZ.length) { confetti(90); track("bday-quiz"); onDone(); }
  };
  return (
    <section className="remas-card" id="b-quiz">
      <p className="remas-card__title">اختبار العشرين</p>
      {end ? (
        <div className="remas-b-grade remas-pop">
          <b dir="ltr">20/20</b>
          <p>ناجحة بامتياز، والمصحح منحاز لك من البداية.</p>
          <button className="remas-b-link" onClick={() => setI(0)}>أعيدي الاختبار</button>
        </div>
      ) : (
        <>
          <p className="remas-b-q"><small>{i + 1} من {QUIZ.length}</small>{QUIZ[i].q}</p>
          <div className="remas-b-options">
            {QUIZ[i].options.map(o => (
              <button key={o.text} disabled={!!reply || (o.dodge && dodged)} className={o.dodge && dodged ? "is-gone" : ""}
                onClick={(e) => { if (o.dodge) { setDodged(true); return; } setReply(o.reply); hearts(e.clientX, e.clientY, 5); }}>
                {o.dodge && dodged ? "هالخيار انحذف لعدم صحته" : o.text}
              </button>
            ))}
          </div>
          {reply && <div className="remas-b-reply" role="status"><p>{reply}</p><button className="remas-b-main" onClick={next}>{i + 1 === QUIZ.length ? "النتيجة" : "التالي"}</button></div>}
        </>
      )}
    </section>
  );
}

/* ── Her night, her choices ─────────────────────────────────────────── */
function Night({ saved, onSend }: { saved?: Record<string, string>; onSend: (n: Record<string, string>) => void }) {
  const [pick, setPick] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState(false);
  const full = NIGHT.every(r => pick[r.id]);
  if (saved && !edit) return (
    <section className="remas-card" id="b-night">
      <p className="remas-card__title">تذكرة ليلتك</p>
      <div className="remas-b-ticket remas-pop">
        <p>تسمح هذي التذكرة لـ<b>ريماس</b> بليلة على مزاجها بالكامل</p>
        <dl>{NIGHT.map(r => <div key={r.id}><dt>{r.title}</dt><dd>{saved[r.id]}</dd></div>)}</dl>
        <small>المرافق: علي. صالحة لأي ليلة تختارينها.</small>
      </div>
      <p className="remas-card__foot">وصلت لعلي. <button className="remas-b-link" onClick={() => { setPick(saved); setEdit(true); }}>غيّري اختياراتك</button></p>
    </section>
  );
  return (
    <section className="remas-card" id="b-night">
      <p className="remas-card__title">رتّبي ليلتك</p>
      <p className="remas-card__hint">اختاري، والباقي علي.</p>
      {NIGHT.map(r => (
        <div key={r.id} className="remas-b-ask" role="group" aria-label={r.title}>
          <p>{r.title}</p>
          <div>{r.options.map(o => <button key={o} className="remas-b-chip" aria-pressed={pick[r.id] === o} onClick={() => setPick(x => ({ ...x, [r.id]: o }))}>{o}</button>)}</div>
        </div>
      ))}
      <button className="remas-b-main" disabled={!full} onClick={() => { onSend(pick); setEdit(false); }}>أرسليها لعلي</button>
    </section>
  );
}

/* ── A card she can keep ────────────────────────────────────────────── */
const THEMES = [
  { name: "ليل", sky: ["#02050d", "#10203d", "#24365a"], sea: "#0a1428", ink: "#f3e6c4", moon: "#fbf4e2" },
  { name: "ورد", sky: ["#3b1c2c", "#8a4a58", "#e8a7a5"], sea: "#5d2f3f", ink: "#fff1ea", moon: "#ffe9d6" },
  { name: "شروق", sky: ["#23406f", "#7fa9da", "#f6d9a8"], sea: "#2b5488", ink: "#fffaf0", moon: "#fff4d2" },
];
async function drawCard(theme: number, line: string, age: number) {
  await Promise.all(["900 200px \"Thmanyah Serif\"", "400 40px \"Thmanyah Sans\""].map(f => document.fonts.load(f, "ريماس 20").catch(() => [])));
  const T = THEMES[theme], W = 1080, H = 1350, hz = 900;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  T.sky.forEach((x, i) => sky.addColorStop(i / 2, x));
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  g.fillStyle = T.ink;
  for (let i = 0; i < 110; i++) { g.globalAlpha = 0.15 + rnd(i + 7) * 0.6; g.beginPath(); g.arc(rnd(i) * W, rnd(i + 300) * hz * 0.6, 1 + rnd(i + 50) * 2, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = T.moon; g.beginPath(); g.arc(W / 2, 270, 120, 0, 7); g.fill();
  g.fillStyle = T.sea; g.fillRect(0, hz, W, H - hz);
  g.fillStyle = T.moon;
  for (let i = 0; i < 90; i++) { const d = i / 90, w = (20 + d * 200) * (0.3 + rnd(i)); g.globalAlpha = 0.55 * (1 - d) + 0.05; g.fillRect(W / 2 + (rnd(i + 90) - 0.5) * (120 + d * 420) - w / 2, hz + 6 + d * d * (H - hz), w, 3 + d * 4); }
  g.globalAlpha = 1;
  g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
  g.fillStyle = "#23304a"; g.font = "900 120px \"Thmanyah Serif\", serif"; g.fillText(String(age), W / 2, 272);
  g.fillStyle = T.ink; g.font = "900 230px \"Thmanyah Serif\", serif"; g.fillText("ريماس", W / 2, 590);
  g.font = "400 46px \"Thmanyah Sans\", sans-serif"; g.fillText("كل عام وانتِ بخير", W / 2, 790);
  let size = 54;
  do { g.font = `700 ${size}px "Thmanyah Serif", serif`; size -= 2; } while (g.measureText(line).width > W - 140 && size > 24);
  g.fillText(line, W / 2, 1130);
  g.font = "700 42px \"Thmanyah Serif\", serif"; g.fillText("من علي", W / 2, 1205);
  g.globalAlpha = 0.75; g.direction = "ltr"; g.font = "400 32px \"Thmanyah Sans\", sans-serif"; g.fillText("26 · 12 · 2026", W / 2, 1280);
  return new Promise<Blob | null>(done => c.toBlob(done, "image/png"));
}

function Card({ age, onDone }: { age: number; onDone: () => void }) {
  const [theme, setTheme] = useState(0);
  const [line, setLine] = useState("سنتي الأحلى تبدأ الليلة");
  const [img, setImg] = useState<{ url: string; blob: Blob } | null>(null);
  useEffect(() => {
    let off = false, url = "";
    const t = setTimeout(async () => {
      const blob = await drawCard(theme, line.trim(), age);
      if (off || !blob) return;
      url = URL.createObjectURL(blob);
      setImg({ url, blob });
    }, 250);
    return () => { off = true; clearTimeout(t); if (url) setTimeout(() => URL.revokeObjectURL(url), 2000); };
  }, [theme, line, age]);
  const keep = async () => {
    if (!img) return;
    const file = new File([img.blob], "remas-20.png", { type: "image/png" });
    track("bday-card", THEMES[theme].name);
    onDone();
    /* phones: the share sheet has "Save Image"; computers: a normal download */
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = document.createElement("a");
    a.href = img.url; a.download = file.name; a.click();
  };
  return (
    <section className="remas-card" id="b-card">
      <p className="remas-card__title">بطاقة للذكرى</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="remas-b-card">{img && <img src={img.url} alt={`بطاقة عيد ميلاد ريماس: ${line}`} />}</div>
      <div className="remas-b-picks"><div role="group" aria-label="لون البطاقة">
        {THEMES.map((x, i) => <button key={x.name} className="remas-b-chip" aria-pressed={i === theme} onClick={() => setTheme(i)}><i style={{ background: `linear-gradient(${x.sky.join(",")})` }} />{x.name}</button>)}
      </div></div>
      <input className="remas-input" value={line} maxLength={45} onChange={(e) => setLine(e.target.value)} aria-label="الجملة اللي على البطاقة" />
      <button className="remas-b-main" onClick={keep} disabled={!img}>احفظي البطاقة</button>
    </section>
  );
}

/* ── The letter ─────────────────────────────────────────────────────── */
function Letter({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="remas-card remas-b-letter" id="b-letter">
      {!open ? (
        <button className="remas-b-envelope" onClick={() => { setOpen(true); track("bday-letter"); onDone(); }}>
          <svg viewBox="0 0 220 140" aria-hidden><rect x="4" y="4" width="212" height="132" rx="5" fill="#f3e6c4" /><path d="M4 134 L86 66 M216 134 L134 66" stroke="#cdb98a" strokeWidth="1.5" /><path d="M5 6 L110 88 L215 6" fill="#ecdcb4" stroke="#cdb98a" strokeWidth="1.5" /><circle cx="110" cy="84" r="17" fill="#b8504e" /><path d="M110 92 c-14 -8 -8 -17 0 -11 c8 -6 14 3 0 11z" fill="#f0bcba" /></svg>
          <span>رسالة العشرين. اكسري الختم</span>
        </button>
      ) : (
        <div className="remas-b-paper">{BDAY_LETTER.map((x, i) => <p key={i} style={{ animationDelay: `${0.3 + i * 0.9}s` }}>{x}</p>)}</div>
      )}
    </section>
  );
}

/* ── The tab ────────────────────────────────────────────────────────── */
export function Birthday({ now, age, born, saved, onSave, hearts, hushSong }: Props) {
  const { playing, play } = useMusicBox(hushSong);
  const [opening, setOpening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const done = saved.done ?? [];
  const withDone = (s: BdaySave, id: string): BdaySave => (s.done?.includes(id) ? s : { ...s, done: [...(s.done ?? []), id] });
  const mark = (id: string) => onSave(s => withDone(s, id));
  const all = STEPS.every(s => done.includes(s.id));

  if (!saved.opened) return <Gift onOpen={() => {
    if (opening) return;
    setOpening(true);
    play(); confetti(200); track("bday-gift");
    timer.current = setTimeout(() => onSave(s => ({ ...s, opened: true })), 1100);
  }} />;

  const secs = Math.max(0, Math.floor((now.getTime() - born) / 1000));
  return (
    <div className="remas-b" role="tabpanel" aria-label="عيد ميلادك">
      <section className="remas-card remas-b-hero">
        <p className="remas-b-hero__num" aria-hidden>{age}</p>
        <h2>كل عام وانتِ بخير يا ريماس</h2>
        <p className="remas-b-hero__from">من علي 💙</p>
        <p className="remas-b-hero__secs"><b dir="ltr">{secs.toLocaleString("en-US")}</b> ثانية من يوم ميلادك، وكل وحدة فيها أحلى من اللي قبلها</p>
        <div className="remas-b-row">
          <button className="remas-ghost" onClick={play}>{playing ? "⏸ وقّفي اللحن" : "🎶 لحن الميلاد"}</button>
          <button className="remas-ghost" onClick={() => confetti(200)}>🎉 احتفلي</button>
        </div>
        <nav className="remas-b-steps" aria-label="هدايا اليوم">
          {STEPS.map(s => (
            <button key={s.id} className={done.includes(s.id) ? "is-done" : ""} onClick={() => document.getElementById(`b-${s.id}`)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" })}>
              <span aria-hidden>{done.includes(s.id) ? "✓" : s.icon}</span>{s.name}
            </button>
          ))}
        </nav>
        <p className="remas-card__foot">{all ? "خلصتيهم كلهم، وآخر هدية تنتظرك تحت 🎁" : `جربتي ${done.length} من ${STEPS.length}. لما تخلصينهم تنفتح هدية أخيرة.`}</p>
      </section>

      <Cake age={age} onDone={() => mark("cake")} hearts={hearts} melody={() => { if (!playing) play(); }} />
      <Sky age={age} onDone={() => mark("sky")} />
      <Balloons popped={saved.balloons ?? []} onPop={(i, e) => {
        hearts(e.clientX, e.clientY, 4, ["💥", "✨", "🤍"]);
        const last = (saved.balloons?.length ?? 0) + 1 === BALLOON_WORDS.length;
        onSave(s => {
          const next = { ...s, balloons: [...new Set([...(s.balloons ?? []), i])] };
          return next.balloons.length === BALLOON_WORDS.length ? withDone(next, "balloons") : next;
        });
        if (last) { confetti(); track("bday-balloons"); }
      }} />
      <Moons age={age} born={born} onDone={() => mark("moon")} />
      <BirthSky onDone={() => mark("stars")} hearts={hearts} />
      <Quiz hearts={hearts} onDone={() => mark("quiz")} />
      <Night saved={saved.night} onSend={(night) => {
        onSave(s => withDone({ ...s, night }, "night"));
        track("bday-night", NIGHT.map(r => night[r.id]).join("، "));
        confetti(90);
      }} />
      <Card age={age} onDone={() => mark("card")} />
      <Letter onDone={() => mark("letter")} />
      {all && (
        <section className="remas-card remas-pop">
          <p className="remas-card__title">آخر هدية</p>
          <p className="remas-capsule__text">{FINAL_GIFT}</p>
        </section>
      )}
    </div>
  );
}
