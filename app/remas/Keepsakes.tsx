"use client";

import { useState } from "react";

import { save, shortDate, track } from "./client";

export interface Note { id: number; text: string }
export interface Answer { day: number; q: string; a: string }
export interface Plan { id: number; text: string; done: boolean }

const QUESTIONS = [
  "وش أكثر شي ضحّكك هالأسبوع؟",
  "لو نسافر بكرة، وين تبين نروح؟",
  "وش أول شي لاحظتيه فيني؟",
  "وش الأغنية اللي تذكّرك فينا؟",
  "وش أمنيتك لسنتك الجديدة؟",
  "وش أحلى هدية جتك بحياتك؟",
  "متى آخر مرة حسّيتي إنك فخورة بنفسك؟",
  "وش الشي اللي تبيني أسويه أكثر؟",
  "وش أكلة ما تملّين منها أبد؟",
  "لو يومك مثالي، كيف يبدأ؟",
  "وش ذكرى لنا تبين تعيشينها مرة ثانية؟",
  "وش الشي اللي يهدّيك لما تكونين متضايقة؟",
  "بحر ولا جبل؟ وليش؟",
  "وش حلم ما قلتيه لأحد؟",
  "وش كلمة مني تفرّحك؟",
  "لو نفتح مشروع سوا، وش بيكون؟",
  "وش فيلم لازم نشوفه سوا؟",
  "وش عادة فيني تضحّكك؟",
  "كيف تتخيلينا بعد عشر سنين؟",
  "وش الشي الصغير اللي يسعدك دايم؟",
];

const PLAN_IDEAS = ["نشوف الشروق على البحر", "نطبخ عشاء سوا", "نسافر مكان ما رحناه"];

/* same day for everyone in Riyadh (UTC+3) */
const riyadhDay = (now: Date) => Math.floor((now.getTime() + 3 * 3_600_000) / 86_400_000);

export function DailyQuestion({ now, answers, onChange, ready }: { now: Date | null; answers: Answer[]; onChange: (a: Answer[]) => void; ready: boolean }) {
  const [draft, setDraft] = useState("");
  if (!now) return null;
  const day = riyadhDay(now);
  const q = QUESTIONS[day % QUESTIONS.length];
  const today = answers.find(a => a.day === day);
  const past = answers.filter(a => a.day !== day);
  const send = () => {
    const a = draft.trim();
    if (!a) return;
    const next = [{ day, q, a }, ...answers].slice(0, 60);
    onChange(next); save("answers", next); track("answer", `${q} ← ${a}`); setDraft("");
  };
  return (
    <section className="remas-card remas-keep remas-daily">
      <p className="remas-card__title">سؤال اليوم</p>
      <p className="remas-keep__q">{today?.q ?? q}</p>
      {today ? (
        <>
          <p className="remas-keep__a remas-pop">{today.a}</p>
          <p className="remas-card__foot">وصلني جوابك 💙 بكرة فيه سؤال جديد.</p>
        </>
      ) : (
        <>
          <textarea className="remas-input" rows={2} maxLength={400} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="جاوبي بصراحة..." aria-label="جوابك" />
          <button className="remas-ghost" onClick={send} disabled={!ready || !draft.trim()}>أرسلي الجواب</button>
        </>
      )}
      {past.length > 0 && (
        <details className="remas-keep__past">
          <summary>أجوبتك السابقة ({past.length})</summary>
          <ul>{past.map(p => <li key={p.day}><small>{p.q}</small><p>{p.a}</p></li>)}</ul>
        </details>
      )}
    </section>
  );
}

export function Notebook({ notes, onChange, ready }: { notes: Note[]; onChange: (n: Note[]) => void; ready: boolean }) {
  const [draft, setDraft] = useState("");
  const put = (next: Note[]) => { onChange(next); save("notes", next); };
  const add = () => {
    const text = draft.trim();
    if (!text || notes.length >= 40) return;
    put([{ id: Date.now(), text }, ...notes]); track("note", text); setDraft("");
  };
  return (
    <section className="remas-card remas-keep remas-notebook">
      <p className="remas-card__title">دفتر ريماس</p>
      <p className="remas-card__hint">اكتبي اللي بخاطرك: ذكرى، فكرة، فضفضة. ينحفظ لك هنا، وعلي يقراه.</p>
      <textarea className="remas-input" rows={3} maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="اليوم..." aria-label="صفحة جديدة" />
      <button className="remas-ghost" onClick={add} disabled={!ready || !draft.trim() || notes.length >= 40}>احفظيها بالدفتر</button>
      {notes.length >= 40 && <p className="remas-card__foot">امتلى الدفتر. احذفي صفحة عشان تكتبين جديد.</p>}
      {notes.length > 0 && (
        <ul className="remas-keep__notes">
          {notes.map(n => (
            <li key={n.id}>
              <p>{n.text}</p>
              <div><time>{shortDate(n.id)}</time><button onClick={() => put(notes.filter(x => x.id !== n.id))}>حذف</button></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Plans({ plans, onChange, ready }: { plans: Plan[]; onChange: (p: Plan[]) => void; ready: boolean }) {
  const [draft, setDraft] = useState("");
  const put = (next: Plan[]) => { onChange(next); save("plans", next); };
  const add = (raw: string) => {
    const text = raw.trim();
    if (!text || plans.length >= 40) return;
    put([...plans, { id: Date.now(), text, done: false }]); track("plan", text);
  };
  const toggle = (p: Plan) => {
    put(plans.map(x => (x.id === p.id ? { ...x, done: !x.done } : x)));
    if (!p.done) track("plan-done", p.text);
  };
  const ideas = PLAN_IDEAS.filter(i => !plans.some(p => p.text === i));
  return (
    <section className="remas-card remas-keep remas-plans">
      <p className="remas-card__title">أشياء نسويها سوا</p>
      {plans.length > 0 && (
        <ul className="remas-keep__plans">
          {plans.map(p => (
            <li key={p.id} className={p.done ? "remas-keep__done" : ""}>
              <label><input type="checkbox" checked={p.done} disabled={!ready} onChange={() => toggle(p)} /><span>{p.text}</span></label>
              <button onClick={() => put(plans.filter(x => x.id !== p.id))} aria-label={`حذف ${p.text}`}>✕</button>
            </li>
          ))}
        </ul>
      )}
      <form className="remas-field" onSubmit={(e) => { e.preventDefault(); add(draft); setDraft(""); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={100} placeholder="وش ودّك نسوي؟" aria-label="خطة جديدة" />
        <button className="remas-ghost" disabled={!ready || !draft.trim()}>أضيفيها</button>
      </form>
      {ideas.length > 0 && (
        <div className="remas-keep__ideas">{ideas.map(i => <button key={i} disabled={!ready} onClick={() => add(i)}>+ {i}</button>)}</div>
      )}
    </section>
  );
}
