import { createClient } from "@supabase/supabase-js";
import { Problem } from "./school.mjs";
import postgres from "postgres";
let sql;
export function connect() {
  if (!process.env.DATABASE_URL)
    return {
      rpc: createClient(
        process.env.VITE_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } },
      ),
    };
  sql ??= postgres(process.env.DATABASE_URL, {
    max: 2,
    prepare: false,
    ssl: "verify-full",
    idle_timeout: 10,
    connect_timeout: 8,
  });
  return (run) => sql.begin((tx) => run((q, args = []) => tx.unsafe(q, args)));
}
export const tables = [
  "people",
  "links",
  "leads",
  "lessons",
  "fleet",
  "costs",
  "progress",
  "files",
  "invoices",
  "payments",
  "alerts",
  "orders",
  "quizzes",
  "config",
  "requests",
  "reviews",
];
export async function transact(begin, actor, action, work, demo = false) {
  async function evaluate(rows) {
    const db = Object.fromEntries(tables.map((k) => [k, []]));
    const prefix = demo ? "demo:" : "";
    const before = new Map();
    for (const { kind, body } of rows) {
      if (kind.startsWith("demo:") !== demo) continue;
      db[kind.slice(prefix.length)].push(body);
      before.set(body.id, JSON.stringify(body));
    }
    const result = await work(db),
      changes = [];
    if (action !== "view")
      for (const kind of tables)
        for (const row of db[kind]) {
          if (before.get(row.id) !== JSON.stringify(row))
            changes.push({ id: row.id, kind: prefix + kind, body: row });
        }
    return { result, changes };
  }
  if (begin.rpc) {
    const { data, error } = await begin.rpc.rpc("fg_snapshot");
    if (error) throw error;
    const { result, changes } = await evaluate(data.rows);
    if (changes.length) {
      const r = await begin.rpc.rpc("fg_commit", {
        expected: data.version,
        changes,
        actor_id: actor,
        operation: action,
      });
      if (r.error) throw r.error;
      if (!r.data)
        throw new Problem(
          "School records changed. Refresh and check before retrying.",
        );
    }
    return result;
  }
  return begin(async (query) => {
    if (action !== "view") await query("select pg_advisory_xact_lock(419274)");
    const { result, changes } = await evaluate(
      await query("select kind,body from firstgear.records order by seq"),
    );
    for (const { kind, id, body } of changes) {
      await query(
        "insert into firstgear.records(id,kind,body) values($1,$2,$3) on conflict(id) do update set body=excluded.body,updated_at=now()",
        [id, kind, JSON.stringify(body)],
      );
      await query(
        "insert into firstgear.audit(actor,action,target) values($1,$2,$3)",
        [actor, action, id],
      );
    }
    return result;
  });
}
