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
const SUBJECTS = ["ikt", "math", "phys"];
const clamp = (v: unknown, lo: number, hi: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};

async function trainer(b: Record<string, unknown>) {
  const id = String(b.id ?? "");
  if (!UUID.test(id)) return json({ error: "bad id" }, 400);
  const nick = cleanNick(b.nick);
  const show = typeof b.show === "boolean" ? b.show : null;
  const guest = "Студент " + (1000 + Math.floor(Math.random() * 9000));
  await sql`
    insert into mathrepeat.trainer (device_id, nick, show_top)
    values (${id}::text, ${nick || guest}::text, coalesce(${show}::boolean, true))
    on conflict (device_id) do update set
      nick = coalesce(nullif(${nick}::text, ''), mathrepeat.trainer.nick),
      show_top = coalesce(${show}::boolean, mathrepeat.trainer.show_top),
      updated_at = now()`;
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
  if (Math.random() < 0.02) await sql`delete from mathrepeat.trainer where updated_at < now() - interval '120 days'`;

  const me = (await sql`select nick, show_top from mathrepeat.trainer where device_id = ${id}::text`)[0];
  const subjects: Record<string, unknown> = {};
  for (const s of SUBJECTS) {
    const rows = await sql`
      select t.device_id, t.nick, t.show_top, x.best, x.sum, x.n
      from mathrepeat.trainer_scores x join mathrepeat.trainer t using (device_id)
      where x.subject = ${s}::text and x.n > 0 and (t.show_top or t.device_id = ${id}::text)
      order by x.best desc, (x.sum::float / x.n) desc, x.n desc, t.created_at`;
    const board = rows.filter((r) => r.show_top);
    const row = (r: typeof rows[number], i: number) => ({ place: i + 1, nick: r.nick, best: r.best, avg: Math.round(r.sum / r.n), n: r.n, me: r.device_id === id });
    const top = board.slice(0, 30).map(row);
    const mine = rows.find((r) => r.device_id === id);
    const place = mine && mine.show_top ? board.findIndex((r) => r.device_id === id) + 1 : 0;
    if (place > 30) top.push(row(mine!, place - 1));
    subjects[s] = {
      top, total: board.length, place,
      me: mine ? { best: mine.best, avg: Math.round(mine.sum / mine.n), n: mine.n } : null,
    };
  }
  return json({ nick: me?.nick ?? "", show: me?.show_top ?? true, subjects });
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
