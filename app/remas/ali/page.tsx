import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EVENTS_KEY, MESSAGES_KEY, PINGS_KEY, remasDb, SANDS_KEY, STATE_KEY, UPDATES_KEY, type RemasEvent, type RemasPing, type RemasUpdate } from "@/lib/remas-db";
import { LABELS } from "@/lib/remas-labels";

import type { Scores } from "../Games";
import type { Answer, Note, Plan } from "../Keepsakes";
import { UPDATES } from "../updates";
import { deletePing, deleteUpdate, postUpdate, sendPing } from "./actions";
import { Refresher } from "./Refresher";
import "./dash.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة ريماس",
  robots: { index: false, follow: false },
};

const COUPON_NAMES: Record<string, string> = {
  dinner: "🍽️ عشاء على حسابي", right: "⚖️ انتِ صح وأنا غلط", movie: "🎬 انتِ تختارين الفيلم",
  hug: "🫂 حضن طويل", choco: "🍫 توصيل شوكولاتة", day: "📵 يوم جوالي مقفّل",
};

const TZ = "Asia/Riyadh";
const fmtTime = (t: number) =>
  new Date(t).toLocaleString("ar-SA-u-nu-latn-ca-gregory", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function ago(t: number, now: number) {
  const m = Math.round((now - t) / 60_000);
  if (m < 1) return "الحين";
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

const dayKey = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: TZ });
const dayLabel = (t: number) => new Date(t).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { timeZone: TZ, day: "numeric", month: "short" });

function duration(sec: number) {
  if (sec < 60) return `${sec} ث`;
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} د` : `${Math.floor(m / 60)} س ${m % 60} د`;
}

export default async function RemasDashboard({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const secret = process.env.REMAS_ADMIN_KEY;
  if (!secret || key !== secret) notFound();

  const db = remasDb();
  if (!db) return <div className="dash-root"><p className="dash-empty">قاعدة البيانات مو متصلة.</p></div>;

  const [state, rawEvents, messages, sandMap, posted, pingMap] = await Promise.all([
    db.hgetall<Record<string, unknown>>(STATE_KEY),
    db.lrange<RemasEvent | string>(EVENTS_KEY, 0, 2999),
    db.lrange<RemasEvent>(MESSAGES_KEY, 0, -1),
    db.hgetall<Record<string, string>>(SANDS_KEY),
    db.lrange<RemasUpdate>(UPDATES_KEY, 0, 49),
    db.hgetall<Record<string, RemasPing>>(PINGS_KEY),
  ]);
  const st = state ?? {};
  const events: RemasEvent[] = rawEvents.map(e => (typeof e === "string" ? (JSON.parse(e) as RemasEvent) : e));
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const stock = arr<number>(st.stock);
  const lanterns = arr<{ id: number; text: string }>(st.lanterns);
  const coupons = arr<string>(st.coupons);
  const capsule = st.capsule && typeof st.capsule === "object" ? (st.capsule as { text: string; opens: number }) : null;
  const opens = events.filter(e => e.type === "open");
  const lastSeen = events[0]?.t;
  const lastMood = events.find(e => e.type === "mood");
  /* saved messages, plus any older ones that exist only in the activity log */
  const boats = [...messages, ...events.filter(e => e.type === "boat" && !messages.some(m => m.t === e.t))].filter(e => e.type === "boat").sort((a, b) => b.t - a.t);
  const pings = Object.values(pingMap ?? {}).sort((a, b) => b.t - a.t);
  const bdayMsgs = messages.filter(m => m.type === "bday-wish" || m.type === "bday-night");
  const replies = messages.filter(m => m.type === "reply");
  const sands = Object.entries(sandMap ?? {}).map(([id, image]) => ({ id: Number(id), image })).sort((a, b) => b.id - a.id);
  const notes = arr<Note>(st.notes);
  const answers = arr<Answer>(st.answers);
  const plans = arr<Plan>(st.plans);
  const games = (st.games && typeof st.games === "object" ? st.games : {}) as Scores;
  const favs = arr<string>(st.favs);
  const seen = arr<string>(st.seenUpdates);
  const unseen = [...posted, ...UPDATES].filter(u => !seen.includes(u.id)).length;

  const visits = events.filter(e => e.type === "visit");
  const totalSec = visits.reduce((n, e) => n + (Number(e.detail) || 0), 0);
  const daysVisited = new Set(opens.map(e => dayKey(e.t))).size;
  const today = dayKey(now);
  const todaySec = visits.filter(e => dayKey(e.t) === today).reduce((n, e) => n + (Number(e.detail) || 0), 0);

  /* actions per day, last 14 days */
  const perDay = new Map<string, number>();
  const perType = new Map<string, number>();
  for (const e of events) {
    if (e.type === "visit") continue;
    perDay.set(dayKey(e.t), (perDay.get(dayKey(e.t)) ?? 0) + 1);
    if (e.type !== "open") perType.set(e.type, (perType.get(e.type) ?? 0) + 1);
  }
  const days = Array.from({ length: 14 }, (_, i) => {
    const t = now - (13 - i) * 86_400_000;
    return { t, n: perDay.get(dayKey(t)) ?? 0 };
  });
  const maxDay = Math.max(1, ...days.map(d => d.n));
  const top = [...perType].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxTop = Math.max(1, ...top.map(x => x[1]));
  const moods = events.filter(e => e.type === "mood").slice(0, 10);
  const online = lastSeen ? now - lastSeen < 5 * 60_000 : false;

  const tiles = [
    { label: "آخر ظهور", value: lastSeen ? ago(lastSeen, now) : "ما فتحتها للحين", sub: lastSeen ? fmtTime(lastSeen) : "" },
    { label: "مرات الفتح", value: String(opens.length), sub: opens[0]?.detail ? `آخر مرة ${opens[0].detail}` : opens[opens.length - 1] ? `أول مرة: ${fmtTime(opens[opens.length - 1].t)}` : "" },
    { label: "وقتها في الصفحة", value: totalSec ? duration(totalSec) : "—", sub: todaySec ? `اليوم: ${duration(todaySec)}` : "" },
    { label: "أيام زارت فيها", value: String(daysVisited), sub: "" },
    { label: "آخر مزاج", value: lastMood?.detail ?? "—", sub: lastMood ? ago(lastMood.t, now) : "" },
    { label: "سهم علي", value: stock.length ? stock[stock.length - 1].toFixed(1) : "100.0", sub: stock.length > 1 ? `${stock.length - 1} تحديث` : "ما تغيّر" },
    { label: "اللؤلؤ", value: `${arr(st.pearls).length} / 5`, sub: "" },
    { label: "نجوم القلب", value: `${arr(st.stars).length} / 18`, sub: "" },
    { label: "«تحبيني؟»", value: st.saidYes === true ? "ايه 💙" : "ما جاوبت", sub: "" },
    { label: "ضغطات الحب", value: String(typeof st.love === "number" ? st.love : 0), sub: "ضغطات على البحر" },
    { label: "الصدف", value: `${arr(st.reasons).length}`, sub: "من «ليش أحبك»" },
    { label: "أفضل صيد قلوب", value: String(games.hearts ?? "—"), sub: "" },
    { label: "أقل محاولات بالذاكرة", value: String(games.memory ?? "—"), sub: "" },
    { label: "فوزها عليك", value: String(games.xo ?? 0), sub: "إكس أو" },
    { label: "رسومها", value: String(sands.length), sub: "على الرمل" },
    { label: "الجديد", value: unseen ? `${unseen} ما شافته` : "شافت الكل", sub: "" },
  ];

  return (
    <div className="dash-root" dir="rtl" lang="ar">
      <Refresher />
      <main className="dash-main">
        <header className="dash-head">
          <div>
            <p className="dash-kicker">لوحة علي</p>
            <h1>ريماس</h1>
          </div>
          <span className={`dash-live ${online ? "dash-live--on" : ""}`}>{online ? "موجودة الحين" : "مو موجودة"}</span>
        </header>

        <section className="dash-card dash-ping">
          <div className="dash-ping__head">
            <h2>رسالة تطلع لها 💌</h2>
            <span>{online ? "موجودة الحين، بتطلع لها خلال ثواني" : "مو موجودة، بتشوفها أول ما تفتح الصفحة"}</span>
          </div>
          <form action={sendPing} className="dash-form">
            <input type="hidden" name="key" value={secret} />
            <textarea name="text" required rows={2} maxLength={500} placeholder="اكتب لها..." aria-label="الرسالة" />
            <button>أرسلها</button>
          </form>
          {pings.length > 0 && (
            <ul className="dash-list dash-posted">
              {pings.map(p => {
                const later = pings.find(x => x.t > p.t)?.t ?? Infinity;
                const reply = replies.filter(r => r.t > p.t && r.t < later).at(-1);
                return (
                  <li key={p.id}>
                    <span>
                      {p.text}
                      <small> · {p.seen ? `شافتها ${fmtTime(p.seen)}` : "ما شافتها للحين"}</small>
                      {reply && <span className="dash-ping__reply">ردّت: {reply.detail}</span>}
                    </span>
                    <form action={deletePing}>
                      <input type="hidden" name="key" value={secret} />
                      <input type="hidden" name="id" value={p.id} />
                      <button>حذف</button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="dash-tiles">
          {tiles.map(t => (
            <div key={t.label} className="dash-tile">
              <span className="dash-tile__label">{t.label}</span>
              <b className="dash-tile__value">{t.value}</b>
              {t.sub && <span className="dash-tile__sub">{t.sub}</span>}
            </div>
          ))}
        </section>

        <div className="dash-grid">
          <section className="dash-card dash-card--two">
            <h2>نشاطها آخر 14 يوم</h2>
            <div className="dash-bars">
              {days.map((d, i) => (
                <div key={d.t} className="dash-bar" tabIndex={0} aria-label={`${dayLabel(d.t)}: ${d.n}`}>
                  <span className="dash-bar__tip">{dayLabel(d.t)} · {d.n}</span>
                  <span className="dash-bar__plot"><i style={{ height: `${(d.n / maxDay) * 100}%` }} /></span>
                  <small>{i % 3 === 1 ? dayLabel(d.t) : ""}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="dash-card">
            <h2>أكثر شي تسويه</h2>
            {top.length === 0 ? <p className="dash-empty">ما فيه نشاط للحين.</p> : (
              <ul className="dash-top">
                {top.map(([type, n]) => (
                  <li key={type}>
                    <div><span>{LABELS[type]?.text ?? type}</span><b>{n}</b></div>
                    <i style={{ width: `${(n / maxTop) * 100}%` }} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="dash-card dash-card--wide">
            <h2>رسومها على الرمل 🏖️</h2>
            {sands.length === 0 ? <p className="dash-empty">ما حفظت رسمة للحين.</p> : (
              <div className="dash-sands">
                {sands.map(d => (
                  <figure key={d.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image} alt={`رسمة ${fmtTime(d.id)}`} />
                    <figcaption>{fmtTime(d.id)}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section className="dash-card">
            <h2>دفترها 📔</h2>
            {notes.length === 0 ? <p className="dash-empty">ما كتبت شي للحين.</p> : (
              <ul className="dash-notes">{notes.map(n => <li key={n.id}><p>{n.text}</p><time>{fmtTime(n.id)}</time></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>أجوبتها 💭</h2>
            {answers.length === 0 ? <p className="dash-empty">ما جاوبت على سؤال للحين.</p> : (
              <ul className="dash-notes">{answers.map(a => <li key={a.day}><time>{a.q}</time><p>{a.a}</p></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>أشياء تبون تسوونها 🗺️</h2>
            {plans.length === 0 ? <p className="dash-empty">القائمة فاضية.</p> : (
              <ul className="dash-list">{plans.map(p => <li key={p.id}>{p.done ? "✅" : "▫️"} {p.text}</li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>قواربها لك ⛵</h2>
            {boats.length === 0 ? <p className="dash-empty">ما أرسلت شي للحين.</p> : (
              <ul className="dash-notes">{boats.map(b => <li key={b.t}><p>{b.detail}</p><time>{fmtTime(b.t)}</time></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>عيد ميلادها 🎂</h2>
            {bdayMsgs.length === 0 ? <p className="dash-empty">ما أرسلت أمنية ولا رتّبت ليلتها للحين.</p> : (
              <ul className="dash-notes">{bdayMsgs.map(b => <li key={b.t}><p>{b.type === "bday-wish" ? "🌠 أمنيتها" : "🎟️ ليلتها"}: {b.detail}</p><time>{fmtTime(b.t)}</time></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>فوانيسها 🏮</h2>
            {lanterns.length === 0 ? <p className="dash-empty">ما أطلقت فوانيس للحين.</p> : (
              <ul className="dash-notes">{[...lanterns].reverse().map(l => <li key={l.id}><p>{l.text}</p><time>{fmtTime(l.id)}</time></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>كوبونات استخدمتها 🎟️</h2>
            {coupons.length === 0 ? <p className="dash-empty">ولا كوبون للحين.</p> : (
              <ul className="dash-list">{coupons.map(c => <li key={c}>{COUPON_NAMES[c] ?? c}</li>)}</ul>
            )}
            <h2 className="dash-h2-gap">الكبسولة 🔒</h2>
            <p className="dash-empty">
              {capsule
                ? `قفلت رسالة لنفسها، تنفتح ${new Date(capsule.opens).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" })}. محتواها خاص فيها.`
                : "ما كتبت رسالة للحين."}
            </p>
          </section>

          <section className="dash-card">
            <h2>أغانيها 🎵</h2>
            {arr<{ id: string; title: string }>(st.songs).length === 0 ? <p className="dash-empty">ما أضافت أغاني للحين.</p> : (
              <ul className="dash-list">{arr<{ id: string; title: string }>(st.songs).map(sg => <li key={sg.id}><a href={`https://www.youtube.com/watch?v=${sg.id}`} target="_blank" rel="noreferrer">{sg.title}</a></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>مزاجها 🌡️</h2>
            {moods.length === 0 ? <p className="dash-empty">ما اختارت مزاج للحين.</p> : (
              <ul className="dash-list">{moods.map((m, i) => <li key={`${m.t}-${i}`}>{m.detail} <small>{fmtTime(m.t)}</small></li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>رسائل عجبتها ⭐</h2>
            {favs.length === 0 ? <p className="dash-empty">ما حفظت رسالة للحين.</p> : (
              <ul className="dash-list">{favs.map(f => <li key={f}>{f}</li>)}</ul>
            )}
          </section>

          <section className="dash-card">
            <h2>أرسل لها جديد 🔔</h2>
            <form action={postUpdate} className="dash-form">
              <input type="hidden" name="key" value={secret} />
              <input name="title" required maxLength={80} placeholder="العنوان" aria-label="العنوان" />
              <textarea name="text" rows={3} maxLength={500} placeholder="التفاصيل (اختياري)" aria-label="التفاصيل" />
              <button>انشره في الجرس</button>
            </form>
            {posted.length > 0 && (
              <ul className="dash-list dash-posted">
                {posted.map(u => (
                  <li key={u.id}>
                    <span>{u.title} <small>{seen.includes(u.id) ? "شافته" : "ما شافته"}</small></span>
                    <form action={deleteUpdate}>
                      <input type="hidden" name="key" value={secret} />
                      <input type="hidden" name="id" value={u.id} />
                      <button>حذف</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="dash-card dash-card--wide">
            <h2>كل اللي سوّته</h2>
            {events.length === 0 ? <p className="dash-empty">ما فيه نشاط للحين. أول ما تفتح الصفحة بيطلع هنا.</p> : (
              <ol className="dash-feed">
                {events.slice(0, 200).map((e, i) => {
                  const l = LABELS[e.type] ?? { icon: "•", text: e.type };
                  return (
                    <li key={`${e.t}-${i}`}>
                      <span className="dash-feed__icon">{l.icon}</span>
                      <div>
                        <p>{l.text}{e.detail && <span className="dash-feed__detail"> — {e.type === "visit" ? duration(Number(e.detail) || 0) : e.detail}</span>}</p>
                        <time title={fmtTime(e.t)}>{ago(e.t, now)} · {fmtTime(e.t)}</time>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
        <p className="dash-foot">تتحدث تلقائياً كل 20 ثانية</p>
      </main>
    </div>
  );
}
