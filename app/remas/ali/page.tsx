import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EVENTS_KEY, remasDb, STATE_KEY, type RemasEvent } from "@/lib/remas-db";

import { Refresher } from "./Refresher";
import "./dash.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لوحة ريماس",
  robots: { index: false, follow: false },
};

const LABELS: Record<string, { icon: string; text: string }> = {
  open: { icon: "🐚", text: "فتحت الصفحة" },
  mood: { icon: "🌡️", text: "اختارت مزاجها" },
  coupon: { icon: "🎟️", text: "استخدمت كوبون" },
  command: { icon: "🎮", text: "ضغطت على الريموت" },
  yes: { icon: "💙", text: "قالت «ايه» تحبك" },
  lantern: { icon: "🏮", text: "أطلقت فانوس بأمنية" },
  boat: { icon: "⛵", text: "أرسلت لك قارب" },
  candles: { icon: "🎂", text: "طفّت الشموع" },
  door: { icon: "🚪", text: "فتحت باب" },
  scratch: { icon: "🎁", text: "كشطت بطاقة المفاجأة" },
  pearl: { icon: "🤍", text: "لقت لؤلؤة" },
  capsule: { icon: "🔒", text: "قفلت رسالة لنفسها" },
  heartbeat: { icon: "❤️", text: "حطّت إصبعها على النبض" },
  meter: { icon: "📊", text: "عبّت عدّاد «كم أحبك» للآخر" },
  secret: { icon: "🤫", text: "لقت السر (ضغطت اسمها 5 مرات)" },
  letter: { icon: "💌", text: "فتحت رسالتك" },
  bottle: { icon: "🍾", text: "فتحت القارورة" },
  openwhen: { icon: "✉️", text: "فتحت رسالة «افتحيها لما…»" },
  stars: { icon: "✨", text: "وصّلت نجوم القلب كلها" },
  "music-off": { icon: "🔇", text: "طفّت الأغنية" },
  "music-on": { icon: "🎵", text: "شغّلت الأغنية" },
  moon: { icon: "🌙", text: "تمنّت أمنية على القمر" },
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

export default async function RemasDashboard({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const secret = process.env.REMAS_ADMIN_KEY;
  if (!secret || key !== secret) notFound();

  const db = remasDb();
  if (!db) return <div className="dash-root"><p className="dash-empty">قاعدة البيانات مو متصلة.</p></div>;

  const [state, rawEvents] = await Promise.all([
    db.hgetall<Record<string, unknown>>(STATE_KEY),
    db.lrange<RemasEvent | string>(EVENTS_KEY, 0, 999),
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
  const boats = events.filter(e => e.type === "boat");
  const online = lastSeen ? now - lastSeen < 5 * 60_000 : false;

  const tiles = [
    { label: "آخر ظهور", value: lastSeen ? ago(lastSeen, now) : "ما فتحتها للحين", sub: lastSeen ? fmtTime(lastSeen) : "" },
    { label: "مرات الفتح", value: String(opens.length), sub: opens[opens.length - 1] ? `أول مرة: ${fmtTime(opens[opens.length - 1].t)}` : "" },
    { label: "آخر مزاج", value: lastMood?.detail ?? "—", sub: lastMood ? ago(lastMood.t, now) : "" },
    { label: "سهم علي", value: stock.length ? stock[stock.length - 1].toFixed(1) : "100.0", sub: stock.length > 1 ? `${stock.length - 1} تحديث` : "ما تغيّر" },
    { label: "اللؤلؤ", value: `${arr(st.pearls).length} / 5`, sub: "" },
    { label: "نجوم القلب", value: `${arr(st.stars).length} / 18`, sub: "" },
    { label: "«تحبيني؟»", value: st.saidYes === true ? "ايه 💙" : "ما جاوبت", sub: "" },
    { label: "ضغطات الحب", value: String(typeof st.love === "number" ? st.love : 0), sub: "ضغطات على البحر" },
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
          <section className="dash-card">
            <h2>قواربها لك ⛵</h2>
            {boats.length === 0 ? <p className="dash-empty">ما أرسلت شي للحين.</p> : (
              <ul className="dash-notes">{boats.map(b => <li key={b.t}><p>{b.detail}</p><time>{fmtTime(b.t)}</time></li>)}</ul>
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
                        <p>{l.text}{e.detail && <span className="dash-feed__detail"> — {e.detail}</span>}</p>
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
