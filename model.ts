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
  Math.floor((r.score * 100) / r.ids.length);
export const time = (s: number) =>
  [Math.floor(s / 60), s % 60].map((t) => String(t).padStart(2, "0")).join(":");
export function mistakes(history: Result[], subject: string) {
  const wrong = new Set<string>();
  for (const r of [...history].reverse())
    if (r.subject === subject)
      for (const id of r.ids) {
        if (correct(r.versions[id] || bank[id], r.answers[id]))
          wrong.delete(id);
        else wrong.add(id);
      }
  return [...wrong];
}
export function shuffle(ids: string[]) {
  const list = ids.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
