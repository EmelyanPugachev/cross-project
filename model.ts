import seed from "./seed.json";
export const subjects = seed.subjects;
export type Question = (typeof seed.questions)[number];
export type Mode = "Подготовка" | "Проверка знаний" | "Работа над ошибками";
export type Run = {
  subject: string;
  mode: Mode;
  ids: string[];
  answers: Record<string, string>;
  index: number;
  seconds: number;
};
export type Result = Run & {
  date: number;
  score: number;
  versions: Record<string, Question>;
};
export const bank: Record<string, Question> = Object.fromEntries(
  seed.questions.map((q) => [q.id, q]),
);
export const bySubject = (subject: string) =>
  seed.questions.filter((q) => q.subject_id === subject).map((q) => q.id);
export const title = (id: string) => subjects.find((s) => s.id === id)!.title;
export const count = (n: number) =>
  n +
  " " +
  (n % 100 >= 11 && n % 100 <= 14
    ? "вопросов"
    : n % 10 === 1
      ? "вопрос"
      : n % 10 >= 2 && n % 10 <= 4
        ? "вопроса"
        : "вопросов");
export const correct = (q: Question, answer: string) =>
  q.options.some((o) => o.id === answer && o.is_correct);
export const percent = (r: Result) =>
  Math.round((r.score * 100) / r.ids.length);
export const time = (s: number) =>
  [Math.floor(s / 60), s % 60].map((t) => String(t).padStart(2, "0")).join(":");
export const demo = {
  name: "Студент Обыкновенный",
  group: "АС-23-04",
  email: "student@example.com",
  phone: "+7 (926) 481-73-05",
  date: "0001-01-01",
  subscription: false,
};
export type Profile = typeof demo;
export type Store = {
  profile?: Profile;
  history: Result[];
  edits: Record<string, Question>;
  semester: number;
  run?: Run;
  answers: Record<string, string>;
  plan: { subject: string; date: string; done: boolean }[];
  docs: Record<string, { name: string; bytes: number }>;
  read: boolean;
  submitted?: number;
  plus?: number;
  last: number;
};
export const key = "zachetka.react.v1";
export function load(): Store {
  const empty: Store = {
    history: [],
    edits: {},
    semester: 1,
    answers: {},
    plan: [],
    docs: {},
    read: false,
    last: -1,
  };
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "null");
    if (!stored) return empty;
    const data: Store = { ...empty, ...stored };
    if (!stored.answers) {
      for (const r of [...data.history].reverse())
        Object.assign(data.answers, r.answers);
      if (data.profile) {
        data.profile.phone ||= demo.phone;
        data.profile.date ||= demo.date;
        if (data.profile.subscription) data.plus = Date.now();
      }
    }
    return data;
  } catch {
    return empty;
  }
}
export function day(d = new Date()) {
  return [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const dateText = (v: number | string) =>
  (typeof v === "string" ? v : day(new Date(v))).split("-").reverse().join(".");
