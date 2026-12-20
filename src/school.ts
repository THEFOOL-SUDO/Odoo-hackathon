export const learners =
  "Aarav Sharma,Ananya Desai,Rohan Mehta,Priya Nair,Kabir Singh,Ishita Joshi,Arjun Rao,Meera Patel,Dev Shah,Sanya Gupta,Neha Roy,Aditya Kulkarni,Tara Verma,Om Patil,Siya Kapoor,Akash Jain".split(
    ",",
  );
export const teachers =
  "Vikram Patil,Neha Kulkarni,Raj Malhotra,Sneha Joshi,Amit Shinde,Pooja Shah,Manoj Rao,Tina Kapoor,Sunil Roy,Jay More".split(
    ",",
  );
export const vehicles = Array.from({ length: 18 }, (_, i) =>
  i < 12 ? "Car " + (i + 1) : "Scooter " + (i - 11),
);
export const kind = (v: string) =>
  v.startsWith("Scooter")
    ? "Scooter"
    : ["Car 4", "Car 7"].includes(v)
      ? "Automatic"
      : "Manual";
export const duration = (v: string) => (kind(v) === "Scooter" ? 30 : 45);
export const dateKey = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const time = (m: number) =>
  String(Math.floor(m / 60) % 12 || 12).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0") +
  (m >= 720 ? " PM" : " AM");
export type Lesson = {
  id: number;
  day: string;
  start: number;
  student: string;
  teacher: string;
  car: string;
  pending?: boolean;
  note?: string;
};
export const seed = (): Lesson[] =>
  [
    420, 450, 480, 510, 525, 540, 540, 570, 600, 630, 660, 660, 720, 780, 840,
    900, 960, 1020, 1080, 1140,
  ].map((start, i) => ({
    id: i,
    day: dateKey(),
    start,
    student: learners[i % 16],
    teacher: teachers[i % 10],
    car: vehicles[
      [0, 13, 2, 4, 11, 1, 12, 6, 5, 7, 6, 3, 14, 8, 9, 1, 4, 0, 15, 6][i]
    ],
  }));
export const status = (l: Lesson) =>
  l.pending
    ? "Needs approval"
    : l.day < dateKey() ||
        (l.day === dateKey() && l.start + duration(l.car) <= 555)
      ? "Completed"
      : l.day === dateKey() && l.start <= 555
        ? "In progress"
        : "Scheduled";
export const available = (list: Lesson[], off: string[], l: Lesson) =>
  !off.includes(l.car) &&
  !off.includes(l.teacher) &&
  l.start >= (l.day === dateKey() ? 570 : 360) &&
  l.start + duration(l.car) <= 1200 &&
  !list.some(
    (x) =>
      x.id !== l.id &&
      !x.pending &&
      x.day === l.day &&
      x.start < l.start + duration(l.car) &&
      l.start < x.start + duration(x.car) &&
      (x.teacher === l.teacher || x.student === l.student || x.car === l.car),
  );
export function replacement(
  list: Lesson[],
  off: string[],
  l: Lesson,
  start: number,
) {
  const cars = off.includes(l.car)
    ? vehicles.filter((c) => kind(c) === kind(l.car))
    : [l.car];
  const staff = off.includes(l.teacher) ? teachers : [l.teacher];
  for (const teacher of staff)
    for (const car of cars) {
      const next = { ...l, start, teacher, car, pending: false };
      if (available(list, off, next)) return next;
    }
}
export function disrupt(list: Lesson[], off: string[], resource: string) {
  const result = [...list],
    events: string[] = [];
  for (const l of list) {
    if (l.teacher !== resource && l.car !== resource) continue;
    if (status(l) === "In progress") {
      result[result.indexOf(l)] = { ...l, pending: true };
      events.push(
        l.student + " · Lesson interrupted. Contact the learner now.",
      );
      continue;
    }
    if (status(l) !== "Scheduled") continue;
    const next = replacement(result, off, l, l.start);
    result[result.indexOf(l)] = next || { ...l, pending: true };
    events.push(
      l.student +
        " · " +
        l.day +
        " · " +
        time(l.start) +
        " — " +
        (next
          ? "Reassigned to " + (resource === l.car ? next.car : next.teacher)
          : "Awaiting learner approval"),
    );
  }
  return { result, events };
}
