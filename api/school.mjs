import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { connect, transact } from "../server/db.mjs";
import {
  member,
  createPerson,
  check,
  add,
  get,
  view,
  run,
  lead,
  Problem,
} from "../server/school.mjs";
import {
  env,
  verify,
  settle,
  refund,
  checkout,
  deliver,
} from "../server/providers.mjs";
export const config = { api: { bodyParser: false } };
async function read(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    check(size < 3100000, "File too large");
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
export default async function handler(req, res) {
  const send = (status, data) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    const begin = connect();
    if (req.method === "GET") {
      check(req.headers.authorization === "Bearer " + env("CRON_SECRET"));
      return send(200, await deliver(begin));
    }
    check(
      req.method === "POST" &&
        req.headers["content-type"]?.includes("application/json"),
    );
    const raw = await read(req);
    if (req.headers["x-razorpay-signature"]) {
      verify(
        raw,
        req.headers["x-razorpay-signature"],
        env("RAZORPAY_WEBHOOK_SECRET"),
      );
      await transact(begin, "razorpay", "webhook", (db) =>
        settle(db, JSON.parse(raw)),
      );
      return send(200, { ok: true });
    }
    const x = JSON.parse(raw),
      a = z.string().max(30).parse(x.action);
    if (a === "trial") {
      await transact(begin, "visitor", a, (db) => {
        check(
          db.leads.filter((l) => l.created > Date.now() - 60000).length < 20,
          "Please try again later",
        );
        lead(db, x, "Web");
      });
      return send(200, { ok: true });
    }
    const auth = createClient(
      env("VITE_SUPABASE_URL"),
      env("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const {
      data: { user },
    } = await auth.auth.getUser(
      (req.headers.authorization || "").replace(/^Bearer /, ""),
    );
    check(user?.email_confirmed_at, "Sign in with a verified email");
    const demo = user.app_metadata?.firstgear_demo === true;
    const result = await transact(
      begin,
      user.id,
      a,
      async (db) => {
        if (a === "activate") {
          if (!db.people.length && user.id === env("OWNER_UID"))
            add(db.people, {
              uid: user.id,
              role: "Owner",
              name: "School owner",
              email: user.email,
              active: true,
            });
          const p = db.people.find(
            (p) => p.email === user.email.toLowerCase() && p.active,
          );
          check(
            p &&
              (!p.uid || p.uid === user.id) &&
              (p.uid || p.invite > Date.now()),
            "No active school invitation",
          );
          p.uid = user.id;
          delete p.invite;
          return { ok: true };
        }
        const me = member(db, user.id);
        if (a === "view") return { ...view(db, me), demo };
        if (a === "invite" || a === "resend") {
          check(["Admin", "Owner"].includes(me.role));
          const p =
            a === "invite" ? createPerson(db, me, x) : get(db.people, x.id);
          check(
            !p.provisional &&
              !p.uid &&
              p.active &&
              p.role !== "Owner" &&
              (p.role !== "Admin" || me.role === "Owner"),
          );
          p.invite = Date.now() + 604800000;
          const { error } = await auth.auth.admin.inviteUserByEmail(p.email, {
            redirectTo: env("APP_URL"),
          });
          if (error) {
            const { error: e } = await auth.auth.resetPasswordForEmail(
              p.email,
              {
                redirectTo: env("APP_URL"),
              },
            );
            if (e) {
              if (demo)
                return {
                  ok: true,
                  notice:
                    "Saved in workspace (email delivery skipped for demo address).",
                };
              check(false, "Invitation failed");
            }
          }
          return { ok: true };
        }
        if (a === "upload" || a === "download") {
          const bucket = auth.storage.from("firstgear-private");
          const f =
            a === "upload" ? { student: x.student } : get(db.files, x.id);
          check(me.id === f.student || ["Admin", "Owner"].includes(me.role));
          check(get(db.people, f.student).role === "Learner");
          if (a === "download") {
            const { data, error } = await bucket.download(f.path);
            check(!error, "Download failed");
            return {
              url:
                "data:" +
                f.mime +
                ";base64," +
                Buffer.from(await data.arrayBuffer()).toString("base64"),
            };
          }
          const mime = z
            .enum(["image/png", "image/jpeg", "application/pdf"])
            .parse(x.mime);
          const label = z
            .enum(["Photo", "Identity", "Address", "Signature", "Licence"])
            .parse(x.label);
          const path =
            (demo ? "demo/" : "") + f.student + "/" + crypto.randomUUID();
          const bytes = Buffer.from(x.data, "base64");
          check(bytes.length <= 2097152, "Maximum 2 MB");
          const { error } = await bucket.upload(path, bytes, {
            contentType: mime,
          });
          check(!error, "Upload failed");
          add(db.files, {
            student: f.student,
            path,
            mime,
            label,
            notes: z
              .string()
              .max(2000)
              .parse(x.notes || ""),
            by: me.id,
          });
          return { ok: true };
        }
        if (a === "checkout") {
          check(
            process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
            "Online checkout requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local. Use Record cash in the meantime.",
          );
          return checkout(db, me, x);
        }
        if (a === "confirm") {
          const o = db.orders.find(
            (r) => r.order === x.razorpay_order_id && r.student === me.id,
          );
          check(o?.order);
          verify(
            o.order + "|" + x.razorpay_payment_id,
            x.razorpay_signature,
            env("RAZORPAY_KEY_SECRET"),
          );
          return { ok: true };
        }
        if (["refund", "cash", "invoice", "book", "move"].includes(a)) {
          const ref = z.uuid().parse(x.request);
          if (db.requests.some((r) => r.ref === ref && r.actor === me.id))
            return { ok: true };
          add(db.requests, { actor: me.id, ref });
        }
        if (a === "refund") {
          check(
            process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
            "Online refunds require RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.",
          );
          await refund(db, me, x);
          return { ok: true };
        }
        return run(db, me, a, x);
      },
      demo,
    );
    send(200, result);
  } catch (e) {
    if (e instanceof Problem || e instanceof z.ZodError)
      return send(400, {
        error:
          e instanceof Problem
            ? e.message
            : "Please check the required fields and formats.",
      });
    console.error("School API", e.code || e.name);
    send(503, {
      error:
        "School service unavailable. Check server configuration or try again later.",
    });
  }
}
