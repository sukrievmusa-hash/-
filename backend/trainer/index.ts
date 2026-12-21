// Рейтинг тренажёра к тесту (Supabase Edge Function mr-trainer): без Telegram, участвуют все по умолчанию.
// POST / — сайт присылает свои итоги по предметам (лучший результат, сумма процентов, число тестов) и, если нужно,
// имя или «скрыть меня»; в ответ приходят таблицы по предметам: место, лучший и средний результат.
// Деплоится с verify_jwt = false; меняет только строки со своим случайным device_id.
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
};
const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const cleanNick = (v: unknown) => typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20) : "";

// фильтр ников: только буквы/цифры/пробел и . _ - ( ) '; без смайликов; без мата и непристойностей (рус/каз/англ)
const LOOK: Record<string, string> = { a: "а", e: "е", o: "о", p: "р", c: "с", x: "х", y: "у", k: "к", m: "м", t: "т", h: "н", b: "в", i: "и", u: "и" };
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", "$": "s" };
const STRONG_RU = ["хуй","хуе","хуя","хуи","хуё","пизд","пезд","ебат","ебан","ебал","ебл","ебуч","ебну","заеб","наеб","уеб","поеб","долбоеб","бляд","блят","блеат","мудак","мудил","мудозв","пидор","пидар","пидр","педик","гандон","гондон","залуп","шлюх","шалав","дроч","говн","дерьм","срак","сраны","трахн","трахат","трахал","сиськ","письк","педофил","нахуй","похуй","отсос","минет","курва","ублюд","выблял","нигер","нигга","гитлер","нацист","сперм","оргазм","порно","секс","вагин","пенис","хуй"];
const WEAK_RU = new Set(["анал","анус","член","хер","сука","суки","суке","суку","сучка","чмо","жопа","жопу","жопы","еб","ёб","муд","сучара","сучки"]);
const STRONG_KZ = ["сиктир","сікт","сіқт","сиқт","сикем","сіктір","амына","аміна","амшық","амшык","жезөкше","жезокше","көтен","қотақ","котак","қашақ"];
const STRONG_EN = ["fuck","fuk","fck","shit","bitch","cunt","dick","cock","pussy","whore","slut","nigg","faggot","rape","porn","nazi","hitler","asshole","penis","vagina","sperm","orgasm","blowjob","handjob","cumshot","anal"];
const WEAK_EN = new Set(["sex","cum","tits","boob","boobs","ass","gay"]);
const nonLetters = /[^\p{L}\p{N}]+/gu;
function badNick(raw: string): "chars" | "words" | null {
  if (!/^[\p{L}\p{N} ._()\-']+$/u.test(raw) || /\p{Extended_Pictographic}/u.test(raw)) return "chars";
  const low = raw.toLowerCase();
  const leet = low.replace(/[01345@$]/g, (c) => LEET[c]);
  const toCyr = (t: string) => t.replace(/[a-z]/g, (c) => LOOK[c] ?? c).replace(/ё/g, "е").replace(/(.)\1+/g, "$1");
  const enJoined = leet.replace(nonLetters, "").replace(/(.)\1+/g, "$1");
  const ruJoined = toCyr(low.replace(nonLetters, ""));
  const ruJoined2 = toCyr(low.replace(/3/g, "з").replace(/0/g, "о").replace(/[46]/g, "ч").replace(nonLetters, ""));
  const tokens = low.split(nonLetters).filter(Boolean);
  // сильные основы ищем в склеенном тексте (обход «х у й», «xуй», «пи3да»)
  const strongRu = STRONG_RU.filter((w) => !WEAK_RU.has(w)).map((w) => toCyr(w));
  for (const w of strongRu) if (w.length >= 3 && (ruJoined.includes(w) || ruJoined2.includes(w))) return "words";
  for (const w of STRONG_KZ) if (ruJoined.includes(toCyr(w))) return "words";
  for (const w of STRONG_EN) if (enJoined.includes(w) || enJoined.replace(/[^a-z]/g, "").includes(w)) return "words";
  // короткие основы — только целыми словами/началом слова, чтобы не ловить «Херсон», «канал», «Аскар»
  for (const t of tokens) {
    const c = toCyr(t);
    for (const w of WEAK_RU) { const k = toCyr(w); if (c === k) return "words"; }
    if (c.startsWith("анальн")) return "words";
    const e = t.replace(/[01345@$]/g, (ch) => LEET[ch]);
    if (WEAK_EN.has(e)) return "words";
  }
  return null;
}
const SUBJECTS = ["eng", "ikt", "math", "phys"];
// изумрудный ник: владелец «Муса»
const EMERALD = new Set(["02fbda6a-83c5-4dac-bdf6-fff056b255c7"]);
// донаты в тенге (суммарно): 500 / 1000 / 2000 / 5000 / 10000 / 15000 -> уровни 1..6; суммы вносит владелец вручную
const tierOf = (a: number) => a >= 15000 ? 6 : a >= 10000 ? 5 : a >= 5000 ? 4 : a >= 2000 ? 3 : a >= 1000 ? 2 : a >= 500 ? 1 : 0;
const STYLE_OK = /^(auto|none|gold|emerald|d[1-6])$/;
const clamp = (v: unknown, lo: number, hi: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};

// сообщение владельцу в Telegram (бот @opoil_bot): кто, сколько, кнопки «Активировать» / «Отклонить»
async function notifyOwner(id: string, amt: number) {
  try {
    const c = Object.fromEntries((await sql`select key, value from mathrepeat.config where key in ('bot_token', 'admin_chat')`).map((r) => [r.key, r.value]));
    if (!c.bot_token || !c.admin_chat) return;
    const nick = (await sql`select nick from mathrepeat.trainer where device_id = ${id}::text`)[0]?.nick ?? "";
    const tier = ["", "Янтарь", "Сапфир", "Аметист", "Рубин", "Бриллиант", "Легенда"][tierOf(amt)] || "—";
    await fetch(`https://api.telegram.org/bot${c.bot_token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: c.admin_chat,
        text: `💰 Заявка на донат\n${nick} · ${amt} ₸ (${tier})\n\nПроверь Kaspi: пришёл ли перевод. Если да, жми «Активировать».`,
        reply_markup: { inline_keyboard: [[{ text: "✅ Активировать", callback_data: "dn:" + id }, { text: "✕ Отклонить", callback_data: "dx:" + id }]] },
      }),
    });
  } catch (e) { console.error("notify failed", e); }
}

async function trainer(b: Record<string, unknown>) {
  const id = String(b.id ?? "");
  if (!UUID.test(id)) return json({ error: "bad id" }, 400);
  let nick = cleanNick(b.nick);
  const nickError = nick ? badNick(nick) : null;
  if (nickError) nick = "";
  const show = typeof b.show === "boolean" ? b.show : null;
  const guest = "Студент " + (1000 + Math.floor(Math.random() * 9000));
  await sql`
    insert into mathrepeat.trainer (device_id, nick, show_top)
    values (${id}::text, ${nick || guest}::text, coalesce(${show}::boolean, true))
    on conflict (device_id) do update set
      nick = coalesce(nullif(${nick}::text, ''), mathrepeat.trainer.nick),
      show_top = coalesce(${show}::boolean, mathrepeat.trainer.show_top),
      updated_at = now()`;
  const don = b.donate && typeof b.donate === "object" ? b.donate as Record<string, unknown> : null;
  if (don) {
    // заявка «я перевёл»: только запись, цвет включает владелец
    const amt = clamp(don.amount, 500, 1000000);
    const prev = (await sql`select amount from mathrepeat.trainer_requests where device_id = ${id}::text`)[0];
    await sql`insert into mathrepeat.trainer_requests (device_id, amount) values (${id}::text, ${amt}::int)
      on conflict (device_id) do update set amount = excluded.amount, created_at = now()`;
    if (!prev || prev.amount !== amt) await notifyOwner(id, amt); // одно сообщение на заявку, без повторов
  }
  const adm = b.admin && typeof b.admin === "object" && EMERALD.has(id) ? b.admin as Record<string, unknown> : null;
  if (adm) {
    let dev = String(adm.device ?? "");
    const code = String(adm.code ?? "").toLowerCase().replace(/[^0-9a-f]/g, "");
    if (!UUID.test(dev) && code.length >= 4) {
      const f = await sql`select device_id from mathrepeat.trainer where device_id like ${code + "%"}::text limit 2`;
      if (f.length === 1) dev = f[0].device_id as string;
    }
    if (UUID.test(dev)) {
      const add = adm.reject === true ? 0 : clamp(adm.add, 0, 1000000);
      if (add > 0) {
        await sql`insert into mathrepeat.trainer_donors (device_id, amount) values (${dev}::text, ${add}::int)
          on conflict (device_id) do update set amount = mathrepeat.trainer_donors.amount + excluded.amount, updated_at = now()`;
      }
      await sql`delete from mathrepeat.trainer_requests where device_id = ${dev}::text`;
    }
  }
  const sc = b.scores && typeof b.scores === "object" ? b.scores as Record<string, Record<string, unknown>> : {};
  for (const s of SUBJECTS) {
    const x = sc[s];
    if (!x || typeof x !== "object") continue;
    const n = clamp(x.n, 0, 100000), best = clamp(x.best, 0, 100), sum = clamp(x.sum, 0, n * 100);
    if (!n) continue;
    await sql`
      insert into mathrepeat.trainer_scores (device_id, subject, best, sum, n)
      values (${id}::text, ${s}::text, ${best}::int, ${sum}::int, ${n}::int)
      on conflict (device_id, subject) do update set best = excluded.best, sum = excluded.sum, n = excluded.n, updated_at = now()`;
  }
  const mr = b.mar && typeof b.mar === "object" ? b.mar as Record<string, Record<string, unknown>> : {};
  for (const s of SUBJECTS) {
    const x = mr[s];
    if (!x || typeof x !== "object") continue;
    const pct = clamp(x.pct, 0, 100), ms = clamp(x.ms, 1000, 86_400_000), runs = clamp(x.runs, 1, 100000), g = x.g === true;
    if (Number(x.ms) < 1000) continue;
    await sql`
      insert into mathrepeat.trainer_marathon (device_id, subject, pct, ms, runs, g)
      values (${id}::text, ${s}::text, ${pct}::int, ${ms}::int, ${runs}::int, ${g}::boolean)
      on conflict (device_id, subject) do update set pct = excluded.pct, ms = excluded.ms, runs = excluded.runs,
        g = mathrepeat.trainer_marathon.g or excluded.g, updated_at = now()`;
  }
  if (Math.random() < 0.02) await sql`delete from mathrepeat.trainer where updated_at < now() - interval '120 days'`;

  const me = (await sql`select nick, show_top from mathrepeat.trainer where device_id = ${id}::text`)[0];
  // золотой ник: владелец зарезервированного ника (Муса) всегда; остальные — полный марафон, где неправильных меньше 20% (g от клиента; для старых записей — 81% и выше)
  const goldSet = new Set((await sql`select device_id from mathrepeat.trainer_marathon where g or pct >= 81 union select device_id from mathrepeat.trainer_reserved`).map((r) => r.device_id as string));
  const donors = new Map((await sql`select device_id, amount from mathrepeat.trainer_donors`).map((r) => [r.device_id as string, tierOf(Number(r.amount))]));
  // выбор цвета ника: из того, что есть у человека (золото за марафон, донат-цвета до своего уровня, изумруд владельца)
  const ownedOf = (d: string) => {
    const o: string[] = [];
    if (EMERALD.has(d)) o.push("emerald");
    for (let t = donors.get(d) ?? 0; t >= 1; t--) o.push("d" + t);
    if (goldSet.has(d)) o.push("gold");
    return o;
  };
  if (typeof b.style === "string" && STYLE_OK.test(b.style) && (b.style === "auto" || b.style === "none" || ownedOf(id).includes(b.style))) {
    await sql`update mathrepeat.trainer set style = ${b.style === "auto" ? null : b.style}::text where device_id = ${id}::text`;
  }
  const styles = new Map((await sql`select device_id, style from mathrepeat.trainer where style is not null`).map((r) => [r.device_id as string, r.style as string]));
  const styleOf = (d: string) => {
    const o = ownedOf(d), x = styles.get(d);
    if (x === "none") return "";
    return x && o.includes(x) ? x : (o[0] ?? "");
  };
  const news = (await sql`
    select t.nick, d.amount from mathrepeat.trainer_donors d join mathrepeat.trainer t using (device_id)
    where d.updated_at > now() - interval '2 days' and t.show_top order by d.updated_at desc limit 3`).map((r) => ({ nick: r.nick, d: tierOf(Number(r.amount)) }));
  const pending = EMERALD.has(id)
    ? (await sql`select r.device_id, r.amount, t.nick from mathrepeat.trainer_requests r join mathrepeat.trainer t using (device_id) order by r.created_at`)
      .map((r) => ({ device: r.device_id, nick: r.nick, amount: r.amount, code: String(r.device_id).slice(0, 6).toUpperCase() }))
    : undefined;
  const subjects: Record<string, unknown> = {};
  for (const s of SUBJECTS) {
    // в таблице все участники (по умолчанию включены у всех); у кого нет тестов по предмету — внизу с прочерком
    const rows = await sql`
      select t.device_id, t.nick, t.show_top, coalesce(x.best, 0) as best, coalesce(x.sum, 0) as sum, coalesce(x.n, 0) as n
      from mathrepeat.trainer t left join mathrepeat.trainer_scores x on x.device_id = t.device_id and x.subject = ${s}::text
      where t.show_top or t.device_id = ${id}::text
      order by (coalesce(x.n, 0) > 0) desc, x.best desc nulls last, (x.sum::float / nullif(x.n, 0)) desc nulls last, x.n desc nulls last, t.created_at`;
    const board = rows.filter((r) => r.show_top);
    const done = board.filter((r) => r.n > 0);
    const row = (r: typeof rows[number], i: number) => r.n > 0
      ? { place: i + 1, nick: r.nick, best: r.best, avg: Math.round(r.sum / r.n), n: r.n, me: r.device_id === id, g: goldSet.has(r.device_id), e: EMERALD.has(r.device_id), d: donors.get(r.device_id) ?? 0, st: styleOf(r.device_id) }
      : { place: 0, nick: r.nick, best: null, avg: null, n: 0, me: r.device_id === id, g: goldSet.has(r.device_id), e: EMERALD.has(r.device_id), d: donors.get(r.device_id) ?? 0, st: styleOf(r.device_id) };
    const top = board.slice(0, 200).map(row);
    const mine = rows.find((r) => r.device_id === id);
    const place = mine && mine.show_top && mine.n > 0 ? done.findIndex((r) => r.device_id === id) + 1 : 0;
    if (mine && mine.show_top && !top.some((r) => r.me)) top.push(row(mine, place ? place - 1 : 0));
    subjects[s] = {
      top, total: done.length, members: board.length, place,
      me: mine && mine.n > 0 ? { best: mine.best, avg: Math.round(mine.sum / mine.n), n: mine.n } : null,
    };
  }
  // отдельная таблица марафона: только полные прогоны по всем вопросам; выше тот, у кого больше «Знаю», при равенстве быстрее
  const marathon: Record<string, unknown> = {};
  for (const s of SUBJECTS) {
    const rows = await sql`
      select t.device_id, t.nick, t.show_top, x.pct, x.ms, x.runs
      from mathrepeat.trainer_marathon x join mathrepeat.trainer t using (device_id)
      where x.subject = ${s}::text and (t.show_top or t.device_id = ${id}::text)
      order by x.pct desc, x.ms asc, t.created_at`;
    const board = rows.filter((r) => r.show_top);
    const row = (r: typeof rows[number], i: number) => ({ place: i + 1, nick: r.nick, pct: r.pct, ms: r.ms, runs: r.runs, me: r.device_id === id, g: goldSet.has(r.device_id), e: EMERALD.has(r.device_id), d: donors.get(r.device_id) ?? 0, st: styleOf(r.device_id) });
    const top = board.slice(0, 200).map(row);
    const mine = rows.find((r) => r.device_id === id);
    const place = mine && mine.show_top ? board.findIndex((r) => r.device_id === id) + 1 : 0;
    if (place > 200) top.push(row(mine!, place - 1));
    marathon[s] = { top, total: board.length, place, me: mine ? { pct: mine.pct, ms: mine.ms, runs: mine.runs } : null };
  }
  return json({ owned: ownedOf(id), style: styles.get(id) ?? "auto", st: styleOf(id), news, pending, donor: donors.get(id) ?? 0, emerald: EMERALD.has(id), gold: goldSet.has(id), nick: me?.nick ?? "", show: me?.show_top ?? true, nickError, subjects, marathon });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "not found" }, 404);
  try {
    return await trainer(await req.json());
  } catch (e) {
    console.error(e);
    return json({ error: "server error" }, 500);
  }
});
