import { checkPasswordRule, offers } from "./content";
import { passwordTasks } from "./interface-content.json";
import { btn, icon, Fields, textBtn, stageList } from "./ui";
import type { Profile } from "./model";
import type { ReactNode } from "react";
export const titles = [
  "Сначала формальности",
  "Пакет документов",
  "Это ваш номер?",
  "Дата рождения",
  "Согласование пароля",
  "Согласование регистрации",
];
export function Registration({
  step,
  p,
  set,
  pass,
  password,
  challenge,
  refresh,
  offer,
  docs,
}: {
  step: number;
  p: Profile;
  set: (p: Profile) => void;
  pass: string;
  password: (s: string) => void;
  challenge: number;
  refresh: () => void;
  offer: (advance: boolean) => void;
  docs: ReactNode;
}) {
  const next = () => offer(true);
  const [y, m, d] = p.date.split("-").map(Number);
  function date(month: number, day: number) {
    const t = new Date(0);
    t.setFullYear(y, month - 1, day);
    return t;
  }
  const months =
    "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(
      " ",
    );
  const task = passwordTasks[Math.max(0, challenge)];
  const checks = task.rules.map((rule) => checkPasswordRule(rule, pass));
  function choose(day: number, shift = 0) {
    const t = date(m + shift, day);
    set({
      ...p,
      date: [
        String(t.getFullYear()).padStart(4, "0"),
        String(t.getMonth() + 1).padStart(2, "0"),
        String(day).padStart(2, "0"),
      ].join("-"),
    });
  }
  return (
    <>
      {step === 0 && (
        <>
          <p className="caption center">Заявление на доступ к заданиям</p>
          <div className="space" />
          <form
            id="registration-form"
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
          >
            <Fields value={p} change={set} />
            {btn("Подать заявление")}
          </form>
        </>
      )}
      {step === 1 && (
        <>
          <p className="caption">Приложения к заявлению</p>
          {docs}
          <div className="space" />
          {btn("Продолжить", next)}
        </>
      )}
      {step === 2 && (
        <>
          <div className="phone">{p.phone}</div>
          <div className="stack">
            {btn("Нет, попробовать ещё раз", () =>
              set({
                ...p,
                phone:
                  "+7 " +
                  String(Math.random())
                    .slice(2, 12)
                    .padEnd(10, "0")
                    .replace(/(\d{3})(\d{3})(\d\d)(\d\d)/, "($1) $2-$3-$4"),
              }),
            )}
            {btn("Подтвердить номер", next, true)}
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <h3>
            {months[m - 1]} {String(y).padStart(4, "0")}
          </h3>
          <div className="calendar">
            {"ПН ВТ СР ЧТ ПТ СБ ВС".split(" ").map((t) => (
              <span key={t} className="small">
                {t}
              </span>
            ))}
            {Array.from({ length: (date(m, 1).getDay() + 6) % 7 }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {Array.from({ length: date(m + 1, 0).getDate() }, (_, i) => (
              <button
                key={i}
                className={d === i + 1 ? "active" : ""}
                onClick={() => choose(i + 1)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="stack">
            {btn("На месяц вперёд", () => choose(1, 1), true)}
            {btn("Подтвердить дату", next)}
          </div>
        </>
      )}
      {step === 4 && (
        <>
          <label className="field">
            <span>Пароль</span>
            <input
              name="password"
              autoComplete="new-password"
              spellCheck={false}
              value={pass}
              onChange={(e) => password(e.target.value)}
            />
          </label>
          <div id="password-rules">
            {checks.map((ok, i) => (
              <div key={i} className={"rule " + (ok ? "ok" : "")}>
                {icon(ok ? "check" : "close")}
                <span>{task.labels[i]}</span>
              </div>
            ))}
          </div>
          {textBtn("Другие требования", refresh)}
          <div className="space" />
          {btn("Согласовать", next, false, !checks.every(Boolean))}
        </>
      )}
      {step === 5 && (
        <>
          <div className="metric">День 1 из 120</div>
          {stageList()}
          <div className="space" />
          {btn("Продолжить без согласования", next)}
        </>
      )}
      <button className="offer" onClick={() => offer(false)}>
        {offers[step][0]}
        <span>{offers[step][1]} ₽ / месяц</span>
      </button>
      <div className="step-track">
        {titles.map((t, i) => (
          <i key={t} className={i <= step ? "done" : ""} />
        ))}
      </div>
      <div className="small center">Шаг {step + 1} из 6</div>
    </>
  );
}
