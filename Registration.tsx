import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Paperclip,
  X,
  Camera,
  FileUp,
  Zap,
} from "lucide-react";
import { Brand, Campus } from "./Campus";
export const demo = {
  name: "Студент Обыкновенный",
  group: "АС-23-04",
  email: "student@example.com",
  phone: "",
  date: "",
  subscription: false,
};
export type Profile = typeof demo;
const titles = [
  "Сначала формальности",
  "Пакет документов",
  "Это ваш номер?",
  "Дата рождения",
  "Согласование пароля",
  "Согласование регистрации",
  "Прямой доступ",
  "Оформление подписки",
  "Согласование подписки",
];
const offers = [
  "Регистрация без согласований",
  "Пропустить проверку документов",
  "Ввести номер самостоятельно",
  "Выбрать дату без пролистывания",
  "Создать пароль без ограничений",
  "Ускорить рассмотрение заявления",
];
const docs = [
  "Паспорт",
  "СНИЛС",
  "Аккаунт MAX",
  "Выписка из диспансеров",
  "Справка об отсутствии справок",
  "Справка об обучении",
  "Согласие на обработку данных",
  "Выписка из зачётной книжки",
  "Справка об отсутствии задолженности",
];
const terms = [
  [
    "Предмет соглашения",
    "Расширенные возможности предоставляются в пределах согласованного расчётного периода.",
  ],
  [
    "Порядок согласования",
    "Заявление направляется на проверку комплектности сведений, уточнение тарифа и подтверждение доступа.",
  ],
  [
    "Активация",
    "Отправка заявления не означает активации доступа. Срок рассмотрения определяется порядком согласования.",
  ],
  [
    "Расчётный период",
    "Расчётный период подлежит дополнительному согласованию после рассмотрения заявления.",
  ],
];
export function Fields({
  data,
  set,
}: {
  data: Profile;
  set: (p: Profile) => void;
}) {
  return (
    <>
      {(["name", "group", "email"] as const).map((k, i) => (
        <label key={k}>
          {["Как к вам обращаться", "Группа", "Электронная почта"][i]}
          <input
            required
            type={i === 2 ? "email" : "text"}
            maxLength={90}
            pattern={i === 2 ? undefined : ".*\\S.*"}
            value={data[k]}
            onChange={(e) => set({ ...data, [k]: e.target.value })}
          />
        </label>
      ))}
    </>
  );
}
export default function Registration({
  finish,
  initial,
}: {
  finish: (p: Profile) => void;
  initial?: Profile;
}) {
  const [p, set] = useState(initial || demo),
    [step, go] = useState(initial ? 6 : 0),
    [from, origin] = useState(0),
    [modal, show] = useState(false),
    [doc, choose] = useState(-1),
    [files, attach] = useState<Record<number, string>>({}),
    [error, warn] = useState(""),
    [pass, password] = useState("Сессия2026!"),
    [month, move] = useState(new Date(2005, 0, 1));
  const price = [149, 179, 199, 249, 289, 659][from],
    paid = step === 8;
  const rules = [
    pass.length >= 10,
    /[А-ЯЁA-Z]/.test(pass) && /\d/.test(pass),
    /(^|[^!])!!!$/.test(pass),
    /\?\d/.test(pass),
  ];
  useEffect(() => {
    window.scrollTo(0, 0);
    warn("");
  }, [step]);
  function offer() {
    if (step === 0 && !document.querySelector("form")?.reportValidity()) return;
    origin(step);
    go(6);
  }
  function back() {
    if (step === 6 && initial) finish(initial);
    else go(step === 6 ? from : step - 1);
  }
  function file(f?: File) {
    if (!f) return;
    if (
      f.size > 20 * 1024 * 1024 ||
      !["application/pdf", "image/jpeg", "image/png"].includes(f.type)
    )
      return warn("Выберите PDF, JPG или PNG до 20 МБ.");
    attach({ ...files, [doc]: f.name });
    choose(-1);
    warn("");
  }
  const y = month.getFullYear(),
    m = month.getMonth();
  return (
    <div className="entry">
      <aside>
        <Brand />
        <div className="intro">
          <h1>
            Подготовка
            <br />к сессии
          </h1>
          <p>8 семестров · 1 088 вопросов</p>
        </div>
        <Campus />
      </aside>
      <section className="sheet">
        <div className="mobile">
          <Brand />
        </div>
        {step > 0 && (
          <button className="back" onClick={back}>
            <ArrowLeft />
            Назад
          </button>
        )}
        <h1>{titles[step]}</h1>
        {step === 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              show(true);
            }}
          >
            <p>Заявление на доступ к заданиям</p>
            <Fields data={p} set={set} />
            <button className="primary">
              Подать заявление <ArrowRight />
            </button>
          </form>
        )}
        {step === 1 && (
          <>
            <p>Приложения к заявлению</p>
            <small>
              Используйте только учебные файлы. Можно продолжить без документов.
            </small>
            {docs.map((d, i) => (
              <button
                key={d}
                className="row"
                onClick={() => {
                  warn("");
                  choose(i);
                }}
              >
                <span>
                  {d}
                  <small>{files[i]}</small>
                </span>
                {files[i] ? <Check /> : <Paperclip />}
              </button>
            ))}
            <button className="primary" onClick={() => go(2)}>
              {Object.keys(files).length
                ? "Продолжить"
                : "Продолжить без приложений"}
            </button>
          </>
        )}
        {step === 2 && (
          <>
            <h2>{p.phone || "+7 (900) 000-00-00"}</h2>
            <button
              className="primary"
              onClick={() => {
                set({ ...p, phone: p.phone || "+7 (900) 000-00-00" });
                go(3);
              }}
            >
              Подтвердить номер
            </button>
            <button
              className="outline"
              onClick={() =>
                set({
                  ...p,
                  phone:
                    "+7 (900) 000-" +
                    String(Math.floor(Math.random() * 10000))
                      .padStart(4, "0")
                      .replace(/(..)(..)/, "$1-$2"),
                })
              }
            >
              Нет, попробовать ещё раз
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <div className="row">
              <button
                aria-label="Предыдущий месяц"
                onClick={() => move(new Date(y, m - 1, 1))}
              >
                <ArrowLeft />
              </button>
              {month.toLocaleDateString("ru", {
                month: "long",
                year: "numeric",
              })}
              <button
                aria-label="На месяц вперёд"
                onClick={() => move(new Date(y, m + 1, 1))}
              >
                <ArrowRight />
              </button>
            </div>
            <div className="calendar">
              {"ПН ВТ СР ЧТ ПТ СБ ВС".split(" ").map((d) => (
                <small key={d}>{d}</small>
              ))}
              {Array.from(
                { length: new Date(y, m + 1, 0).getDate() },
                (_, i) => {
                  const date = [
                    y,
                    String(m + 1).padStart(2, "0"),
                    String(i + 1).padStart(2, "0"),
                  ].join("-");
                  return (
                    <button
                      key={date}
                      style={{
                        gridColumn: i
                          ? undefined
                          : ((month.getDay() + 6) % 7) + 1,
                      }}
                      className={date === p.date ? "active" : ""}
                      onClick={() => set({ ...p, date })}
                    >
                      {i + 1}
                    </button>
                  );
                },
              )}
            </div>
            <button
              className="primary"
              disabled={!p.date}
              onClick={() => go(4)}
            >
              Подтвердить дату
            </button>
          </>
        )}
        {step === 4 && (
          <>
            <label>
              Пароль
              <input
                value={pass}
                autoComplete="off"
                onChange={(e) => password(e.target.value)}
              />
            </label>
            <small>Придумайте учебный пароль. Он не сохраняется.</small>
            {[
              "Не менее 10 символов",
              "Одна заглавная буква и цифра",
              "Ровно три знака ! в конце",
              "Знак ? непосредственно перед цифрой",
            ].map((r, i) => (
              <p className={rules[i] ? "good" : "bad"} key={r}>
                {rules[i] ? "✓" : "×"} {r}
              </p>
            ))}
            <button
              className="primary"
              onClick={() =>
                rules.every(Boolean)
                  ? go(5)
                  : warn("Проверьте требования к паролю")
              }
            >
              Согласовать
            </button>
            <button className="outline" onClick={() => go(5)}>
              Продолжить без согласования
            </button>
          </>
        )}
        {(step === 5 || paid) && (
          <>
            <h2 className="price">День 1 из {paid ? 30 : 120}</h2>
            {(paid
              ? [
                  "Проверка заявления",
                  "Уточнение тарифа",
                  "Проверка комплектности сведений",
                  "Согласование расчётного периода",
                  "Подтверждение оплаты",
                  "Активация доступа",
                ]
              : [
                  "Проверка анкеты",
                  "Идентификация пользователя",
                  "Проверка документов",
                  "Согласование кафедрой",
                  "Рассмотрение учебной частью",
                  "Подтверждение доступа",
                  "Активация учётной записи",
                ]
            ).map((s, i) => (
              <p key={s} className="stage">
                <i
                  style={{
                    background: i === 0 ? "#0b966b" : i === 1 ? "#0960db" : "",
                  }}
                />
                {s}
              </p>
            ))}
            <button
              className="outline"
              onClick={() => warn("Заявление находится на согласовании")}
            >
              Проверить статус
            </button>
            <button
              className="primary"
              onClick={() => finish({ ...p, subscription: paid })}
            >
              Перейти к дисциплинам <ArrowRight />
            </button>
          </>
        )}
        {step === 6 && (
          <>
            <h2 className="price">{price} ₽ / месяц</h2>
            {[
              ["Регистрация без ожидания", "Доступ сразу после подключения"],
              ["Все дисциплины", "Лабораторные работы и экзамены"],
              ["Подробный разбор", "Объяснения к каждому ответу"],
              ["Настройки профиля", "Ручной ввод телефона и даты"],
            ].map(([a, b]) => (
              <div className="row" key={a}>
                <span>
                  {a}
                  <small>{b}</small>
                </span>
                <Check />
              </div>
            ))}
            <button className="primary" onClick={() => go(7)}>
              Оформить подписку
            </button>
          </>
        )}
        {step === 7 && (
          <>
            <p>Прямой доступ · {price} ₽ / месяц</p>
            {terms.map(([a, b], i) => (
              <div className="term" key={a}>
                <b>
                  {i + 1}. {a}
                </b>
                <small>{b}</small>
              </div>
            ))}
            <button className="primary" onClick={() => go(8)}>
              Передать на согласование
            </button>
          </>
        )}
        {error && doc < 0 && <p role="status">{error}</p>}
        {step < 6 && (
          <button className="promo" onClick={offer}>
            <Zap />
            <span>
              {offers[step]}
              <small>
                {[149, 179, 199, 249, 289, 659][step]} ₽ / месяц · подключить
              </small>
            </span>
            <ChevronRight />
          </button>
        )}
        <small className="notice">Учебная версия · Без реальных списаний</small>
      </section>
      {(modal || doc >= 0) && (
        <div className="overlay">
          <section className="dialog" role="dialog" aria-modal>
            <button
              aria-label="Закрыть"
              className="close"
              onClick={() => {
                show(false);
                choose(-1);
                warn("");
              }}
            >
              <X />
            </button>
            {modal ? (
              <>
                <small>Прямой доступ</small>
                <h2>Регистрация без согласований</h2>
                <h2 className="price">149 ₽ / месяц</h2>
                <button
                  className="primary"
                  onClick={() => {
                    show(false);
                    offer();
                  }}
                >
                  Подключить доступ
                </button>
                <button
                  className="outline"
                  onClick={() => {
                    show(false);
                    go(1);
                  }}
                >
                  Продолжить
                </button>
              </>
            ) : (
              <>
                <h2>{docs[doc]}</h2>
                <p>PDF, JPG или PNG · до 20 МБ</p>
                <small>
                  Не прикладывайте настоящие документы. Файлы остаются на
                  устройстве.
                </small>
                {[false, true].map((cam) => (
                  <label className="outline" key={String(cam)}>
                    {cam ? (
                      <>
                        <Camera />
                        Сделать фото
                      </>
                    ) : (
                      <>
                        <FileUp />
                        {files[doc] ? "Заменить файл" : "Выбрать файл"}
                      </>
                    )}
                    <input
                      hidden
                      type="file"
                      accept={cam ? "image/*" : ".png,.jpg,.jpeg,.pdf"}
                      capture={cam ? "environment" : undefined}
                      onChange={(e) => file(e.target.files?.[0])}
                    />
                  </label>
                ))}
                <p className="bad">{error}</p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
