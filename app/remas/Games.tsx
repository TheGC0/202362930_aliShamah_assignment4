"use client";

import { useEffect, useRef, useState } from "react";

import { save, track } from "./client";

export interface Scores { memory?: number; hearts?: number; xo?: number }
interface GameProps { scores: Scores; record: (s: Scores) => void }

/* ── Memory: match the sea pairs ── */
const FACES = ["🐚", "🌙", "🐬", "💙", "⛵", "🐱"];
function deck() {
  const d = [...FACES, ...FACES];
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

function Memory({ scores, record }: GameProps) {
  const [cards, setCards] = useState<string[]>(deck);
  const [up, setUp] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const won = done.length === cards.length;

  const flip = (i: number) => {
    if (up.length === 2 || up.includes(i) || done.includes(i)) return;
    const next = [...up, i];
    setUp(next);
    if (next.length < 2) return;
    const m = moves + 1;
    setMoves(m);
    if (cards[next[0]] === cards[next[1]]) {
      const all = [...done, ...next];
      setDone(all); setUp([]);
      if (all.length === cards.length) {
        track("game", `الذاكرة: خلصتها في ${m} محاولة`);
        if (!scores.memory || m < scores.memory) record({ memory: m });
      }
    } else timer.current = setTimeout(() => setUp([]), 800);
  };
  const again = () => { setCards(deck()); setUp([]); setDone([]); setMoves(0); };

  return (
    <>
      <p className="remas-card__hint">طلّعي كل اثنين متشابهين بأقل محاولات.</p>
      <div className="remas-memory">
        {cards.map((c, i) => {
          const shown = up.includes(i) || done.includes(i);
          return <button key={i} className={`${shown ? "is-up" : ""} ${done.includes(i) ? "is-done" : ""}`} onClick={() => flip(i)} aria-label={shown ? c : `بطاقة ${i + 1}`}>{shown ? c : ""}</button>;
        })}
      </div>
      <p className="remas-game__line" role="status">
        {won ? `خلصتيها في ${moves} محاولة 💙` : `المحاولات: ${moves}`}{scores.memory ? ` · أفضل نتيجة: ${scores.memory}` : ""}
      </p>
      {won && <button className="remas-ghost" onClick={again}>مرة ثانية</button>}
    </>
  );
}

/* ── Catch the hearts, dodge the work ── */
const ROUND = 30;
interface Drop { id: number; x: number; face: string; pts: number; dur: number }

function CatchHearts({ scores, record }: GameProps) {
  const [left, setLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [played, setPlayed] = useState(false);
  const live = useRef({ id: 0, score: 0 });
  const latest = useRef({ scores, record });
  useEffect(() => { latest.current = { scores, record }; });
  const playing = left > 0;

  useEffect(() => {
    if (!playing) return;
    const spawn = setInterval(() => {
      const r = Math.random();
      const [face, pts] = r < 0.2 ? ["💼", -3] as const : r < 0.3 ? ["💎", 3] as const : ["💙", 1] as const;
      const id = ++live.current.id;
      setDrops(d => [...d, { id, face, pts, x: 4 + Math.random() * 80, dur: 2.2 + Math.random() * 1.6 }]);
    }, 480);
    const clock = setInterval(() => setLeft(l => l - 1), 1000);
    return () => {
      clearInterval(spawn); clearInterval(clock);
      setDrops([]);
    };
  }, [playing]);

  const wasPlaying = useRef(false);
  useEffect(() => {
    if (wasPlaying.current && !playing) {
      const s = live.current.score;
      track("game", `صيد القلوب: ${s} نقطة`);
      if (s > (latest.current.scores.hearts ?? 0)) latest.current.record({ hearts: s });
    }
    wasPlaying.current = playing;
  }, [playing]);

  const start = () => { live.current.score = 0; setScore(0); setPlayed(true); setLeft(ROUND); };
  const hit = (d: Drop) => {
    live.current.score = Math.max(0, live.current.score + d.pts);
    setScore(live.current.score);
    setDrops(x => x.filter(y => y.id !== d.id));
  };

  return (
    <>
      <p className="remas-card__hint">اصطادي القلوب 💙 والألماس 💎، وانتبهي من الشغل 💼 لأنه ينقّصك 3.</p>
      <div className="remas-catch">
        {drops.map(d => (
          <button key={d.id} style={{ left: `${d.x}%`, animationDuration: `${d.dur}s` }} onPointerDown={() => hit(d)}
            onAnimationEnd={() => setDrops(x => x.filter(y => y.id !== d.id))} aria-label={d.face}>{d.face}</button>
        ))}
        {!playing && (
          <div className="remas-catch__start">
            {played && <p>جمعتي {score} نقطة</p>}
            <button className="remas-ghost" onClick={start}>{played ? "مرة ثانية" : "ابدئي"}</button>
          </div>
        )}
      </div>
      <p className="remas-game__line">{playing ? `${left} ثانية · ${score} نقطة` : "30 ثانية"}{scores.hearts ? ` · أفضل نتيجة: ${scores.hearts}` : ""}</p>
    </>
  );
}

/* ── XO against Ali ── */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
type Cell = "her" | "ali" | null;
const winner = (b: Cell[]) => { for (const [x, y, z] of LINES) if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x]; return null; };

function XO({ scores, record }: GameProps) {
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [thinking, setThinking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const won = winner(board);
  const over = !!won || board.every(Boolean);

  const finish = (b: Cell[]) => {
    const w = winner(b);
    if (w === "her") { track("game", "إكس أو: فازت عليك"); record({ xo: (scores.xo ?? 0) + 1 }); }
    else if (w === "ali") track("game", "إكس أو: فزت عليها");
    else if (b.every(Boolean)) track("game", "إكس أو: تعادل");
    else return false;
    return true;
  };
  const play = (i: number) => {
    if (board[i] || over || thinking) return;
    const b = [...board]; b[i] = "her";
    setBoard(b);
    if (finish(b)) return;
    setThinking(true);
    timer.current = setTimeout(() => {
      const free = b.flatMap((c, k) => (c ? [] : [k]));
      /* Ali takes a win or block only half the time: he is easily distracted by her */
      const smart = Math.random() < 0.5
        ? free.find(k => { const t = [...b]; t[k] = "ali"; return winner(t); }) ?? free.find(k => { const t = [...b]; t[k] = "her"; return winner(t); })
        : undefined;
      const n = [...b]; n[smart ?? free[Math.floor(Math.random() * free.length)]] = "ali";
      setBoard(n); setThinking(false); finish(n);
    }, 600);
  };

  return (
    <>
      <p className="remas-card__hint">انتِ 💙 وعلي 🌊. وعلي يسرح فيك وينسى يلعب.</p>
      <div className="remas-xo" dir="ltr">
        {board.map((c, i) => <button key={i} onClick={() => play(i)} aria-label={c ? (c === "her" ? "انتِ" : "علي") : `خانة ${i + 1}`}>{c === "her" ? "💙" : c === "ali" ? "🌊" : ""}</button>)}
      </div>
      <p className="remas-game__line" role="status">
        {won === "her" ? "فزتي! وعلي مبسوط إنه خسر 😌" : won === "ali" ? "فاز علي بالغلط، ويعتذر" : over ? "تعادل، مثل ما حبنا متعادل 💙" : thinking ? "علي يفكر..." : "دورك"}
        {scores.xo ? ` · فوزك: ${scores.xo}` : ""}
      </p>
      {over && <button className="remas-ghost" onClick={() => setBoard(Array(9).fill(null))}>مرة ثانية</button>}
    </>
  );
}

const GAMES = [["hearts", "صيد القلوب"], ["memory", "الذاكرة"], ["xo", "إكس أو"]] as const;

export function Games({ scores, onChange, ready }: { scores: Scores; onChange: (s: Scores) => void; ready: boolean }) {
  const [game, setGame] = useState<typeof GAMES[number][0]>("hearts");
  const record = (s: Scores) => {
    const next = { ...scores, ...s };
    onChange(next);
    if (ready) save("games", next);
  };
  const props = { scores, record };
  return (
    <section className="remas-card remas-games" id="remas-games">
      <p className="remas-card__title">ألعاب ريماس</p>
      <div className="remas-games__tabs">
        {GAMES.map(([id, name]) => <button key={id} aria-pressed={game === id} onClick={() => setGame(id)}>{name}</button>)}
      </div>
      {game === "hearts" ? <CatchHearts {...props} /> : game === "memory" ? <Memory {...props} /> : <XO {...props} />}
    </section>
  );
}
