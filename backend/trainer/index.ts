// Рейтинг тренажёра к тесту (Supabase Edge Function mr-trainer): без Telegram, участвуют все по умолчанию.
// POST / — сайт присылает свои очки по дням (и, если нужно, имя или «скрыть меня»), в ответ приходит таблица недели.
// Деплоится с verify_jwt = false; меняет только строку со своим случайным device_id.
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
const TODAY = `((now() at time zone 'utc') + interval '5 hours')::date`; // Казахстан, UTC+5

async function trainer(b: Record<string, unknown>) {
  const id = String(b.id ?? "");
  if (!UUID.test(id)) return json({ error: "bad id" }, 400);
  const nick = cleanNick(b.nick);
  const show = typeof b.show === "boolean" ? b.show : null;
  const has = !!b.xpDays && typeof b.xpDays === "object";
  const xpDays: Record<string, number> = {};
  if (has) {
    Object.entries(b.xpDays as Record<string, unknown>).slice(0, 14).forEach(([k, v]) => {
      const n = Math.floor(Number(v));
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(n)) xpDays[k] = Math.min(3000, Math.max(0, n)); // не больше 3000 очков в день
    });
  }
  const days = JSON.stringify(xpDays);
  const guest = "Студент " + (1000 + Math.floor(Math.random() * 9000));
  await sql`
    insert into mathrepeat.trainer (device_id, nick, show_top, xp_days)
    values (${id}::text, ${nick || guest}::text, coalesce(${show}::boolean, true), ${days}::text::jsonb)
    on conflict (device_id) do update set
      nick = coalesce(nullif(${nick}::text, ''), mathrepeat.trainer.nick),
      show_top = coalesce(${show}::boolean, mathrepeat.trainer.show_top),
      xp_days = case when ${has}::boolean then ${days}::text::jsonb else mathrepeat.trainer.xp_days end,
      updated_at = now()`;
  if (Math.random() < 0.02) await sql`delete from mathrepeat.trainer where updated_at < now() - interval '90 days'`;
  const rows = await sql`
    select device_id, nick, show_top, mathrepeat.week_xp(xp_days, ${sql.unsafe(TODAY)}) as week
    from mathrepeat.trainer where show_top or device_id = ${id}::text
    order by week desc, updated_at desc`;
  const mine = rows.find((r) => r.device_id === id);
  const board = rows.filter((r) => r.show_top && r.week > 0);
  const top = board.slice(0, 30).map((r, i) => ({ place: i + 1, nick: r.nick, week: r.week, me: r.device_id === id }));
  const place = mine && mine.show_top && mine.week > 0 ? board.findIndex((r) => r.device_id === id) + 1 : 0;
  if (place > 30) top.push({ place, nick: mine!.nick, week: mine!.week, me: true });
  return json({ nick: mine?.nick ?? "", show: mine?.show_top ?? true, week: mine?.week ?? 0, place, total: board.length, top });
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
