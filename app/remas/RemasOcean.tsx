"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { siteConfig } from "@/data/site";

import type { RemasUpdate } from "@/lib/remas-db";

import { save, shortDate, track } from "./client";
import { Games, type Scores } from "./Games";
import { type Answer, DailyQuestion, type Note, Notebook, type Plan, Plans } from "./Keepsakes";
import { PingPopup } from "./PingPopup";
import { UpdatesBell } from "./UpdatesBell";
import "./remas.css";

/* ── Config ─────────────────────────────────────────────────────────── */
const BIRTH = { day: 26, month: 12, year: 2006 };

const NAMES = ["ريماس", "رموستي", "أم سعود"];

const BOTTLE_MESSAGES = [
  "رموستي... حتى اسمك الصغير يكبّر قلبي 🤍",
  "يا أم سعود، انتِ الهدوء اللي كنت أدوّر عليه 🌙",
  "انتِ مكاني المفضل بالدنيا كلها 🌊",
  "كل موجة في هالبحر سبب إني محظوظ فيك",
  "مولودة بآخر السنة عشان تكونين أحلى هدية فيها 🎁",
  "ابتسامتك هي القمر اللي يمشي وراه هالبحر 🌙",
  "ولا أعمق بحر يوصل لمقدار اهتمامي فيك",
  "تخلين أيامي العادية تحس كأنها إجازة",
  "ريماس: الهدوء في عاصفتي، والعاصفة في هدوئي 💙",
  "لو عندي صدفة على كل مرة فكرت فيك، كان ملكت الشاطئ كله",
  "أعبر كل بحور الدنيا بس عشان أجلس جنبك",
  "انتِ من النوع اللي النجوم تسهر عشانه ✨",
  "يومي ما يبدأ إلا لما أشوف اسمك على الشاشة 📱💙",
  "لو البحر ينطق كان قال: ريماس أحلى مني",
];

const REASONS = [
  { emoji: "🧠", text: "لأنك ذكية، وتفكيرك دايم يبهرني" },
  { emoji: "🌟", text: "لأنك مختلفة عن الكل، وبشكل يعجبني" },
  { emoji: "💎", text: "لأنك فريدة... ما فيه نسخة ثانية منك" },
  { emoji: "🍯", text: "لأنك حلوة من جوّا قبل برّا" },
  { emoji: "🤍", text: "لأنك طيبة وقلبك أبيض" },
  { emoji: "😄", text: "لأن ضحكتك تصلّح يومي كله" },
  { emoji: "🫧", text: "لأنك تفهميني من غير ما أتكلم" },
  { emoji: "🚀", text: "لأنك تحمسيني أكون أحسن نسخة مني" },
  { emoji: "🌙", text: "لأن وجودك يريحني أكثر من أي شي" },
  { emoji: "💙", text: "لأنك انتِ... وبس" },
];

const LETTER =
  "رموستي،\n\n" +
  "سويت لك بحر صغير لأن البحر الحقيقي بعيد. " +
  "كل فقاعة هنا فكرة فيك، وكل موجة تذكرني إني دايم أرجع لك.\n\n" +
  "شكراً لأنك انتِ.\n\n" +
  "لك، دايماً 💙";

const NO_LABELS = ["لا", "متأكدة؟ 🥺", "فكري زين", "آخر فرصة!", "ما راح تقدرين تضغطين 😌", "خلاص اضغطي ايه"];

/* mood → Ali stock */
const MOODS = [
  { emoji: "😍", label: "طايرة من الفرح", delta: +18, news: "📈 عاجل: سهم علي يسجّل أعلى مستوى تاريخي بعد ابتسامة ريماس" },
  { emoji: "😊", label: "مبسوطة",         delta: +8,  news: "📈 المستثمرون متفائلون: ريماس مبسوطة اليوم" },
  { emoji: "😐", label: "عادي",           delta: -3,  news: "📉 تذبذب طفيف: ريماس تقول 'عادي' والسوق قلقان" },
  { emoji: "😤", label: "زعلانة من علي",  delta: -22, news: "🔻 انهيار: سهم علي يهبط بعد زعل ريماس، مجلس الإدارة يطالب باعتذار فوري" },
  { emoji: "😭", label: "أبكي",           delta: -30, news: "🚨 تعليق التداول: علي يتوجّه فوراً بشوكولاتة وحضن" },
];

const COUPONS = [
  { id: "dinner",  emoji: "🍽️", title: "عشاء على حسابي",        sub: "في أي مكان تختارينه" },
  { id: "right",   emoji: "⚖️", title: "انتِ صح وأنا غلط",       sub: "صالح لنقاش واحد، بدون جدال" },
  { id: "movie",   emoji: "🎬", title: "انتِ تختارين الفيلم",    sub: "حتى لو رومانسي زيادة" },
  { id: "hug",     emoji: "🫂", title: "حضن طويل بدون سبب",      sub: "غير محدود المدة" },
  { id: "choco",   emoji: "🍫", title: "توصيل شوكولاتة طارئ",   sub: "خلال ساعة وإلا مجاناً" },
  { id: "day",     emoji: "📵", title: "يوم كامل جوالي مقفّل",   sub: "انتِ وبس" },
];

const COMMANDS = [
  { emoji: "🐱", label: "مين قطوتي",        reply: "انتِ قطوتي، وبس انتِ 🐱💙 ولا فيه قطوة ثانية بالدنيا" },
  { emoji: "📞", label: "اتصل فيني",         reply: "جاري الاتصال... علي يرد قبل ما يرن 📱" },
  { emoji: "🥰", label: "قول لي شي حلو",     reply: "انتِ أحلى شي صار لي، وأحلى شي بيصير لي 💙" },
  { emoji: "🙏", label: "اعتذر",             reply: "آسف يا ريماس، أنا غلطان وانتِ معك حق... دايماً 🥺" },
  { emoji: "💻", label: "اترك الشغل",        reply: "تم إغلاق اللابتوب. الشغل يستنى، ريماس لا 💻❌" },
  { emoji: "😴", label: "خليني أنام",        reply: "تصبحين على خير يا أحلى شي بالدنيا 🌙 أحلام سعيدة" },
];

const FORECASTS = [
  "☀️ مشمس مع احتمال 100% تفكير فيك",
  "🌧️ أمطار من الاشتياق، ينصح بأخذ حضن",
  "🌈 صافي بعد زعل بسيط، ريماس سامحت علي",
  "⛅ غيوم خفيفة من الدلع، تتحول لعاصفة حب في المساء",
  "🌙 ليلة هادية، مثالية لمكالمة طويلة",
  "💨 رياح قوية من 'وينك' و 'اشتقت لك'",
];

const OPEN_WHEN = [
  { emoji: "🥺", label: "لما تشتاقين لي",       text: "سكّري عيونك ثانية... أنا بعد مشتاق، وأكثر. وكلّميني على طول، حتى لو الساعة 3 الفجر 📞💙" },
  { emoji: "😔", label: "لما تكونين زعلانة",    text: "تعالي أحضنك. وإذا الزعل مني، أنا آسف من قبل ما أعرف وش سويت 🥺 انتِ أهم من أي نقاش." },
  { emoji: "🌙", label: "لما ما تقدرين تنامين", text: "شغّلي صوت البحر فوق 🔊 وتخيليني جنبك أقول: تصبحين على خير يا أحلى ريماس. نامي، أنا هنا." },
  { emoji: "🪞", label: "لما تشكّين في نفسك",   text: "انتِ أذكى وأقوى وأحلى بكثير مما تشوفين نفسك. أنا شايفك زين، ومتأكد من كل كلمة 💙" },
  { emoji: "😂", label: "لما تبين تضحكين",      text: "تخيّلي وجهي وأنا أحاول أطبخ لك عشاء رومانسي وأحرق المطبخ 🔥🍳... بس عشانك أحاول مرة ثانية." },
];

const CANDLES = 5;

const TWENTY_WISHES = [
  "أتمنى لك سنة أهدى من بحر الليل",
  "أتمنى كل أحلامك تصير مواعيد في التقويم",
  "أتمنى ضحكتك تكون أول شي تسوينه كل صباح",
  "أتمنى تلقين نفسك في كل شي تحبينه",
  "أتمنى الناس اللي حولك يستاهلونك",
  "أتمنى تنجحين في كل شي تبدينه... وأنا أصفق لك من الصف الأول",
  "أتمنى قهوتك دايم تطلع مضبوطة",
  "أتمنى كل يوم فيه شي صغير يفرحك",
  "أتمنى تشوفين نفسك مثل ما أنا أشوفك",
  "أتمنى رحلة لبحر حقيقي... معي",
  "أتمنى أي زعل يكون قصير، وأي فرح يكون طويل",
  "أتمنى صحتك دايم بخير",
  "أتمنى أكون سبب من أسباب ابتسامتك",
  "أتمنى أمنياتك تتحقق قبل ما تكملين تمنّيها",
  "أتمنى العشرين تكون أحلى من اللي قبلها بمراحل",
  "أتمنى ما تحتاجين تبررين نفسك لأحد، لأنك تكفين",
  "أتمنى أهلك يفتخرون فيك أكثر كل سنة",
  "أتمنى قلبك يبقى طيب مثل ما هو",
  "أتمنى يكون عندك وقت لكل شي تحبينه",
  "وأتمنى أكون معك في كل وحدة من اللي فوق 💙",
];

const WHATSAPP = siteConfig.links.whatsapp;

/* one door per day, last 6 days up to the birthday */
const DOORS = [
  "باقي 5 أيام. اليوم بس أبيك تعرفين إني أعدّ الأيام معك.",
  "باقي 4: فكّري بشي تبينه من زمان... يمكن يصير 😌",
  "باقي 3: انتِ أحلى شي صار في سنتي، ولا شي قريب منك حتى.",
  "باقي يومين: جهّزي نفسك، العشرين لايقة عليك.",
  "بكرة يومك. نامي بدري... أو لا، خلينا نسهر لين 12 🌙",
  "كل سنة وانتِ طيبة يا ريماس. هذي سنتك، وأنا معك فيها كلها 💙",
];

/* "I love you" bubbles */
const LOVE_WORDS = [
  ["Je t'aime", "فرنسي"], ["Te quiero", "إسباني"], ["Ti amo", "إيطالي"], ["Ich liebe dich", "ألماني"],
  ["Seni seviyorum", "تركي"], ["사랑해", "كوري"], ["愛してる", "ياباني"], ["Eu te amo", "برتغالي"],
  ["Я тебя люблю", "روسي"], ["Mahal kita", "فلبيني"], ["Saya cinta kamu", "إندونيسي"], ["S'agapo", "يوناني"],
  ["Ik hou van jou", "هولندي"], ["Kocham cię", "بولندي"], ["I love you", "إنجليزي"], ["أحبك", "عربي، وهي أصدقهم"],
];

/* pearl hunt */
const PEARLS = 5;
const PEARL_SECRET =
  "لقيتي كل اللؤلؤ 🤍\n\nتدرين إن اللؤلؤة تتكوّن من شي صغير يدخل الصدفة، وتحاوطه سنين لين يصير أغلى شي فيها؟\n\nانتِ دخلتي قلبي كذا... والحين انتِ أغلى شي فيه.";

/* what the scratch card reveals — edit freely */
const SCRATCH_PRIZE = { title: "موعد على البحر", sub: "أنا أرتّب كل شي، وانتِ بس تجين 🌊" };

/* background song: «ذكريات لا تموت» piano cover — Fatima Alzobaidy (YouTube) */
const SONG_ID = "2ZgmJmQ8Uxw";
const SONG_TITLE = "ذكريات لا تموت";

interface YTPlayer {
  playVideo(): void; pauseVideo(): void; setVolume(v: number): void; destroy(): void;
  loadVideoById(id: string): void; cueVideoById(id: string): void; seekTo(s: number, allowAhead: boolean): void;
}
interface Song { id: string; title: string }
const DEFAULT_SONG: Song = { id: SONG_ID, title: SONG_TITLE };

/* the 11-character id from any YouTube link (watch, youtu.be, shorts, music, embed) or a bare id */
function youtubeId(input: string) {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : null;
}
/* "Song name | channel stuff" -> "Song name" */
const cleanTitle = (t: string) => t.split(/\s[|｜]\s/)[0].trim().slice(0, 80);
interface YTNamespace { Player: new (el: HTMLElement, opts: object) => YTPlayer; }
type YTWindow = Window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

/* 0.15–0.85 across the side sky, well scattered even for lanterns released a moment apart */
function lanternSpread(id: number) { const v = Math.sin(id * 12.9898) * 43758.5453; return 0.15 + (v - Math.floor(v)) * 0.7; }
interface Lantern { id: number; text: string; x: number; y: number; fresh?: boolean; }

/* heart-shaped constellation — hand-placed, clockwise from the top dip */
const HEART_STARS = [
  [100, 50], [116, 32], [138, 22], [160, 28], [174, 46], [176, 70], [166, 94], [148, 116],
  [126, 136], [100, 156], [74, 136], [52, 116], [34, 94], [24, 70], [26, 46], [40, 28], [62, 22], [84, 32],
].map(([x, y]) => ({ x, y }));

/* faint background stars (decorative) */
const SKY_DUST = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 43758.5453, b = Math.sin(i * 37.3 + 4) * 24634.6345;
  return { x: (a - Math.floor(a)) * 200, y: (b - Math.floor(b)) * 170, r: 0.4 + ((a * 7) % 1 + 1) % 1 * 0.6 };
});

/* soft music-box notes (pentatonic) */
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

/* ── Helpers ────────────────────────────────────────────────────────── */
/* All birthday maths runs on Riyadh time (UTC+3, no daylight saving), whatever her phone's
   time zone, so the countdown ends at exactly midnight of the 26th in Riyadh. */
const DAY = 86_400_000;
const RIYADH = 3 * 3_600_000;
function riyadh(ms: number) {
  const d = new Date(ms + RIYADH);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}
/* the instant a Riyadh calendar day starts */
function riyadhMidnight(y: number, m: number, d: number) { return Date.UTC(y, m - 1, d) - RIYADH; }
function nextBirthday(now: Date) {
  const { y } = riyadh(now.getTime());
  const bd = riyadhMidnight(y, BIRTH.month, BIRTH.day);
  return new Date(now.getTime() >= bd + DAY ? riyadhMidnight(y + 1, BIRTH.month, BIRTH.day) : bd);
}
function isBirthdayToday(now: Date) {
  const t = riyadh(now.getTime());
  return t.m === BIRTH.month && t.d === BIRTH.day;
}
const birthYearOf = (bd: Date) => riyadh(bd.getTime()).y;
function pad(n: number) { return String(n).padStart(2, "0"); }
interface Heart { id: number; x: number; y: number; emoji: string; }

/* ── Component ──────────────────────────────────────────────────────── */
export function RemasOcean() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [opened, setOpened] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [bottleMsg, setBottleMsg] = useState<string | null>(null);
  const [bottleShaking, setBottleShaking] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [loveCount, setLoveCount] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [noPos, setNoPos] = useState<{ x: number; y: number } | null>(null);
  const [noTries, setNoTries] = useState(0);
  const [saidYes, setSaidYes] = useState(false);
  const [meter, setMeter] = useState(0);
  const [holding, setHolding] = useState(false);
  const [wish, setWish] = useState<0 | 1 | 2>(0);
  const [shooting, setShooting] = useState(false);
  const [stock, setStock] = useState<number[]>([100]);
  const [news, setNews] = useState("📊 السوق مفتوح. سهم علي ينتظر مزاج ريماس...");
  const [crash, setCrash] = useState(false);
  const [used, setUsed] = useState<string[]>([]);
  const [cmdReply, setCmdReply] = useState<string | null>(null);
  const [cmdBusy, setCmdBusy] = useState(false);
  const [nameTaps, setNameTaps] = useState(0);
  const [nameIdx, setNameIdx] = useState(0);
  const heartId = useRef(0);
  const [soundOn, setSoundOn] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [volume, setVolume] = useState(15);
  const volRef = useRef(15);
  const ytHost = useRef<HTMLDivElement>(null);
  const yt = useRef<{ player: YTPlayer | null; ready: boolean; want: boolean }>({ player: null, ready: false, want: false });
  const audioRef = useRef<{ ctx: AudioContext; master: GainNode; stop: () => void } | null>(null);
  const [candles, setCandles] = useState<boolean[]>(() => Array(CANDLES).fill(true));
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const micRef = useRef<{ stop: () => void } | null>(null);
  const [stars, setStars] = useState<Set<number>>(new Set());
  const [openWhen, setOpenWhen] = useState<number | null>(null);
  const sandRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const [washing, setWashing] = useState(false);
  const [washed, setWashed] = useState(false);
  const [wishIdx, setWishIdx] = useState(0);
  const touchX = useRef<number | null>(null);
  const [lanterns, setLanterns] = useState<Lantern[]>([]);
  const [lanternText, setLanternText] = useState("");
  const [lanternShown, setLanternShown] = useState<number | null>(null);
  const [beating, setBeating] = useState(false);
  const [bpm, setBpm] = useState(72);
  const [boatText, setBoatText] = useState("");
  const [sailing, setSailing] = useState(false);
  const [door, setDoor] = useState<number | null>(null);
  const scratchRef = useRef<HTMLCanvasElement>(null);
  const scratching = useRef(false);
  const [scratched, setScratched] = useState(false);
  const [pearls, setPearls] = useState<number[]>([]);
  const [popped, setPopped] = useState<{ id: number; word: string; lang: string; x: number }[]>([]);
  const [bubbleSeed, setBubbleSeed] = useState<number[]>(() => Array.from({ length: 7 }, (_, i) => i));
  const [wordsSeen, setWordsSeen] = useState<Set<number>>(new Set());
  const [forceBday, setForceBday] = useState(false);
  const [capsule, setCapsule] = useState<{ text: string; opens: number } | null>(null);
  const [capsuleDraft, setCapsuleDraft] = useState("");
  const [capsuleOpen, setCapsuleOpen] = useState(false);

  const [ready, setReady] = useState(false); /* saved state loaded: safe to write lists */
  const [notes, setNotes] = useState<Note[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [songs, setSongs] = useState<Song[]>([]); /* hers, after the default song */
  const [songIdx, setSongIdx] = useState(0);
  const songIdxRef = useRef(0);
  const playlistRef = useRef<Song[]>([DEFAULT_SONG]);
  const [songsOpen, setSongsOpen] = useState(false);
  const [songLink, setSongLink] = useState("");
  const [songNote, setSongNote] = useState<string | null>(null);
  const [songBusy, setSongBusy] = useState(false);
  const [tab, setTab] = useState<"sea" | "bday">("sea");
  const [scores, setScores] = useState<Scores>({});
  const [favs, setFavs] = useState<string[]>([]);
  const [seenUpdates, setSeenUpdates] = useState<string[]>([]);
  const [posted, setPosted] = useState<RemasUpdate[]>([]);
  const [sands, setSands] = useState<{ id: number; image: string }[]>([]);
  const [sandNote, setSandNote] = useState<string | null>(null);
  const [sandSaving, setSandSaving] = useState(false);

  /* her names, slowly rotating */
  useEffect(() => {
    const t = setInterval(() => setNameIdx(i => (i + 1) % NAMES.length), 3800);
    return () => clearInterval(t);
  }, []);

  /* clock + persisted state. The clock follows the server, so a wrong phone clock can't open things early or late. */
  useEffect(() => {
    let skew = 0;
    let tick: ReturnType<typeof setTimeout>;
    const step = () => {
      const t = Date.now() + skew;
      setNow(new Date(t));
      tick = setTimeout(step, 1000 - (t % 1000) + 5); /* land just after each whole second */
    };
    step();
    const sent = Date.now();
    fetch("/api/remas", { cache: "no-store" })
      .then(r => r.json())
      .then(({ state: st, updates, now: server }: { state?: Record<string, unknown>; updates?: RemasUpdate[]; now?: number }) => {
        if (typeof server === "number") {
          const got = Date.now();
          skew = server + (got - sent) / 2 - got;
          clearTimeout(tick); step();
        }
        if (!st) return;
        if (updates) setPosted(updates);
        const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : null);
        const n = (v: unknown) => (typeof v === "number" ? v : null);
        const stock = arr<number>(st.stock); if (stock?.length) setStock(stock);
        const coupons = arr<string>(st.coupons); if (coupons) setUsed(coupons);
        const love = n(st.love); if (love !== null) setLoveCount(love);
        const ls = arr<Lantern>(st.lanterns); if (ls) setLanterns(ls);
        const pr = arr<number>(st.pearls); if (pr) setPearls(pr);
        if (st.capsule && typeof st.capsule === "object") setCapsule(st.capsule as { text: string; opens: number });
        const vol = n(st.volume); if (vol !== null) { volRef.current = vol; setVolume(vol); yt.current.player?.setVolume(vol); }
        const rs = arr<number>(st.reasons); if (rs) setRevealed(new Set(rs));
        const sr = arr<number>(st.stars); if (sr) setStars(new Set(sr));
        const wd = arr<number>(st.words); if (wd) setWordsSeen(new Set(wd));
        if (st.saidYes === true) setSaidYes(true);
        if (st.scratched === true) setScratched(true);
        const nt = arr<Note>(st.notes); if (nt) setNotes(nt);
        const an = arr<Answer>(st.answers); if (an) setAnswers(an);
        const pl = arr<Plan>(st.plans); if (pl) setPlans(pl);
        const fv = arr<string>(st.favs); if (fv) setFavs(fv);
        const su = arr<string>(st.seenUpdates); if (su) setSeenUpdates(su);
        const sg = arr<Song>(st.songs); if (sg) { setSongs(sg); playlistRef.current = [DEFAULT_SONG, ...sg]; }
        if (st.games && typeof st.games === "object") setScores(st.games as Scores);
        setReady(true);
      })
      .catch(() => {});
    fetch("/api/remas/sand", { cache: "no-store" })
      .then(r => r.json())
      .then((d: { sands?: { id: number; image: string }[] }) => { if (d.sands) setSands(d.sands); })
      .catch(() => {});
    if (new URLSearchParams(window.location.search).has("bday")) setForceBday(true);
    return () => clearTimeout(tick);
  }, []);

  /* how long she stayed, logged whenever she leaves the page */
  useEffect(() => {
    if (!opened) return;
    let since = document.hidden ? 0 : Date.now();
    const leave = () => {
      if (!since) return;
      const sec = Math.round((Date.now() - since) / 1000);
      since = 0;
      if (sec >= 5) track("visit", String(sec));
    };
    const vis = () => { if (document.hidden) leave(); else since = Date.now(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", leave);
    return () => { leave(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("pagehide", leave); };
  }, [opened]);

  /* typewriter letter */
  useEffect(() => {
    if (!letterOpen) return;
    setTyped("");
    let i = 0;
    const t = setInterval(() => {
      i++;
      setTyped(LETTER.slice(0, i));
      if (i >= LETTER.length) clearInterval(t);
    }, 40);
    return () => clearInterval(t);
  }, [letterOpen]);

  /* love meter hold */
  useEffect(() => {
    if (!holding) return;
    const t = setInterval(() => setMeter(m => Math.min(100, m + 2)), 40);
    return () => clearInterval(t);
  }, [holding]);

  /* love meter filled */
  const meterDone = meter >= 100;
  useEffect(() => { if (meterDone) track("meter"); }, [meterDone]);

  /* night sea canvas */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, raf = 0, t = 0;
    let shoot: { x: number; y: number; life: number } | null = null;
    let nextShoot = 6 + Math.random() * 10;

    const stars = Array.from({ length: 220 }, () => ({
      x: Math.random(), y: Math.pow(Math.random(), 1.4) * 0.58,
      r: Math.random() < 0.92 ? 0.3 + Math.random() * 0.7 : 1 + Math.random() * 0.8,
      base: 0.25 + Math.random() * 0.55, tw: Math.random() < 0.25 ? 1 : 0, ph: Math.random() * 6.28,
      warm: Math.random() < 0.15,
    }));
    const hash = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

    const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      t += 0.016;
      const horizon = h * 0.6;
      const mx = w * 0.82, my = h * 0.16;

      /* sky */
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, "#02050d"); sky.addColorStop(0.55, "#081428"); sky.addColorStop(1, "#18233a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon + 1);
      const haze = ctx.createLinearGradient(0, horizon - 90, 0, horizon);
      haze.addColorStop(0, "rgba(243,230,196,0)"); haze.addColorStop(1, "rgba(243,230,196,0.07)");
      ctx.fillStyle = haze; ctx.fillRect(0, horizon - 90, w, 90);

      for (const s of stars) {
        const a = s.base + s.tw * 0.3 * Math.sin(t * 0.7 + s.ph);
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.warm ? `rgba(255,236,200,${a})` : `rgba(225,232,245,${a})`; ctx.fill();
      }

      /* shooting star, rarely */
      nextShoot -= 0.016;
      if (!shoot && nextShoot <= 0) { shoot = { x: w * (0.2 + Math.random() * 0.5), y: h * (0.05 + Math.random() * 0.2), life: 0 }; nextShoot = 14 + Math.random() * 18; }
      if (shoot) {
        shoot.life += 0.016;
        const p = shoot.life / 0.9, x = shoot.x - p * 260, y = shoot.y + p * 110;
        const g = ctx.createLinearGradient(x, y, x + 90, y - 38);
        g.addColorStop(0, `rgba(255,248,230,${0.8 * (1 - p)})`); g.addColorStop(1, "rgba(255,248,230,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y - 38); ctx.stroke();
        if (p >= 1) shoot = null;
      }

      /* moon */
      const halo = ctx.createRadialGradient(mx, my, 20, mx, my, 120);
      halo.addColorStop(0, "rgba(243,230,196,0.16)"); halo.addColorStop(1, "rgba(243,230,196,0)");
      ctx.fillStyle = halo; ctx.fillRect(mx - 120, my - 120, 240, 240);
      const disc = ctx.createRadialGradient(mx - 8, my - 8, 4, mx, my, 30);
      disc.addColorStop(0, "#fbf4e2"); disc.addColorStop(1, "#e8dcbc");
      ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fillStyle = disc; ctx.fill();
      ctx.fillStyle = "rgba(170,155,120,0.18)";
      for (const [dx, dy, r] of [[-9, -6, 7], [8, 5, 9], [-4, 12, 4], [11, -10, 3]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill(); }

      /* sea */
      const sea = ctx.createLinearGradient(0, horizon, 0, h);
      sea.addColorStop(0, "#14203a"); sea.addColorStop(0.25, "#0b1529"); sea.addColorStop(1, "#03070f");
      ctx.fillStyle = sea; ctx.fillRect(0, horizon, w, h - horizon);

      /* swell lines with perspective */
      const rows = 34;
      for (let r = 1; r <= rows; r++) {
        const d = r / rows, y0 = horizon + Math.pow(d, 1.7) * (h - horizon);
        const amp = 0.6 + d * 7, len = 40 + d * 160;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = y0 + Math.sin(x / len + t * (0.5 + d * 0.6) + r * 1.3) * amp + Math.sin(x / (len * 0.37) - t * 0.9 + r) * amp * 0.3;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(150,172,210,${0.05 + d * 0.05})`; ctx.lineWidth = 0.6 + d * 0.9; ctx.stroke();
      }

      /* moonlight glitter */
      const glRows = 70;
      for (let r = 0; r < glRows; r++) {
        const d = r / glRows, y = horizon + 2 + Math.pow(d, 1.6) * (h - horizon) * 0.95;
        const spread = 14 + d * w * 0.12;
        for (let j = 0; j < 5; j++) {
          const a = Math.max(0, Math.sin(t * (1.6 + hash(r, j) * 2) + hash(j, r) * 20)) * (0.55 - d * 0.4);
          if (a < 0.05) continue;
          const x = mx + (hash(r, j + 9) - 0.5) * 2 * spread + Math.sin(t * 0.8 + r) * (2 + d * 6);
          const len = 3 + d * 22 * hash(j, r + 3);
          ctx.fillStyle = `rgba(250,240,212,${a})`;
          ctx.fillRect(x - len / 2, y, len, 0.8 + d * 1.6);
        }
      }

      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  /* ── ocean sound + music box ── */
  const playChime = useCallback((freq?: number, vol = 0.12) => {
    const a = audioRef.current;
    if (!a) return;
    const { ctx, master } = a;
    const f = freq ?? NOTES[Math.floor(Math.random() * NOTES.length)];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = f;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 2.3);
  }, []);

  const toggleSound = () => {
    if (audioRef.current) { audioRef.current.stop(); audioRef.current = null; setSoundOn(false); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    /* brown noise → lowpass → slow swell = waves */
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 550;
    const waveGain = ctx.createGain(); waveGain.gain.value = 0.45;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.3;
    lfo.connect(lfoGain).connect(waveGain.gain);
    noise.connect(lp).connect(waveGain).connect(master);
    noise.start(); lfo.start();
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);

    audioRef.current = { ctx, master, stop: () => {} };
    audioRef.current.stop = () => {
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
      setTimeout(() => ctx.close(), 700);
    };
    setSoundOn(true);
    track("sound");
  };

  useEffect(() => () => { audioRef.current?.stop(); micRef.current?.stop(); }, []);

  /* ── background song (YouTube, hidden player) ── */
  useEffect(() => {
    const st = yt.current;
    const w = window as YTWindow;
    const create = () => {
      if (!ytHost.current || yt.current.player) return;
      const el = document.createElement("div");
      ytHost.current.appendChild(el);
      yt.current.player = new w.YT!.Player(el, {
        width: 200, height: 200, videoId: SONG_ID,
        playerVars: { autoplay: 0, controls: 0, playsinline: 1, rel: 0 },
        events: {
          onReady: () => {
            yt.current.ready = true;
            yt.current.player?.setVolume(volRef.current);
            if (yt.current.want) yt.current.player?.playVideo();
          },
          /* a song ended: play the next one (or the same one again if it's the only song) */
          onStateChange: (e: { data: number }) => { if (e.data === 0) nextSongRef.current(1); },
          /* this video can't play inside other sites: skip it */
          onError: () => { setSongNote("هالأغنية ما تشتغل هنا، شغّلت اللي بعدها"); nextSongRef.current(1); },
        },
      });
    };
    if (w.YT?.Player) create();
    else {
      const prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => { prev?.(); create(); };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
    }
    return () => { st.player?.destroy(); st.player = null; st.ready = false; };
  }, []);

  const goToSong = (i: number) => {
    const list = playlistRef.current;
    const idx = ((i % list.length) + list.length) % list.length;
    const p = yt.current.player;
    songIdxRef.current = idx;
    setSongIdx(idx);
    if (!p || !yt.current.ready) return;
    if (list.length === 1 && idx === 0) { p.seekTo(0, true); if (yt.current.want) p.playVideo(); return; }
    if (yt.current.want) p.loadVideoById(list[idx].id); else p.cueVideoById(list[idx].id);
  };
  const nextSongRef = useRef<(step: number) => void>(() => {});
  useEffect(() => { nextSongRef.current = (step: number) => goToSong(songIdxRef.current + step); });

  const addSong = async () => {
    const id = youtubeId(songLink);
    if (!id) { setSongNote("الصقي رابط أغنية من يوتيوب"); return; }
    if (playlistRef.current.some(x => x.id === id)) { setSongNote("هالأغنية موجودة بالقائمة"); return; }
    if (songs.length >= 30) { setSongNote("القائمة امتلت. احذفي أغنية عشان تضيفين جديدة"); return; }
    setSongBusy(true);
    let title = `أغنية ${songs.length + 2}`;
    try {
      const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
      if (res.status === 401 || res.status === 403) { setSongNote("هالأغنية صاحبها ما يسمح تشتغل برا يوتيوب. جرّبي نسخة ثانية منها"); setSongBusy(false); return; }
      if (!res.ok) { setSongNote("ما لقيت هالأغنية. تأكدي من الرابط"); setSongBusy(false); return; }
      const d = await res.json() as { title?: string };
      if (d.title) title = cleanTitle(d.title);
    } catch { /* offline or blocked: keep the plain name */ }
    const next = [...songs, { id, title }];
    setSongs(next);
    playlistRef.current = [DEFAULT_SONG, ...next];
    save("songs", next);
    track("song", title);
    setSongLink("");
    setSongNote(`أضفت «${title}» 🎵`);
    setSongBusy(false);
  };
  const removeSong = (id: string) => {
    const list = playlistRef.current;
    const playingId = list[songIdxRef.current]?.id;
    const next = songs.filter(x => x.id !== id);
    setSongs(next);
    playlistRef.current = [DEFAULT_SONG, ...next];
    save("songs", next);
    if (playingId === id) goToSong(songIdxRef.current); /* the next song slides into this place */
    else { const k = playlistRef.current.findIndex(x => x.id === playingId); songIdxRef.current = k; setSongIdx(k); }
  };

  const playMusic = (on: boolean) => {
    yt.current.want = on;
    setMusicOn(on);
    if (!yt.current.ready) return;
    if (on) yt.current.player?.playVideo(); else yt.current.player?.pauseVideo();
  };
  const changeVolume = (v: number) => {
    setVolume(v);
    volRef.current = v;
    save("volume", v);
    yt.current.player?.setVolume(v);
    if (v > 0 && !musicOn) playMusic(true);
  };

  /* ── pearls ── */
  const findPearl = (i: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (pearls.includes(i)) return;
    const arr = [...pearls, i];
    setPearls(arr);
    save("pearls", arr);
    playChime(NOTES[arr.length + 2], 0.1);
    spawnHearts(e.clientX, e.clientY, arr.length === PEARLS ? 16 : 5, ["🤍", "✨", "🫧"]);
    track("pearl", `${arr.length}/${PEARLS}`);
  };
  const pearl = (i: number) => pearls.includes(i) ? null : (
    <button className={`remas-pearl remas-pearl--${i}`} onClick={(e) => findPearl(i, e)} aria-label="لؤلؤة" />
  );

  /* ── love bubbles ── */
  const popBubble = (slot: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    const idx = Math.floor(Math.random() * LOVE_WORDS.length);
    const [word, lang] = LOVE_WORDS[idx];
    const id = Date.now() + slot;
    setPopped(p => [...p, { id, word, lang, x: e.clientX - box.left }]);
    setTimeout(() => setPopped(p => p.filter(x => x.id !== id)), 2200);
    setWordsSeen(s => { const n = new Set(s).add(idx); save("words", [...n]); return n; });
    if (!wordsSeen.has(idx) && wordsSeen.size + 1 === LOVE_WORDS.length) track("words");
    setBubbleSeed(b => b.map((v, i) => (i === slot ? v + 100 : v)));
    playChime(undefined, 0.07);
  };

  /* ── time capsule ── */
  const sealCapsule = () => {
    const text = capsuleDraft.trim();
    if (!text || !now) return;
    const bd = nextBirthday(now);
    const opensYear = birthYearOf(bd) + 1; /* the birthday after this one (her 21st) */
    const c = { text, opens: riyadhMidnight(opensYear, BIRTH.month, BIRTH.day) };
    setCapsule(c);
    save("capsule", c);
    setCapsuleDraft("");
    track("capsule");
  };

  /* ── scratch card ── */
  useEffect(() => {
    if (!opened) return;
    const t = setTimeout(() => {
      const c = scratchRef.current;
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.width = r.width; c.height = r.height;
      const ctx = c.getContext("2d")!;
      const g = ctx.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, "#cfc4a8"); g.addColorStop(0.5, "#efe6cf"); g.addColorStop(1, "#bfb394");
      ctx.fillStyle = g; ctx.fillRect(0, 0, r.width, r.height);
      ctx.fillStyle = "rgba(90,70,40,0.55)";
      ctx.font = "700 18px \"Thmanyah Sans\", sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
      ctx.fillText("اكشطي هنا بإصبعك", r.width / 2, r.height / 2);
    }, 80);
    return () => clearTimeout(t);
  }, [opened]);

  const scratchAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!scratching.current || scratched) return;
    const c = e.currentTarget, r = c.getBoundingClientRect();
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(e.clientX - r.left, e.clientY - r.top, 20, 0, Math.PI * 2); ctx.fill();
    /* check progress occasionally */
    if (Math.random() < 0.15) {
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.5) {
        setScratched(true);
        save("scratched", true);
        track("scratch");
        spawnHearts(e.clientX, e.clientY, 14, ["🎁", "💙", "✨", "🌊"]);
      }
    }
  };

  /* ── lanterns ── */
  const releaseLantern = () => {
    const text = lanternText.trim();
    if (!text) return;
    const l: Lantern = { id: Date.now(), text, x: 4 + Math.random() * 70, y: 5 + Math.random() * 38 };
    setLanterns(ls => { const arr = [...ls, l].slice(-20); save("lanterns", arr); return arr.map(x => x.id === l.id ? { ...x, fresh: true } : x); });
    setLanternText("");
    playChime(NOTES[5], 0.08);
    track("lantern", text);
  };
  const showLantern = (id: number) => {
    setLanternShown(id);
    setTimeout(() => setLanternShown(s => (s === id ? null : s)), 3500);
  };

  /* ── heartbeat ── */
  useEffect(() => {
    if (!beating) { setBpm(72); return; }
    let cur = 72, timer: ReturnType<typeof setTimeout>;
    const beat = () => {
      try { navigator.vibrate?.([60, 110, 60]); } catch {}
      playChime(110, 0.05);
      cur = Math.min(150, cur + 6);
      setBpm(cur);
      timer = setTimeout(beat, 60000 / cur);
    };
    beat();
    return () => clearTimeout(timer);
  }, [beating, playChime]);

  /* ── paper boat → WhatsApp ── */
  const sendBoat = () => {
    const text = boatText.trim();
    if (!text || sailing) return;
    setSailing(true);
    track("boat", text);
    setTimeout(() => {
      window.open(`${WHATSAPP}?text=${encodeURIComponent(`⛵ قارب من البحر:\n${text}`)}`, "_blank", "noopener");
      setSailing(false);
      setBoatText("");
    }, 1800);
  };

  /* ── cake ── */
  const blowCandle = useCallback((i?: number) => {
    setCandles(cs => {
      const idx = i ?? cs.indexOf(true);
      if (idx < 0 || !cs[idx]) return cs;
      const next = [...cs]; next[idx] = false;
      return next;
    });
    playChime(undefined, 0.08);
  }, [playChime]);

  const allBlown = candles.every(c => !c);

  useEffect(() => {
    if (!allBlown) return;
    micRef.current?.stop();
    track("candles");
    const w = window.innerWidth, h = window.innerHeight;
    for (let k = 0; k < 5; k++) {
      setTimeout(() => spawnHearts(w * (0.2 + Math.random() * 0.6), h * (0.4 + Math.random() * 0.3), 10, ["🎉", "🎊", "💙", "✨", "🎂", "🩵"]), k * 220);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allBlown]);

  /* Blow out the candles with the microphone. Written for iPhone and iPad Safari:
     - the audio context is created and resumed inside the tap, before any await, or iOS keeps it paused;
     - iOS voice processing is turned off where allowed, since it filters out blowing as noise;
     - the trigger adapts to the room's noise level instead of using one fixed loudness. */
  const listenForBlow = async () => {
    if (listening) { micRef.current?.stop(); return; }
    setMicNote(null);
    if (!navigator.mediaDevices?.getUserMedia) { setMicNote("المايك مو متاح هنا. اضغطي على الشموع بإصبعك 🕯️"); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const resumed = ctx.resume().catch(() => {});
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      ctx.close().catch(() => {});
      const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setMicNote(denied
        ? "المايك مقفول. اسمحي له من إعدادات المتصفح (Safari ← إعدادات الموقع ← الميكروفون)، أو اضغطي على الشموع بإصبعك 🕯️"
        : "ما اشتغل المايك. اضغطي على الشموع بإصبعك 🕯️");
      return;
    }
    await resumed;
    if (ctx.state !== "running") await ctx.resume().catch(() => {});
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    let raf = 0, lastBlow = 0, loud = 0, floor = 0.01, lastLevel = 0;
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const rms = Math.sqrt(sum / buf.length);
      const t = performance.now();
      const threshold = Math.max(0.045, floor * 4);
      if (rms > threshold) loud++;
      else { loud = 0; floor = floor * 0.95 + rms * 0.05; }
      if (loud >= 3 && t - lastBlow > 350) { lastBlow = t; loud = 0; blowCandle(); }
      if (t - lastLevel > 90) { lastLevel = t; setMicLevel(Math.min(1, rms / (threshold * 1.6))); }
      raf = requestAnimationFrame(loop);
    };
    loop();
    micRef.current = {
      stop: () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach(tr => tr.stop());
        ctx.close().catch(() => {});
        micRef.current = null;
        setListening(false);
        setMicLevel(0);
        /* iOS can pause other audio while the mic is on: bring the song back */
        if (yt.current.want && yt.current.ready) yt.current.player?.playVideo();
      },
    };
    setListening(true);
  };

  /* ── sand writing ── */
  const paintSandText = useCallback(() => {
    const c = sandRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const r = c.getBoundingClientRect();
    c.width = r.width * dpr; c.height = r.height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.fillStyle = "rgba(120, 84, 40, 0.35)";
    ctx.font = "700 30px \"Thmanyah Serif\", serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.fillText("ريماس ♡ علي", r.width / 2, r.height / 2);
  }, []);

  useEffect(() => { if (opened) { const t = setTimeout(paintSandText, 50); return () => clearTimeout(t); } }, [opened, paintSandText]);

  const sandPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const sandDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = sandPos(e);
    setWashed(false);
    setSandNote(null);
  };
  const sandMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = sandPos(e);
    ctx.strokeStyle = "rgba(110, 72, 30, 0.75)";
    ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(drawing.current.x, drawing.current.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    drawing.current = p;
  };
  const sandUp = () => { drawing.current = null; };
  const saveSand = async () => {
    const c = sandRef.current;
    if (!c || sandSaving) return;
    setSandSaving(true);
    setSandNote(null);
    const out = document.createElement("canvas");
    out.width = 640; out.height = Math.round(640 * c.height / c.width);
    const ctx = out.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, out.height);
    g.addColorStop(0, "#f1d9a8"); g.addColorStop(1, "#e3c084");
    ctx.fillStyle = g; ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c, 0, 0, out.width, out.height);
    const image = out.toDataURL("image/jpeg", 0.8);
    try {
      const res = await fetch("/api/remas/sand", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image }) });
      const d = await res.json() as { ok: boolean; id?: number; error?: string };
      if (d.ok && d.id) {
        const id = d.id;
        setSands(x => [{ id, image }, ...x]);
        setSandNote("انحفظت في ألبومك 💙");
        track("sand");
      } else setSandNote(d.error === "full" ? "امتلى الألبوم. احذفي رسمة عشان تحفظين جديدة." : "ما انحفظت. جرّبي مرة ثانية.");
    } catch { setSandNote("ما انحفظت. تأكدي من النت وجرّبي مرة ثانية."); }
    setSandSaving(false);
  };
  const deleteSand = async (id: number) => {
    const res = await fetch(`/api/remas/sand?id=${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) setSands(x => x.filter(y => y.id !== id));
  };
  const washSand = () => {
    if (washing) return;
    setWashing(true);
    setTimeout(() => {
      const c = sandRef.current;
      if (c) c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    }, 650);
    setTimeout(() => { setWashing(false); setWashed(true); }, 1400);
  };

  /* tap → hearts */
  const spawnHearts = useCallback((x: number, y: number, count = 6, emojis = ["💙", "🩵", "🤍", "💎", "🐚", "✨"]) => {
    const batch: Heart[] = Array.from({ length: count }, () => ({
      id: heartId.current++,
      x: x + (Math.random() * 80 - 40),
      y: y + (Math.random() * 20 - 10),
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setHearts(hs => [...hs, ...batch]);
    setTimeout(() => setHearts(hs => hs.filter(h => !batch.some(b => b.id === h.id))), 1800);
  }, []);

  const onRootClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!opened) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, .remas-card, .remas-letter")) return;
    spawnHearts(e.clientX, e.clientY);
    playChime();
    setLoveCount(c => { save("love", c + 1); return c + 1; });
  };

  const toggleFav = (msg: string) => {
    const has = favs.includes(msg);
    const next = has ? favs.filter(f => f !== msg) : [msg, ...favs];
    setFavs(next);
    save("favs", next);
    if (!has) track("fav", msg);
  };

  const openBottle = () => {
    setBottleShaking(true);
    setTimeout(() => {
      setBottleShaking(false);
      const msg = BOTTLE_MESSAGES[Math.floor(Math.random() * BOTTLE_MESSAGES.length)];
      setBottleMsg(msg);
      track("bottle", msg);
    }, 650);
  };

  const runAway = () => {
    setNoTries(n => n + 1);
    setNoPos({ x: Math.random() * 160 - 80, y: Math.random() * 120 - 60 });
  };
  const onYes = (e: React.MouseEvent<HTMLButtonElement>) => { setSaidYes(true); save("saidYes", true); track("yes", noTries ? `بعد ما حاولت تضغط «لا» ${noTries} مرة` : undefined); spawnHearts(e.clientX, e.clientY, 18); };

  const makeWish = () => {
    if (wish === 0) { setWish(1); return; }
    if (wish === 1) { track("moon"); setShooting(true); setWish(2); setTimeout(() => setShooting(false), 1600); }
  };

  const setMood = (m: typeof MOODS[number], e: React.MouseEvent<HTMLButtonElement>) => {
    setStock(s => {
      const last = s[s.length - 1];
      const next = Math.max(1, Math.round((last + m.delta + (Math.random() * 4 - 2)) * 10) / 10);
      const arr = [...s, next].slice(-30);
      save("stock", arr);
      return arr;
    });
    setNews(m.news);
    track("mood", `${m.emoji} ${m.label}`);
    if (m.delta < 0) { setCrash(true); setTimeout(() => setCrash(false), 700); spawnHearts(e.clientX, e.clientY, 5, ["📉", "💸", "😰"]); }
    else spawnHearts(e.clientX, e.clientY, 6, ["📈", "💙", "🤑"]);
  };

  const redeem = (id: string) => {
    if (used.includes(id)) return;
    const arr = [...used, id];
    setUsed(arr);
    save("coupons", arr);
    const cp = COUPONS.find(x => x.id === id);
    track("coupon", cp ? `${cp.emoji} ${cp.title}` : id);
  };

  const runCommand = (c: typeof COMMANDS[number]) => {
    setCmdBusy(true);
    setCmdReply(null);
    track("command", `${c.emoji} ${c.label}`);
    setTimeout(() => { setCmdBusy(false); setCmdReply(c.reply); }, 900);
  };

  /* derived */
  const stats = useMemo(() => {
    if (!now) return null;
    const bd = nextBirthday(now);
    const diff = Math.max(0, bd.getTime() - now.getTime());
    const d = Math.floor(diff / 86_400_000);
    const hh = Math.floor((diff % 86_400_000) / 3_600_000);
    const mm = Math.floor((diff % 3_600_000) / 60_000);
    const ss = Math.floor((diff % 60_000) / 1000);
    const daysAlive = Math.floor((now.getTime() - riyadhMidnight(BIRTH.year, BIRTH.month, BIRTH.day)) / DAY);
    const r = riyadh(now.getTime());
    let age = r.y - BIRTH.year;
    if (r.m < BIRTH.month || (r.m === BIRTH.month && r.d < BIRTH.day)) age--;
    const turning = birthYearOf(bd) - BIRTH.year;
    const forecast = FORECASTS[(r.d + r.m - 1) % FORECASTS.length];
    return { d, hh, mm, ss, daysAlive, age, turning, today: isBirthdayToday(now) || forceBday, forecast };
  }, [now, forceBday]);

  const stockInfo = useMemo(() => {
    const last = stock[stock.length - 1];
    const prev = stock.length > 1 ? stock[stock.length - 2] : last;
    const change = last - prev;
    const pct = prev ? (change / prev) * 100 : 0;
    const min = Math.min(...stock), max = Math.max(...stock);
    const range = Math.max(1, max - min);
    const W = 300, H = 90;
    const pts = stock.map((v, i) => {
      const x = stock.length === 1 ? W / 2 : (i / (stock.length - 1)) * W;
      const y = H - ((v - min) / range) * (H - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { last, change, pct, pts: pts.join(" "), up: change >= 0, W, H, area: `0,${H} ${pts.join(" ")} ${W},${H}` };
  }, [stock]);

  const doors = useMemo(() => {
    if (!now) return [];
    const bd = nextBirthday(now);
    return DOORS.map((text, i) => {
      const opens = riyadhMidnight(birthYearOf(bd), BIRTH.month, BIRTH.day - (DOORS.length - 1 - i));
      return { text, day: riyadh(opens).d, open: now.getTime() >= opens };
    });
  }, [now]);

  const heroLine = useMemo(() => {
    if (!now) return null;
    const h = now.getHours();
    const greet = h < 5 ? "سهرانة؟" : h < 12 ? "صباح الخير" : "مساء الخير";
    const time = now.toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" });
    const tail = h < 5 ? "نامي يا حلوة، وأنا أفكر فيك" : "وأنا أفكر فيك";
    return `${greet} · ${time} · ${tail}`;
  }, [now]);

  const box = [
    { name: "📔 صفحات دفترك", value: notes.length, to: ".remas-notebook" },
    { name: "🏖️ رسومك على الرمل", value: sands.length, to: ".remas-sand" },
    { name: "💭 أجوبتك", value: answers.length, to: ".remas-daily" },
    { name: "🗺️ خططنا", value: plans.length ? `سوينا ${plans.filter(p => p.done).length} من ${plans.length}` : 0, to: ".remas-plans" },
    { name: "⭐ رسائلك المفضلة", value: favs.length, to: ".remas-bottle" },
    { name: "🏮 فوانيسك", value: lanterns.length, to: ".remas-lantern-card" },
    { name: "🎟️ كوبونات استخدمتيها", value: used.length, to: ".remas-coupons" },
    { name: "✨ نجوم القلب", value: `${stars.size} من ${HEART_STARS.length}`, to: ".remas-stars" },
    { name: "🫧 «أحبك» بلغات", value: `${wordsSeen.size} من ${LOVE_WORDS.length}`, to: ".remas-bubbles" },
    { name: "🎮 أفضل صيد قلوب", value: scores.hearts ?? "—", to: ".remas-games" },
  ];
  const yesScale = 1 + Math.min(noTries, 6) * 0.18;

  return (
    <div dir="rtl" lang="ar" className={`remas-root ${opened ? "remas-root--open" : ""} ${crash ? "remas-root--crash" : ""}`} onClick={onRootClick}>
      <canvas ref={canvasRef} className="remas-canvas" />

      {opened && (
        <button className="remas-moon-btn" onClick={makeWish} aria-label="تمنّي أمنية">
          {wish === 1 && <span className="remas-moon-hint">اضغطي القمر مرة ثانية وتمنّي شي ✨</span>}
          {wish === 2 && <span className="remas-moon-hint">إن شاء الله تتحقق 💫</span>}
        </button>
      )}
      {shooting && <span className="remas-shooting" aria-hidden>✨</span>}
      {opened && (
        <div className="remas-player" dir="rtl">
          <button className="remas-player__btn" onClick={() => { track(musicOn ? "music-off" : "music-on"); playMusic(!musicOn); }} aria-label={musicOn ? "إيقاف الأغنية" : "تشغيل الأغنية"}>
            {musicOn
              ? <svg viewBox="0 0 16 16" aria-hidden><rect x="4" y="3" width="2.6" height="10" rx="0.8" /><rect x="9.4" y="3" width="2.6" height="10" rx="0.8" /></svg>
              : <svg viewBox="0 0 16 16" aria-hidden><path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5z" /></svg>}
          </button>
          <button className="remas-player__btn" onClick={() => { goToSong(songIdx + 1); if (!musicOn) playMusic(true); }} aria-label="الأغنية التالية" title="التالية">
            <svg viewBox="0 0 16 16" aria-hidden><path d="M3.4 3.2v9.6a.6.6 0 0 0 .9.5l6.7-4.8a.6.6 0 0 0 0-1L4.3 2.7a.6.6 0 0 0-.9.5z" /><rect x="12.2" y="3" width="2" height="10" rx="0.7" /></svg>
          </button>
          <span dir="auto" className={`remas-player__title ${musicOn ? "remas-player__title--on" : ""}`}>{[DEFAULT_SONG, ...songs][songIdx]?.title ?? SONG_TITLE}</span>
          <input className="remas-player__vol" type="range" min={0} max={60} value={volume} dir="ltr"
            onChange={(e) => changeVolume(Number(e.target.value))} aria-label="مستوى الصوت" />
          <button className={`remas-player__btn ${soundOn ? "remas-player__btn--on" : ""}`} onClick={toggleSound} title="صوت الموج" aria-label="صوت الموج">
            <svg viewBox="0 0 24 24" aria-hidden className="remas-player__wave">
              <path d="M2 8c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
              <path d="M2 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
              <path d="M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
            </svg>
          </button>
          <button className={`remas-player__btn ${songsOpen ? "remas-player__btn--on" : ""}`} onClick={() => { setSongsOpen(o => !o); setSongNote(null); }} aria-expanded={songsOpen} aria-label="أغانيك" title="أغانيك">
            <svg viewBox="0 0 16 16" aria-hidden><rect x="2" y="3" width="8" height="1.6" rx="0.8" /><rect x="2" y="7.2" width="8" height="1.6" rx="0.8" /><rect x="2" y="11.4" width="5" height="1.6" rx="0.8" /><path d="M12.5 7v4.6a1.6 1.6 0 1 1-1-1.5V5.5l3 .9v1.5z" /></svg>
          </button>
          {songsOpen && (
            <section className="remas-songs" aria-label="أغانيك" onClick={(e) => e.stopPropagation()}>
              <header><b>أغانيك</b><button onClick={() => setSongsOpen(false)} aria-label="إغلاق">✕</button></header>
              <ol>
                {[DEFAULT_SONG, ...songs].map((sg, i) => (
                  <li key={sg.id} className={i === songIdx ? "is-on" : ""}>
                    <button className="remas-songs__play" onClick={() => { goToSong(i); playMusic(true); }}>
                      <span aria-hidden>{i === songIdx && musicOn ? "♪" : i + 1}</span><bdi>{sg.title}</bdi>
                    </button>
                    {i > 0 && <button className="remas-songs__del" onClick={() => removeSong(sg.id)} aria-label={`حذف ${sg.title}`}>✕</button>}
                  </li>
                ))}
              </ol>
              <form className="remas-field" onSubmit={(e) => { e.preventDefault(); addSong(); }}>
                <input value={songLink} onChange={(e) => setSongLink(e.target.value)} placeholder="الصقي رابط أغنية من يوتيوب" aria-label="رابط الأغنية" dir="ltr" inputMode="url" />
                <button className="remas-ghost" disabled={!songLink.trim() || songBusy || !ready}>{songBusy ? "..." : "أضيفيها"}</button>
              </form>
              {songNote && <p className="remas-songs__note" role="status">{songNote}</p>}
            </section>
          )}
        </div>
      )}

      {opened && <PingPopup />}
      {opened && <UpdatesBell posted={posted} seen={seenUpdates} onSeen={setSeenUpdates} ready={ready} />}

      {opened && (
        <div className="remas-lanterns">
          {lanterns.map(l => (
            <button key={l.id} className={`remas-lantern remas-lantern--${l.x < 39 ? "l" : "r"} ${l.fresh ? "remas-lantern--fresh" : ""}`}
              style={{ "--x": `${l.x}%`, "--f": lanternSpread(l.id), top: `${l.y}%`, animationDelay: `${(l.id % 7) * -0.9}s` } as React.CSSProperties}
              onClick={(e) => { e.stopPropagation(); showLantern(l.id); }} aria-label="أمنية">
              {lanternShown === l.id && <span className="remas-lantern__wish">{l.text}</span>}
            </button>
          ))}
        </div>
      )}

      <div ref={ytHost} className="remas-yt" aria-hidden />

      {opened && stats?.today && (
        <div className="remas-petals" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} className="remas-petal" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.73) % 9}s`, animationDuration: `${8 + (i % 5) * 1.6}s` }} />
          ))}
        </div>
      )}

      {hearts.map(h => (<span key={h.id} className="remas-heart" style={{ left: h.x, top: h.y }}>{h.emoji}</span>))}

      {!opened && (
        <div className="remas-intro">
          <button className="remas-shell" onClick={() => { setOpened(true); playMusic(true); track("open", /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "من الجوال" : "من الكمبيوتر"); }} aria-label="افتحي">
            <span className="remas-shell__emoji">🐚</span>
            <span className="remas-shell__hint">اضغطي على الصدفة يا ريماس</span>
          </button>
        </div>
      )}

      {opened && (
        <main className="remas-main">
          <header className="remas-hero">
            <div className="remas-stamp" aria-hidden>
              <svg viewBox="0 0 100 100">
                <defs><path id="remasStampRing" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" /></defs>
                <circle cx="50" cy="50" r="47" className="remas-stamp__edge" />
                <circle cx="50" cy="50" r="29" className="remas-stamp__inner" />
                <text className="remas-stamp__ring"><textPath href="#remasStampRing" textLength="234" lengthAdjust="spacing">REMAS · 26.12.2006 · ALWAYS · </textPath></text>
              </svg>
              <span className="remas-stamp__mid">{stats?.turning ?? 20}</span>
            </div>
            <p className="remas-kicker">{stats?.today ? "كل عام وانتِ بخير" : "إلى"}</p>
            <h1 className="remas-name" onClick={(e) => { e.stopPropagation(); setNameTaps(n => { if (n + 1 === 5) track("secret"); return n + 1; }); }}>
              <span key={nameIdx} className="remas-name__word">{NAMES[nameIdx]}</span>
            </h1>
            {nameTaps >= 5 && <p className="remas-secret remas-pop">🤫 لقيتي السر: أنا أحبك أكثر مما تتوقعين، ومما أقدر أكتب</p>}
            <svg className="remas-flourish" viewBox="0 0 260 34" aria-hidden>
              <path d="M8 20 C 48 6, 86 30, 128 18 S 196 6, 226 17" />
              <path d="M232 14 c-3-5-10-3-9 3 c1 4 9 9 9 9 s8-5 9-9 c1-6-6-8-9-3z" className="remas-flourish__heart" />
            </svg>
            <div className="remas-names" role="tablist" aria-label="أسماءها">
              {NAMES.map((n, i) => (
                <button key={n} className={`remas-names__item ${i === nameIdx ? "remas-names__item--on" : ""}`}
                  onClick={(e) => { e.stopPropagation(); setNameIdx(i); }}>{n}</button>
              ))}
            </div>
            {heroLine && <p className="remas-hero__line">{heroLine}</p>}
          </header>

          <nav className="remas-tabs" role="tablist" aria-label="أقسام الصفحة" onClick={(e) => e.stopPropagation()}>
            <button role="tab" aria-selected={tab === "sea"} onClick={() => setTab("sea")}>البحر</button>
            <button role="tab" aria-selected={tab === "bday"} onClick={() => { if (tab !== "bday") track("bday-tab"); setTab("bday"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
              عيد ميلادك {stats?.today ? "🎂" : "🔒"}
            </button>
          </nav>

          {/* ── Birthday tab: locked until 26 Dec, midnight Riyadh ── */}
          {tab === "bday" && stats && (
            <section className={`remas-card remas-bday ${stats.today ? "remas-bday--open" : ""}`} role="tabpanel" aria-label="عيد ميلادك">
              {stats.today ? (
                <p className="remas-bday__open remas-pop">كل عام وانتِ بخير يا ريماس 🎂<br /><small>انفتح لك 💙</small></p>
              ) : (
                <div className="remas-bday__lock">
                  <svg viewBox="0 0 24 24" aria-hidden><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.3" /></svg>
                  <p className="remas-bday__title">عيد ميلادك</p>
                  <p>مقفول لين 26 ديسمبر</p>
                  <div className="remas-bday__timer" dir="rtl" aria-label={`باقي ${stats.d} يوم و${stats.hh} ساعة و${stats.mm} دقيقة`}>
                    <span><b>{stats.d}</b>يوم</span><span><b>{pad(stats.hh)}</b>ساعة</span><span><b>{pad(stats.mm)}</b>دقيقة</span><span><b>{pad(stats.ss)}</b>ثانية</span>
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="remas-sea" hidden={tab !== "sea"} role="tabpanel" aria-label="البحر">

          {stats && (
            <section className="remas-card remas-countdown">
              {pearl(0)}
              <p className="remas-card__title">
                {stats.today ? "عيد ميلادك اليوم" : `باقي على عيد ميلادك الـ${stats.turning}`}
              </p>
              {!stats.today && (
                <div className="remas-timer">
                  <div><b>{stats.d}</b><span>يوم</span></div>
                  <div><b>{pad(stats.hh)}</b><span>ساعة</span></div>
                  <div><b>{pad(stats.mm)}</b><span>دقيقة</span></div>
                  <div><b>{pad(stats.ss)}</b><span>ثانية</span></div>
                </div>
              )}
              <p className="remas-card__foot">
                {stats.age} سنة · {stats.daysAlive.toLocaleString("en-US")} يوم وانتِ تخلين الدنيا أحلى 🌍
              </p>
            </section>
          )}

          {/* ── Daily doors ── */}
          {doors.length > 0 && (
            <section className="remas-card remas-doors">
              <p className="remas-card__title">كل يوم باب</p>
              <p className="remas-card__hint">باب جديد ينفتح كل يوم لين عيد ميلادك.</p>
              <div className="remas-doors__grid">
                {doors.map((d, i) => (
                  <button key={i} className={`remas-door ${d.open ? "" : "remas-door--locked"} ${door === i ? "remas-door--active" : ""}`}
                    disabled={!d.open} onClick={() => { if (door !== i) track("door", `${d.day} ديسمبر`); setDoor(door === i ? null : i); }}>
                    <b>{d.day}</b><small>{d.open ? (door === i ? "مفتوح" : "افتحي") : "🔒"}</small>
                  </button>
                ))}
              </div>
              {door !== null && doors[door]?.open && <p className="remas-doors__text" key={door}>{doors[door].text}</p>}
            </section>
          )}

          <DailyQuestion now={now} answers={answers} onChange={setAnswers} ready={ready} />

          {/* ── Cake ── */}
          <section className="remas-card remas-cake">
            <p className="remas-card__title">
              {stats?.today ? "طفّي الشموع وتمنّي" : "تمرين لليلة 26: طفّي الشموع"}
            </p>
            <div className="remas-cake__art" aria-hidden={false}>
              <div className="remas-cake__candles">
                {candles.map((lit, i) => (
                  <button key={i} className={`remas-candle ${lit ? "" : "remas-candle--out"}`} onClick={() => blowCandle(i)} aria-label="شمعة">
                    <span className="remas-candle__flame" />
                    {!lit && <span className="remas-candle__smoke" />}
                  </button>
                ))}
              </div>
              <div className="remas-cake__top" />
              <div className="remas-cake__body"><span>ريماس {stats?.turning ?? ""}</span></div>
              <div className="remas-cake__plate" />
            </div>
            {allBlown ? (
              <div className="remas-pop">
                <p className="remas-cake__msg">تمنّيتي؟ 🤍 أنا أمنيتي تحققت يوم عرفتك</p>
                <button className="remas-ghost" onClick={() => setCandles(Array(CANDLES).fill(true))}>ولّعيها مرة ثانية 🕯️</button>
              </div>
            ) : (
              <>
                <button className={`remas-ghost ${listening ? "remas-ghost--live" : ""}`} onClick={listenForBlow}>
                  {listening ? "🎙️ انفخي على المايك بقوة... (اضغطي هنا للإيقاف)" : "🌬️ انفخي فعلياً (المايك)، أو اضغطي الشموع"}
                </button>
                {listening && <div className="remas-mic" dir="ltr" aria-hidden><i style={{ width: `${Math.round(micLevel * 100)}%` }} /></div>}
                {micNote && <p className="remas-card__foot remas-pop" role="status">{micNote}</p>}
              </>
            )}
          </section>

          {/* ── 20 wishes ── */}
          <section className="remas-card remas-wishes">
            <p className="remas-card__title">{TWENTY_WISHES.length} أمنية لعمرك الـ{stats?.turning ?? 20}</p>
            <div className="remas-wishes__page"
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) setWishIdx(i => Math.min(TWENTY_WISHES.length - 1, Math.max(0, i + (dx > 0 ? 1 : -1))));
                touchX.current = null;
              }}>
              <span className="remas-wishes__num">{wishIdx + 1}</span>
              <p className="remas-wishes__text" key={wishIdx}>{TWENTY_WISHES[wishIdx]}</p>
            </div>
            <div className="remas-wishes__nav">
              <button className="remas-ghost" disabled={wishIdx === 0} onClick={() => setWishIdx(i => i - 1)}>→ السابقة</button>
              <span className="remas-wishes__count">{wishIdx + 1} / {TWENTY_WISHES.length}</span>
              <button className="remas-ghost" disabled={wishIdx === TWENTY_WISHES.length - 1} onClick={() => setWishIdx(i => i + 1)}>التالية ←</button>
            </div>
          </section>

          {/* ── Mood → Ali stock ── */}
          <section className={`remas-card remas-stock ${stockInfo.up ? "remas-stock--up" : "remas-stock--down"}`}>
              {pearl(1)}
            <p className="remas-card__title">كيف مزاجك اليوم؟</p>
            <div className="remas-moods">
              {MOODS.map(m => (
                <button key={m.emoji} className="remas-mood" onClick={(e) => setMood(m, e)} title={m.label}>
                  <span>{m.emoji}</span><small>{m.label}</small>
                </button>
              ))}
            </div>
            <div className="remas-ticker" dir="ltr">
              <div className="remas-ticker__head">
                <span className="remas-ticker__sym">ALI</span>
                <span className="remas-ticker__name" dir="rtl">سهم علي · بورصة ريماس</span>
              </div>
              <div className="remas-ticker__price">
                <b>{stockInfo.last.toFixed(1)}</b>
                <span>{stockInfo.up ? "▲" : "▼"} {Math.abs(stockInfo.change).toFixed(1)} ({Math.abs(stockInfo.pct).toFixed(1)}%)</span>
              </div>
              <svg viewBox={`0 0 ${stockInfo.W} ${stockInfo.H}`} className="remas-chart" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="remasFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={stockInfo.area} fill="url(#remasFill)" />
                <polyline points={stockInfo.pts} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
            </div>
            <p className="remas-news" key={news}>{news}</p>
            {stockInfo.last < 40 && <p className="remas-card__foot">⚠️ علي على وشك الإفلاس العاطفي. يرجى الضغط على 😍 لإنقاذه</p>}
            {stockInfo.last > 180 && <p className="remas-card__foot">🏆 علي صار أغنى واحد بالدنيا... بسببك</p>}
          </section>

          {/* ── Reasons ── */}
          <section className="remas-card remas-reasons">
            <p className="remas-card__title">ليش أحبك؟ اضغطي الصدف</p>
            <div className="remas-reasons__grid">
              {REASONS.map((r, i) => {
                const open = revealed.has(i);
                return (
                  <button key={i} className={`remas-reason ${open ? "remas-reason--open" : ""}`}
                    onClick={(e) => { if (open) return; track("reason", r.text); setRevealed(s => { const n = new Set(s).add(i); save("reasons", [...n]); return n; }); spawnHearts(e.clientX, e.clientY, 4); }}>
                    {open ? (<><span className="remas-reason__emoji">{r.emoji}</span><span>{r.text}</span></>) : (<span className="remas-reason__shell">🐚</span>)}
                  </button>
                );
              })}
            </div>
            {revealed.size === REASONS.length && (
              <p className="remas-card__foot remas-pop">وهذي بس اللي قدرت أكتبها... الباقي ما يكفيه بحر 💙</p>
            )}
          </section>

          {/* ── Constellation ── */}
          <section className="remas-card remas-stars">
            <p className="remas-card__title">وصّلي النجوم</p>
            <svg viewBox="0 0 200 170" className={`remas-stars__sky ${stars.size === HEART_STARS.length ? "remas-stars__sky--done" : ""}`}>
              {SKY_DUST.map((d, i) => <circle key={`d${i}`} cx={d.x} cy={d.y} r={d.r} className="remas-stars__dust" />)}
              {HEART_STARS.map((p, i) => {
                const q = HEART_STARS[(i + 1) % HEART_STARS.length];
                const on = stars.has(i) && stars.has((i + 1) % HEART_STARS.length);
                return on ? <line key={`l${i}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="remas-stars__line" /> : null;
              })}
              {HEART_STARS.map((p, i) => (
                <g key={i} className={`remas-stars__star ${stars.has(i) ? "remas-stars__star--on" : ""}`}
                  onClick={(e) => {
                    if (stars.has(i)) return;
                    setStars(s => { const n = new Set(s).add(i); save("stars", [...n]); return n; });
                    playChime(NOTES[i % NOTES.length], 0.1);
                    if (stars.size + 1 === HEART_STARS.length) track("stars");
                    if (stars.size + 1 === HEART_STARS.length) spawnHearts(e.clientX, e.clientY, 14, ["💙", "⭐", "✨", "🌟"]);
                  }}>
                  <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={stars.has(i) ? 3.6 : 2.4} />
                </g>
              ))}
            </svg>
            <p className="remas-card__foot" key={stars.size === HEART_STARS.length ? "d" : "n"}>
              {stars.size === HEART_STARS.length
                ? "حتى النجوم لما تجتمع... ترسم اللي بقلبي لك 💙"
                : `اضغطي كل النجوم وشوفي وش ترسم (${stars.size}/${HEART_STARS.length})`}
            </p>
          </section>

          {/* ── Lanterns ── */}
          <section className="remas-card remas-lantern-card">
            <p className="remas-card__title">أطلقي فانوس بأمنية</p>
            <p className="remas-card__hint">اكتبي أمنيتك، والفانوس يطير ويبقى في سماك. اضغطيه بعدين وتشوفين أمنيتك. (وأنا بعد أشوفها 👀)</p>
            <div className="remas-field">
              <input value={lanternText} onChange={(e) => setLanternText(e.target.value)} maxLength={80}
                onKeyDown={(e) => { if (e.key === "Enter") releaseLantern(); }} placeholder="أتمنى..." />
              <button className="remas-ghost" onClick={releaseLantern} disabled={!lanternText.trim()}>أطلقيه</button>
            </div>
            {lanterns.length > 0 && <p className="remas-card__foot">في سماك الحين {lanterns.length} {lanterns.length === 1 ? "فانوس" : "فوانيس"} 🏮</p>}
          </section>

          {/* ── Heartbeat ── */}
          <section className="remas-card remas-beat">
            <p className="remas-card__title">حطي إصبعك هنا</p>
            <button className={`remas-beat__pad ${beating ? "remas-beat__pad--on" : ""}`}
              style={{ animationDuration: `${60 / bpm}s` }}
              onPointerDown={() => { setBeating(true); track("heartbeat"); }} onPointerUp={() => setBeating(false)}
              onPointerLeave={() => setBeating(false)} onPointerCancel={() => setBeating(false)}
              onContextMenu={(e) => e.preventDefault()} aria-label="نبض">
              <svg viewBox="0 0 32 29" aria-hidden><path d="M16 28.5S1 19.6 1 9.3C1 4.7 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.7 8 8.3C31 19.6 16 28.5 16 28.5z" /></svg>
            </button>
            <p className="remas-beat__bpm" dir="ltr">{bpm} <small>BPM</small></p>
            <p className="remas-card__foot">{beating ? (bpm >= 140 ? "شفتي؟ هذا اللي تسوينه فيني" : "هذا قلبي... لاحظي وش يصير له") : "اضغطي واستمري ضاغطة"}</p>
          </section>

          {/* ── Remote control ── */}
          <section className="remas-card remas-remote">
              {pearl(2)}
            <p className="remas-card__title">ريموت التحكم بعلي</p>
            <div className="remas-remote__grid">
              {COMMANDS.map(c => (
                <button key={c.label} className="remas-cmd" disabled={cmdBusy} onClick={() => runCommand(c)}>
                  <span>{c.emoji}</span>{c.label}
                </button>
              ))}
            </div>
            <p className="remas-remote__out" key={cmdReply ?? (cmdBusy ? "busy" : "idle")}>
              {cmdBusy ? "⏳ جاري تنفيذ الأمر..." : cmdReply ?? "اختاري أمر، وعلي ينفّذ على طول"}
            </p>
          </section>

          {/* ── Coupons ── */}
          <section className="remas-card remas-coupons">
            <p className="remas-card__title">كوبونات ريماس</p>
            <p className="remas-coupons__hint">اضغطي الكوبون عشان تستخدمينه (وعلي ملزم ينفّذ)</p>
            <div className="remas-coupons__grid">
              {COUPONS.map(c => {
                const done = used.includes(c.id);
                return (
                  <button key={c.id} className={`remas-coupon ${done ? "remas-coupon--used" : ""}`} onClick={() => redeem(c.id)}>
                    <span className="remas-coupon__emoji">{c.emoji}</span>
                    <span className="remas-coupon__title">{c.title}</span>
                    <span className="remas-coupon__sub">{c.sub}</span>
                    {done && <span className="remas-coupon__stamp">مستخدم ✓</span>}
                  </button>
                );
              })}
            </div>
            {used.length === COUPONS.length && <p className="remas-card__foot remas-pop">خلصتي الكوبونات؟ ولا يهمك، كلها تتجدد كل يوم أشوفك فيه 😌</p>}
          </section>

          <Games scores={scores} onChange={setScores} ready={ready} />

          <Plans plans={plans} onChange={setPlans} ready={ready} />

          {/* ── Scratch card ── */}
          <section className="remas-card remas-scratch">
            <p className="remas-card__title">بطاقة مفاجأة</p>
            <div className="remas-scratch__box">
              <div className="remas-scratch__prize">
                <b>{SCRATCH_PRIZE.title}</b>
                <span>{SCRATCH_PRIZE.sub}</span>
              </div>
              <canvas ref={scratchRef} className={`remas-scratch__cover ${scratched ? "remas-scratch__cover--gone" : ""}`}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scratching.current = true; scratchAt(e); }}
                onPointerMove={scratchAt} onPointerUp={() => { scratching.current = false; }} onPointerCancel={() => { scratching.current = false; }} />
            </div>
            {scratched && <p className="remas-card__foot remas-pop">صوّريها وأرسليها لي، وهي رسمياً صالحة 📸</p>}
          </section>

          {/* ── Bottle ── */}
          <section className="remas-card remas-bottle">
              {pearl(3)}
            <p className="remas-card__title">رسالة في قارورة</p>
            <button className={`remas-bottle__btn ${bottleShaking ? "remas-bottle__btn--shake" : ""}`} onClick={openBottle}>🍾</button>
            <p className="remas-bottle__msg" key={bottleMsg ?? "empty"}>{bottleMsg ?? "اضغطي القارورة وشوفي وش أرسل لك البحر"}</p>
            {bottleMsg && (
              <button className="remas-ghost" onClick={() => toggleFav(bottleMsg)} disabled={!ready} aria-pressed={favs.includes(bottleMsg)}>
                {favs.includes(bottleMsg) ? "★ محفوظة عندك" : "☆ احفظيها"}
              </button>
            )}
            {favs.length > 0 && (
              <details className="remas-keep__past">
                <summary>رسائلك المفضلة ({favs.length})</summary>
                <ul>{favs.map(f => <li key={f}><p>{f}</p><button onClick={() => toggleFav(f)}>إزالة</button></li>)}</ul>
              </details>
            )}
          </section>

          {/* ── Open when ── */}
          <section className="remas-card remas-openwhen">
            <p className="remas-card__title">افتحيها لما…</p>
            <div className="remas-openwhen__list">
              {OPEN_WHEN.map((o, i) => (
                <div key={i} className={`remas-ow ${openWhen === i ? "remas-ow--open" : ""}`}>
                  <button className="remas-ow__head" onClick={() => { if (openWhen !== i) track("openwhen", o.label); setOpenWhen(openWhen === i ? null : i); }}>
                    <span className="remas-ow__emoji">{openWhen === i ? "💌" : "✉️"}</span>
                    <span>افتحيها {o.label}</span>
                    <span className="remas-ow__icon">{o.emoji}</span>
                  </button>
                  {openWhen === i && <p className="remas-ow__text">{o.text}</p>}
                </div>
              ))}
            </div>
          </section>

          {/* ── Question ── */}
          <section className="remas-card remas-question">
            {saidYes ? (
              <p className="remas-question__yay remas-pop">وأنا أحبك أكثر 😌💙<br /><small>كنت عارف إنك بتضغطين ايه</small></p>
            ) : (
              <>
                <p className="remas-card__title">سؤال سريع</p>
                <p className="remas-question__q">تحبيني؟ 👀</p>
                <div className="remas-question__btns">
                  <button className="remas-yes" style={{ transform: `scale(${yesScale})` }} onClick={onYes}>ايه 💙</button>
                  <button className="remas-no"
                    style={noPos ? { transform: `translate(${noPos.x}px, ${noPos.y}px)` } : undefined}
                    onMouseEnter={runAway} onTouchStart={runAway} onClick={runAway}>
                    {NO_LABELS[Math.min(noTries, NO_LABELS.length - 1)]}
                  </button>
                </div>
              </>
            )}
          </section>

          {/* ── Meter ── */}
          <section className="remas-card remas-meter">
            <p className="remas-card__title">كم أحبك؟</p>
            <div className="remas-meter__bar" dir="ltr"><div className="remas-meter__fill" style={{ width: `${meter}%` }} /></div>
            <p className="remas-meter__label">
              {meter >= 100 ? "خلاص... ما يكفي الشريط. ∞ 💙" : meter === 0 ? "اضغطي واستمري ضاغطة 👇" : `${meter}%`}
            </p>
            <button className="remas-hold"
              onMouseDown={() => setHolding(true)} onMouseUp={() => setHolding(false)} onMouseLeave={() => setHolding(false)}
              onTouchStart={() => setHolding(true)} onTouchEnd={() => setHolding(false)}>
              {meter >= 100 ? "🫶" : "استمري ضاغطة"}
            </button>
          </section>

          {/* ── Sand ── */}
          <section className="remas-card remas-sand">
              {pearl(4)}
            <p className="remas-card__title">اكتبي شي على الرمل</p>
            <div className="remas-sand__box">
              <canvas ref={sandRef} className="remas-sand__canvas"
                onPointerDown={sandDown} onPointerMove={sandMove} onPointerUp={sandUp} onPointerCancel={sandUp} />
              {washing && <div className="remas-sand__wave" aria-hidden />}
            </div>
            <div className="remas-sand__actions">
              <button className="remas-ghost" onClick={saveSand} disabled={washing || sandSaving}>{sandSaving ? "جاري الحفظ..." : "📌 احفظيها"}</button>
              <button className="remas-ghost" onClick={washSand} disabled={washing}>🌊 خلّي الموج يمسحها</button>
              <button className="remas-ghost" onClick={() => { paintSandText(); setWashed(false); }}>✍️ من جديد</button>
            </div>
            {washed && <p className="remas-card__foot remas-pop">الموج يمسح الرمل... بس عمره ما يمسحك من قلبي 💙</p>}
            {sandNote && <p className="remas-card__foot remas-pop" role="status">{sandNote}</p>}
            {sands.length > 0 && (
              <div className="remas-album">
                {sands.map(d => (
                  <figure key={d.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.image} alt={`رسمة ${shortDate(d.id)}`} loading="lazy" />
                    <figcaption><time>{shortDate(d.id)}</time><button onClick={() => deleteSand(d.id)}>حذف</button></figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <Notebook notes={notes} onChange={setNotes} ready={ready} />

          {/* ── Paper boat ── */}
          <section className="remas-card remas-boat">
            <p className="remas-card__title">أرسلي لي قارب ورق</p>
            <p className="remas-card__hint">اكتبي لي أي شي، والقارب يوصله لي على الواتساب.</p>
            <textarea value={boatText} onChange={(e) => setBoatText(e.target.value)} rows={3} maxLength={500} placeholder="علي..." />
            <div className="remas-boat__sea">
              <span className={`remas-boat__ship ${sailing ? "remas-boat__ship--go" : ""}`}>⛵</span>
            </div>
            <button className="remas-ghost" onClick={sendBoat} disabled={!boatText.trim() || sailing}>{sailing ? "القارب في الطريق..." : "أرسليه"}</button>
          </section>

          {/* ── Letter ── */}
          <section className="remas-card remas-letter-card">
            {!letterOpen ? (
              <button className="remas-envelope" onClick={() => { setLetterOpen(true); track("letter"); }}>💌 <span>افتحي رسالتي</span></button>
            ) : (
              <pre className="remas-letter">{typed}<span className="remas-cursor">▍</span></pre>
            )}
          </section>

          {/* ── Love bubbles ── */}
          <section className="remas-card remas-bubbles">
            <p className="remas-card__title">أحبك بكل اللغات</p>
            <p className="remas-card__hint">فقّعي الفقاعات 🫧</p>
            <div className="remas-bubbles__tank">
              {bubbleSeed.map((seed, slot) => (
                <button key={seed} className="remas-bubble" onClick={(e) => popBubble(slot, e)} aria-label="فقاعة"
                  style={{ left: `${8 + slot * 13}%`, animationDuration: `${6 + ((seed * 7) % 5)}s`, animationDelay: `${seed < 100 ? -slot * 1.1 : 0}s`, width: 34 + ((seed * 3) % 4) * 6, height: 34 + ((seed * 3) % 4) * 6 }} />
              ))}
              {popped.map(p => (
                <span key={p.id} className="remas-popword" style={{ left: p.x }}>
                  <b dir="auto">{p.word}</b><small>{p.lang}</small>
                </span>
              ))}
            </div>
            <p className="remas-card__foot">
              {wordsSeen.size === 0 ? "كل فقاعة فيها «أحبك» بلغة" : wordsSeen.size >= LOVE_WORDS.length ? "قلتها لك بكل اللغات... وبعدها ما تكفي 💙" : `قلتها لك بـ ${wordsSeen.size} من ${LOVE_WORDS.length} لغة`}
            </p>
          </section>

          {/* ── Time capsule ── */}
          <section className="remas-card remas-capsule">
            <p className="remas-card__title">رسالة لريماس بعمر {(stats?.turning ?? 20) + 1}</p>
            {!capsule ? (
              <>
                <p className="remas-card__hint">اكتبي رسالة لنفسك. تنقفل، وما تنفتح إلا في عيد ميلادك الجاي.</p>
                <textarea className="remas-input" value={capsuleDraft} onChange={(e) => setCapsuleDraft(e.target.value)} rows={4} maxLength={1000} placeholder="عزيزتي ريماس..." />
                <button className="remas-ghost" onClick={sealCapsule} disabled={!capsuleDraft.trim()}>اقفليها 🔒</button>
              </>
            ) : now && now.getTime() >= capsule.opens ? (
              capsuleOpen
                ? <p className="remas-capsule__text remas-pop">{capsule.text}</p>
                : <button className="remas-ghost" onClick={() => setCapsuleOpen(true)}>جا وقتها! افتحي رسالتك 💌</button>
            ) : (
              <div className="remas-capsule__sealed">
                <span className="remas-capsule__seal">🔒</span>
                <p>مقفولة لين {new Date(capsule.opens).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" })}</p>
                <small>باقي {Math.ceil((capsule.opens - (now?.getTime() ?? 0)) / 86_400_000)} يوم</small>
              </div>
            )}
          </section>

          {/* ── Everything she saved ── */}
          {ready && (
            <section className="remas-card remas-box">
              <p className="remas-card__title">صندوق ريماس</p>
              <p className="remas-card__hint">كل شي سويتيه هنا محفوظ لك. اضغطي على أي شي عشان تروحين له.</p>
              <ul>
                {box.map(b => (
                  <li key={b.name}><button onClick={() => document.querySelector(b.to)?.scrollIntoView({ behavior: "smooth", block: "center" })}>
                    <span>{b.name}</span><b dir="auto">{b.value}</b>
                  </button></li>
                ))}
              </ul>
            </section>
          )}

          {/* ── Pearl secret ── */}
          {pearls.length === PEARLS && (
            <section className="remas-card remas-secret-card remas-pop">
              <p className="remas-card__title">سر اللؤلؤ</p>
              <p className="remas-capsule__text">{PEARL_SECRET}</p>
            </section>
          )}

          </div>

          <footer className="remas-foot">
            <p className="remas-foot__pearls">{pearls.length < PEARLS ? `فيه ${PEARLS} لؤلؤات مخبّية في الصفحة. لقيتي ${pearls.length}` : "لقيتي كل اللؤلؤ 🤍"}</p>
            <p>اضغطي بأي مكان في الماي 💙 · واضغطي القمر كمان 🌙 · واضغطي اسمك 5 مرات 🤫</p>
            {loveCount > 0 && <p className="remas-foot__count">انحبيتي {loveCount} {loveCount === 1 ? "مرة" : loveCount === 2 ? "مرتين" : "مرة"} في هالصفحة</p>}
          </footer>
        </main>
      )}
    </div>
  );
}
