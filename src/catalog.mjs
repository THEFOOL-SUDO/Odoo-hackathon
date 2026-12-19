export const courses = [
  {
    name: "Two-Wheeler",
    fee: 3500,
    count: 10,
    min: 30,
    detail: "10 scooter lessons and a road signs class.",
  },
  {
    name: "Car Learner",
    fee: 7500,
    count: 20,
    min: 45,
    detail: "20 driving lessons, home pickup, theory and 4 simulator sessions.",
  },
  {
    name: "Car + Licence",
    fee: 10500,
    count: 20,
    min: 45,
    detail:
      "All Car Learner sessions, licence paperwork, test booking and a test car.",
  },
  {
    name: "Refresher",
    fee: 700,
    count: 1,
    min: 60,
    detail: "A one-hour confidence session for licence holders.",
  },
];
export const questions = [
  ["Which sign is shaped like an octagon?", "Give way", "Stop", "No parking"],
  [
    "What does a steady red traffic signal mean?",
    "Stop",
    "Speed up",
    "Turn immediately",
  ],
  [
    "What does a crossed-out horn symbol mean?",
    "Use horn",
    "School zone",
    "No honking",
  ],
  [
    "Which marking identifies a pedestrian crossing?",
    "Zebra stripes",
    "A yellow kerb",
    "A centre line",
  ],
  [
    "Which shape is used for a give way sign?",
    "Circle",
    "Inverted triangle",
    "Square",
  ],
];
export const ist = (n = Date.now()) =>
  new Date(n + 19800000).toISOString().slice(0, 16);
export const stamp = (s) => Date.parse(s + "+05:30");
export const day = (n = Date.now()) => ist(n).slice(0, 10);
export const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function due(db, b) {
  return (
    Math.round(
      (b.amount -
        db.payments
          .filter((x) => x.invoice === b.id)
          .reduce((s, x) => s + x.amount, 0)) *
        100,
    ) / 100
  );
}
export function remaining(db, p) {
  return (
    (p.credits || 0) -
    db.lessons.filter(
      (l) =>
        l.student === p.id &&
        l.type === "Practical" &&
        !["Cancelled", "Pending"].includes(l.state),
    ).length
  );
}
