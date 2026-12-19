import { createHmac, timingSafeEqual } from "node:crypto";
import {
  add,
  check,
  get,
  payment,
  refundable,
  Problem,
  reminders,
} from "./school.mjs";
import { due, stamp } from "../src/catalog.mjs";
import { transact } from "./db.mjs";
export function env(key) {
  if (!process.env[key]) throw new Problem("Service not configured · " + key);
  return process.env[key];
}
export async function post(url, body, headers = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  check(
    response.ok,
    "Provider request failed. Check configuration and delivery logs.",
  );
  return response.json();
}
export function verify(text, signature, secret) {
  const expected = createHmac("sha256", secret).update(text).digest();
  const actual = Buffer.from(String(signature), "hex");
  check(
    actual.length === expected.length && timingSafeEqual(actual, expected),
    "Signature rejected",
  );
}
const razor = (path, data) =>
  post("https://api.razorpay.com/v1/" + path, data, {
    Authorization:
      "Basic " +
      Buffer.from(
        env("RAZORPAY_KEY_ID") + ":" + env("RAZORPAY_KEY_SECRET"),
      ).toString("base64"),
  });
export async function checkout(db, me, x) {
  const b = get(db.invoices, x.id),
    amount = Math.round(Number(x.amount) * 100);
  check(
    me.id === b.student &&
      Number.isSafeInteger(amount) &&
      amount > 0 &&
      amount <= Math.round(due(db, b) * 100),
    "Invalid instalment",
  );
  const order = await razor("orders", {
    amount,
    currency: "INR",
    receipt: crypto.randomUUID(),
  });
  add(db.orders, {
    order: order.id,
    invoice: b.id,
    amount: amount / 100,
    student: b.student,
  });
  return {
    key: env("RAZORPAY_KEY_ID"),
    order_id: order.id,
    amount,
    currency: "INR",
  };
}
export async function refund(db, me, x) {
  check(me.role === "Owner");
  const p = get(db.payments, x.id),
    amount = Math.round(Number(x.amount) * 100) / 100;
  check(
    p.method === "Online" && amount > 0 && amount <= refundable(db, p),
    "Invalid refund",
  );
  const result = await razor("payments/" + p.ref + "/refund", {
    amount: Math.round(amount * 100),
    receipt: x.request,
  });
  add(db.orders, {
    refund: result.id,
    parent: p.id,
    amount,
    status: "pending",
  });
  if (result.status === "processed")
    settle(db, {
      event: "refund.processed",
      payload: { refund: { entity: result } },
    });
}
export function settle(db, event) {
  const p = event.payload.payment?.entity,
    r = event.payload.refund?.entity;
  if (event.event === "payment.captured") {
    const o = db.orders.find((a) => a.order === p.order_id);
    check(
      o &&
        p.status === "captured" &&
        p.currency === "INR" &&
        p.amount === Math.round(o.amount * 100),
      "Order mismatch",
    );
    if (db.payments.some((a) => a.ref === p.id)) return;
    const b = get(db.invoices, o.invoice);
    if (o.amount > due(db, b)) {
      o.conflict = true;
      o.capture = p.id;
      return;
    }
    payment(db, b, o.amount, "Online", p.id);
    o.capture = p.id;
  }
  if (["refund.processed", "refund.failed"].includes(event.event)) {
    const o = db.orders.find((a) => a.refund === r.id);
    check(o && o.refund, "Unknown refund");
    const p = get(db.payments, o.parent);
    check(
      p.ref === r.payment_id && Math.round(o.amount * 100) === r.amount,
      "Refund mismatch",
    );
    if (o.status !== "pending") return;
    o.status = r.status;
    if (r.status === "processed")
      add(db.payments, {
        student: p.student,
        invoice: p.invoice,
        amount: -o.amount,
        method: "Online refund",
        parent: p.id,
        ref: r.id,
      });
  }
}
export async function deliver(begin) {
  const tx = (fn) => transact(begin, "worker", "deliver", fn);
  const tasks = await tx((db) => {
    reminders(db);
    const jobs = [];
    for (const a of db.alerts) {
      const p = get(db.people, a.to);
      if (!p.active || a.obsolete) continue;
      for (const k of ["email", "whatsapp"]) {
        if (
          jobs.length >= 8 ||
          (k === "whatsapp" && !p.opt) ||
          !["queued", "sending"].includes(a[k]) ||
          a[k + "At"] > Date.now() - 600000
        )
          continue;
        a[k] = "sending";
        a[k + "At"] = Date.now();
        a[k + "Count"] = (a[k + "Count"] || 0) + 1;
        jobs.push({ a, p, k });
      }
    }
    return jobs;
  });
  await Promise.all(
    tasks.map(async ({ a, p, k }) => {
      let sent = false;
      try {
        if (k === "email")
          await post(
            "https://api.resend.com/emails",
            {
              from: env("RESEND_FROM"),
              to: [p.email],
              subject: "FirstGear · School update",
              text: a.text + "\n" + env("APP_URL"),
            },
            {
              Authorization: "Bearer " + env("RESEND_API_KEY"),
              "Idempotency-Key": a.id,
            },
          );
        else
          await post(
            "https://graph.facebook.com/" +
              env("META_VERSION") +
              "/" +
              env("META_PHONE_ID") +
              "/messages",
            {
              messaging_product: "whatsapp",
              to: p.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1"),
              type: "template",
              template: {
                name: env("META_TEMPLATE"),
                language: { code: env("META_LANGUAGE") },
                components: [
                  {
                    type: "body",
                    parameters: [{ type: "text", text: a.text }],
                  },
                ],
              },
            },
            { Authorization: "Bearer " + env("META_TOKEN") },
          );
        sent = true;
      } catch {}
      await tx((db) => {
        const row = get(db.alerts, a.id);
        row[k] = sent
          ? "submitted"
          : row[k + "Count"] >= 3
            ? "failed"
            : "queued";
        row.failed = ["email", "whatsapp"].some(
          (ch) => row[ch + "Count"] && row[ch] !== "submitted",
        );
      });
    }),
  );
  return { processed: tasks.length };
}
