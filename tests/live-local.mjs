import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
const url = process.env.VITE_SUPABASE_URL;
assert.equal(url, "https://yveoyrrfgcyahacwtmyx.supabase.co");
const creds = fs
  .readFileSync(
    process.env.LOCALAPPDATA + "/FirstGear/demo-credentials.txt",
    "utf8",
  )
  .trim()
  .split("\n")
  .slice(5);
assert.equal(creds.length, 5);
for (const line of creds) {
  const [role, email, password] = line.split(" | ");
  const auth = createClient(url, process.env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw Error(role + " " + error.message);
  const call = async (action) =>
    await (
      await fetch("http://localhost:5173/api/school", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({ action }),
      })
    ).json();
  const a = await call("activate");
  if (!a.ok) throw Error(a.error);
  const db = await call("view");
  assert.equal(db.me.role, role);
  assert(db.demo);
  assert((await auth.rpc("fg_snapshot")).error);
  if (role === "Guardian")
    assert(
      db.progress.length && db.lessons.length === 0 && db.invoices.length === 0,
    );
  if (role === "Learner")
    assert(db.lessons.every((l) => l.student === db.me.id));
  if (role === "Instructor")
    assert(db.lessons.every((l) => l.teacher === db.me.id));
  console.log(
    role,
    db.lessons.length,
    "lessons",
    db.progress.length,
    "progress notes",
  );
  await auth.auth.signOut({ scope: "local" });
}
