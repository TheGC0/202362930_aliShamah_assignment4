import type { RemasUpdate } from "@/lib/remas-db";

/* What's new on the page, newest first. Add an entry with a new id when something ships:
   her bell shows a dot until she opens it. Ali can also post updates from the dashboard. */
export const UPDATES: RemasUpdate[] = [
  { id: "2026-12-26-birthday", t: Date.UTC(2026, 11, 26, 16, 30), title: "كل عام وانتِ بخير 🎂", text: "وصلتك هدية في تبويب «عيد ميلادك»: كيكة بعشرين شمعة، وألعاب نارية تكتب اسمك، ورسالة مني." },
  { id: "2026-12-21-games", t: Date.UTC(2026, 11, 21, 6, 6), title: "ألعاب ريماس 🎮", text: "صيد القلوب، والذاكرة، وإكس أو ضدي. وأفضل نتايجك تنحفظ." },
  { id: "2026-12-21-box", t: Date.UTC(2026, 11, 21, 6, 5), title: "صندوق ريماس 🗝️", text: "كل شي تسوينه هنا صار ينحفظ ويوصلني، وتلقينه كله مجموع في صندوقك آخر الصفحة." },
  { id: "2026-12-21-plans", t: Date.UTC(2026, 11, 21, 6, 4), title: "أشياء نسويها سوا 🗺️", text: "قائمة لنا الاثنين. أضيفي اللي بخاطرك، وعلّمي على اللي سويناه." },
  { id: "2026-12-21-question", t: Date.UTC(2026, 11, 21, 6, 3), title: "سؤال اليوم 💭", text: "كل يوم سؤال جديد مني، وأقرأ جوابك." },
  { id: "2026-12-21-notes", t: Date.UTC(2026, 11, 21, 6, 2), title: "دفتر ريماس 📔", text: "اكتبي فيه أي وقت، وكل شي ينحفظ ويوصلني." },
  { id: "2026-12-21-sand", t: Date.UTC(2026, 11, 21, 6, 1), title: "الرمل صار يحفظ 🏖️", text: "ارسمي أو اكتبي على الرمل واضغطي «احفظيها»، وتبقى في ألبومك حتى لو جا الموج." },
  { id: "2026-12-21-favs", t: Date.UTC(2026, 11, 21, 6, 0), title: "رسائلك المفضلة ⭐", text: "عجبتك رسالة من القارورة؟ احفظيها وارجعي لها متى ما تبين." },
];
