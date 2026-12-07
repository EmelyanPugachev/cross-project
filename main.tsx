import {
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
  Fragment,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  load,
  key,
  day,
  dateText,
  subjects,
  bySubject,
  bank,
  title,
  correct,
  percent,
  time,
  demo,
  type Store,
  type Run,
  type Mode,
  type Result,
  type Question,
} from "./model";
import { Registration, titles } from "./Registration";
import { offers, documents } from "./content";
import {
  passwordTasks,
  promotionTitles,
  terms,
} from "./interface-content.json";
import {
  btn,
  row,
  textBtn,
  progress,
  stageList,
  icon,
  Dialog,
  Fields,
} from "./ui";
import "./style.css";
type Page =
  | "welcome"
  | "register"
  | "home"
  | "subject"
  | "quiz"
  | "result"
  | "review"
  | "mistakes"
  | "transcript"
  | "profile"
  | "settings"
  | "documents"
  | "document"
  | "application"
  | "plan"
  | "add-plan"
  | "notifications"
  | "subscription"
  | "checkout"
  | "terms"
  | "subapproval"
  | "editor"
  | "edit";
type Route = { page: Page; id: string; scroll: number };
type Modal = {
  title: string;
  price?: number;
  advance?: () => void;
  restart?: () => void;
};
const prices = new Map<string, number>(),
  used = new Set<number>(offers.map((o) => o[1]));
function price(k: string, n = 129 + 10 * Math.floor(Math.random() * 128)) {
  if (!prices.has(k)) {
    while (used.has(n)) n += 10;
    prices.set(k, n);
    used.add(n);
  }
  return prices.get(k)!;
}
const tabs = [
  ["home", "Предметы", "books"],
  ["transcript", "Ведомость", "chart"],
  ["profile", "Профиль", "person"],
] as const;
const modes: Mode[] = ["Подготовка", "Проверка знаний", "Работа над ошибками"];
const rand = () => Math.floor(Math.random() * 3);
const all = Object.keys(bank);
function App() {
  const [s, set] = useState(load),
    [route, move] = useState<Route>({ page: "welcome", id: "", scroll: 0 }),
    [modal, show] = useState<Modal | null>(null);
  const stack = useRef<Route[]>([]),
    reverse = useRef(false),
    quota = useRef([2 + rand(), 1 + rand()]),
    serial = useRef(0);
  const [person, change] = useState(s.profile || demo),
    [pass, password] = useState("Сессия2026!"),
    [search, find] = useState(""),
    [stats, filter] = useState(0),
    [agreed, agree] = useState(false),
    [offerId, choose] = useState(0),
    [message, tell] = useState("");
  const { page, id } = route,
    step = Number(id),
    run = s.run,
    p = s.profile || demo;
  const patch = (part: Partial<Store>) => set((prev) => ({ ...prev, ...part }));
  const q = (k: string) => s.edits[k] || bank[k];
  const learned = (ids = all) =>
    ids.filter((k) => correct(q(k), s.answers[k])).length;
  const errors = (ids = all) =>
    ids.filter((k) => s.answers[k] && !correct(q(k), s.answers[k]));
  const keyPage = [
    page,
    id,
    page === "quiz" ? run?.ids[run.index] : "",
    page === "register" && step === 4 ? s.last : "",
  ].join(":");
  function promote(to: Page, kind = 0) {
    if (
      !s.profile ||
      [
        "welcome",
        "register",
        "subscription",
        "checkout",
        "terms",
        "subapproval",
      ].includes(to)
    )
      return;
    if (--quota.current[kind] > 0) return;
    quota.current[kind] = 2 - kind + rand();
    show({
      title:
        promotionTitles[Math.floor(Math.random() * promotionTitles.length)],
      price: price("popup" + serial.current++),
    });
  }
  function go(to: Page, arg: string | number = "", root = false) {
    show(null);
    reverse.current = false;
    if (root) stack.current = [];
    else stack.current.push({ ...route, scroll: window.scrollY });
    move({ page: to, id: String(arg), scroll: 0 });
    promote(to);
  }
  function back() {
    show(null);
    reverse.current = true;
    const prev = stack.current.pop() || {
      page: s.profile ? "home" : "register",
      id: "",
      scroll: 0,
    };
    move(prev);
    promote(prev.page);
  }
  function home() {
    go("home", "", true);
  }
  function buy(n: number) {
    choose(n);
    go("subscription");
  }
  function challenge() {
    const n = passwordTasks.length;
    patch({
      last:
        s.last < 0
          ? Math.floor(Math.random() * n)
          : (s.last + 1 + Math.floor(Math.random() * (n - 1))) % n,
    });
  }
  function advance() {
    if (step === 3) challenge();
    if (step < 5) go("register", step + 1);
    else {
      patch({
        profile: person,
        submitted: s.submitted || Date.now(),
        read: false,
      });
      password("");
      home();
    }
  }
  useEffect(() => {
    const t = setTimeout(
      () => go(s.profile ? "home" : "register", "", true),
      1600,
    );
    return () => clearTimeout(t);
  }, []);
  useLayoutEffect(() => {
    window.scrollTo(0, route.scroll);
  }, [route]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      tell("Не удалось сохранить данные. Проверьте доступное место.");
    }
  }, [s]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => tell(""), 3000);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    if (page !== "quiz" || modal) return;
    const t = setInterval(() => {
      if (!document.hidden)
        set((prev) =>
          prev.run
            ? { ...prev, run: { ...prev.run, seconds: prev.run.seconds + 1 } }
            : prev,
        );
    }, 1000);
    return () => clearInterval(t);
  }, [page, modal]);
  function start(subject: string, mode: Mode) {
    const ids =
      mode === modes[2] ? errors(bySubject(subject)) : bySubject(subject);
    if (!ids.length) return tell("Вопросов для повторения пока нет");
    function begin() {
      patch({ run: { subject, mode, ids, index: 0, answers: {}, seconds: 0 } });
      go("quiz");
    }
    if (run) show({ title: "Есть незавершённый тест", restart: begin });
    else begin();
  }
  function finish(a: Run) {
    const score = a.ids.filter((k) => correct(q(k), a.answers[k])).length,
      date = Date.now();
    const versions = Object.fromEntries(
      a.ids.filter((k) => s.edits[k]).map((k) => [k, q(k)]),
    );
    patch({
      history: [{ ...a, score, date, versions }, ...s.history].slice(
        0,
        Math.max(50, s.history.length),
      ),
      answers: { ...s.answers, ...a.answers },
      read: false,
      run: undefined,
    });
    // A finished test cannot be revisited as a live draft.
    stack.current = stack.current.filter((t) => t.page !== "quiz");
    show(null);
    move({ page: "result", id: String(date), scroll: 0 });
    promote("result");
  }
  function banner() {
    const title =
        promotionTitles[
          Array.from(keyPage).reduce((n, c) => n + c.charCodeAt(0), 0) %
            promotionTitles.length
        ],
      n = price("banner:" + keyPage);
    return (
      <button className="offer promotion" onClick={() => buy(n)}>
        <strong>{title}</strong>
        <span>Зачётка Плюс</span>
        <span className="offer-price">{n} ₽ / месяц</span>
      </button>
    );
  }
  function shell(
    heading: string,
    children: ReactNode,
    tab?: Page,
    root = false,
    center = false,
  ) {
    return (
      <>
        <header className="toolbar">
          {root ? (
            <div />
          ) : (
            <button onClick={back} aria-label="Назад">
              {icon("back")}Назад
            </button>
          )}
          <div className="tool-right">
            {page === "home" && (
              <button
                aria-label="Уведомления"
                onClick={() => go("notifications")}
              >
                {icon("bell")}
                {!s.read && <i className="notice-dot" />}
              </button>
            )}
          </div>
        </header>
        <main
          key={page + id}
          id="page"
          className={[
            "page",
            center ? "centered" : "",
            tab ? "with-nav" : "",
            reverse.current ? "reverse" : "",
            page === "register" && !step ? "registration-centered" : "",
          ].join(" ")}
        >
          <h1>{heading}</h1>
          {children}
          {page !== "register" && banner()}
        </main>
        {tab && (
          <nav className="bottom-nav" aria-label="Разделы">
            {tabs.map(([name, label, img]) => (
              <button
                className={tab === name ? "active" : ""}
                aria-current={tab === name ? "page" : undefined}
                key={name}
                onClick={() => go(name, "", true)}
              >
                {icon(img)}
                {label}
              </button>
            ))}
          </nav>
        )}
      </>
    );
  }
  function docs() {
    return documents.map(([name, desc], i) => (
      <Fragment key={name}>
        {row(
          name,
          s.docs[name]?.name || desc,
          () => go("document", i),
          s.docs[name] ? "check" : "clip",
        )}
        {page === "documents" &&
          s.docs[name] &&
          textBtn("Удалить приложение", () => {
            const docs = { ...s.docs };
            delete docs[name];
            patch({ docs });
          })}
      </Fragment>
    ));
  }
  function attach(file?: File) {
    if (!file) return;
    if (file.size > 20971520) return tell("Выберите файл размером до 20 МБ");
    if (!/\.(pdf|jpe?g|png|heic|heif)$/i.test(file.name))
      return tell("Выберите PDF, JPG или PNG");
    patch({
      docs: {
        ...s.docs,
        [documents[step][0]]: { name: file.name, bytes: file.size },
      },
    });
    tell("Документ прикреплён");
  }
  const dayNum = s.submitted
    ? Math.max(
        1,
        Math.min(120, 1 + Math.floor((Date.now() - s.submitted) / 86400000)),
      )
    : 0;
  function chips(current: number, isStats = false) {
    return (
      <div className="chips">
        {(isStats ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8]).map(
          (i) => (
            <button
              className={"chip " + (i === current ? "active" : "")}
              key={i}
              onClick={() => {
                if (isStats) filter(i);
                else {
                  patch({ semester: i });
                  promote(page);
                }
              }}
            >
              {isStats ? i || "Все" : i + " семестр"}
            </button>
          ),
        )}
      </div>
    );
  }
  function history(r: Result) {
    return (
      <button
        className="history-row"
        key={r.date}
        onClick={() => go("result", r.date)}
      >
        <span className="history-title">{title(r.subject)}</span>
        {icon("arrow")}
        <div className="history-summary">
          <strong className="history-score">
            {r.score} из {r.ids.length}
          </strong>
          <span
            className={
              "badge " + (r.score / r.ids.length >= 0.7 ? "green" : "red")
            }
          >
            {percent(r)}%
          </span>
        </div>
        <span className="history-date">{dateText(r.date)}</span>
      </button>
    );
  }

  function quiz(a: Run) {
    const k = a.ids[a.index],
      item = q(k),
      chosen = a.answers[k],
      reveal = a.mode !== modes[1] && !!chosen;
    function jump(i: number) {
      patch({ run: { ...a, index: i } });
      window.scrollTo(0, 0);
      if (i > a.index) promote("quiz", 1);
    }
    return shell(
      a.mode === modes[1] ? "Экзамен" : a.mode,
      <>
        <p className="caption subtitle">{title(a.subject)}</p>
        <div className="split">
          <span className="caption">
            Вопрос {a.index + 1} из {a.ids.length}
          </span>
          <span
            id="quiz-timer"
            className="caption"
            style={{ textAlign: "right" }}
          >
            {time(a.seconds)}
          </span>
        </div>
        {progress(a.index + 1, a.ids.length)}
        <h2 className="quiz-title">{item.text}</h2>
        {item.options.map((o, i) => (
          <button
            key={o.id}
            className={[
              "option",
              chosen === o.id ? "selected" : "",
              reveal && o.is_correct ? "correct" : "",
              reveal && chosen === o.id && !o.is_correct ? "wrong" : "",
            ].join(" ")}
            disabled={reveal}
            aria-pressed={chosen === o.id}
            onClick={() =>
              patch({ run: { ...a, answers: { ...a.answers, [k]: o.id } } })
            }
          >
            <span className="letter">{"АБВГ"[i]}</span>
            <span>{o.text}</span>
            {reveal && o.is_correct
              ? icon("check")
              : chosen === o.id
                ? icon(reveal ? "close" : "check")
                : null}
          </button>
        ))}
        {reveal && (
          <div className={"feedback " + (correct(item, chosen) ? "" : "wrong")}>
            <h3>{correct(item, chosen) ? "Верно" : "Неверно"}</h3>
            <p>{item.explanation}</p>
          </div>
        )}
        <div className="space" />
        <div className="stack">
          {a.index === a.ids.length - 1
            ? btn("Получить результат", () => finish(a), false, !chosen)
            : btn("Следующий вопрос", () => jump(a.index + 1), false, !chosen)}
          {a.index > 0 &&
            btn("Предыдущий вопрос", () => jump(a.index - 1), true)}
        </div>
      </>,
      "home",
    );
  }
  function screen(): ReactNode {
    switch (page) {
      case "welcome":
        return (
          <main className="splash" aria-label="Загрузка Зачётки">
            <div className="splash-mark">{icon("cap")}</div>
            <h1>Зачётка</h1>
          </main>
        );
      case "register":
        return shell(
          titles[step],
          <Registration
            step={step}
            p={person}
            set={change}
            pass={pass}
            password={password}
            challenge={s.last}
            refresh={challenge}
            docs={docs()}
            offer={(next) =>
              show({
                title: offers[step][0],
                price: price("step" + step, offers[step][1] + 10),
                advance: next ? advance : undefined,
              })
            }
          />,
          undefined,
          !step,
          step !== 1,
        );
      case "home": {
        const list = subjects.filter(
          (x) =>
            x.semester === s.semester &&
            x.title.toLowerCase().includes(search.toLowerCase()),
        );
        return shell(
          "Зачётка",
          <>
            <section className="hero">
              {icon("cap")}
              <h2>Подготовка к сессии</h2>
              <p className="caption">
                {learned()} из {all.length} вопросов освоено
              </p>
              {progress(learned(), all.length)}
            </section>
            <div className="split">
              {btn("План подготовки", () => go("plan"), true)}
              {btn("Мои ошибки", () => go("mistakes"), true)}
            </div>
            {run && (
              <>
                <div className="space" />
                {btn("Продолжить начатый тест", () => go("quiz"))}
              </>
            )}
            <label className="field search">
              <span className="small">Дисциплины</span>
              <input
                type="search"
                id="search"
                placeholder="Поиск дисциплины"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            </label>
            {chips(s.semester)}
            <p className="caption">
              {s.semester} семестр{"\n"}
              {list.length} дисциплин
            </p>
            <div id="subject-list">
              {list.length ? (
                list.map((x) => {
                  const ids = bySubject(x.id);
                  return row(
                    x.title,
                    x.assessments.join(", ") + "\n" + ids.length + " вопросов",
                    () => go("subject", x.id),
                    learned(ids) === ids.length ? "check" : "arrow",
                    x.id,
                  );
                })
              ) : (
                <div className="empty">
                  Дисциплина не найдена. Попробуйте другое название.
                </div>
              )}
            </div>
          </>,
          "home",
          true,
        );
      }
      case "subject": {
        const subject = subjects.find((x) => x.id === id)!,
          ids = bySubject(id),
          last = s.history.find((r) => r.subject === id);
        return shell(
          subject.title,
          <>
            <p className="caption subtitle">
              {subject.semester} семестр{"\n"}
              {ids.length} вопросов
            </p>
            <section className="panel">
              <div className="split">
                <div>
                  <div className="small">Освоено</div>
                  <h2>
                    {learned(ids)} / {ids.length}
                  </h2>
                </div>
                <div>
                  <div className="small">Повторить</div>
                  <h2>{errors(ids).length}</h2>
                </div>
              </div>
            </section>
            {row(
              "Подготовка",
              "Ответ и пояснение сразу",
              () => start(id, modes[0]),
              "books",
            )}
            {row(
              "Экзамен",
              "Все вопросы, результат после завершения",
              () => start(id, modes[1]),
              "check",
            )}
            {row(
              "Работа над ошибками",
              errors(ids).length + " вопросов для повторения",
              () => go("mistakes", id),
              "repeat",
            )}
            {last &&
              row(
                "Последняя проверка",
                last.score +
                  " / " +
                  last.ids.length +
                  "\n" +
                  dateText(last.date),
                () => go("result", last.date),
                "chart",
              )}
            {row(
              "Редактор вопросов",
              ids.length + " вопросов",
              () => go("editor", id),
              "edit",
            )}
          </>,
          "home",
        );
      }
      case "quiz":
        return run ? quiz(run) : null;
      case "result":
      case "review": {
        const r = s.history.find((r) => r.date === step)!;
        if (page === "review")
          return shell(
            "Разбор ответов",
            r.ids.map((k) => {
              const item = r.versions[k] || bank[k];
              return (
                <section className="review-item" key={k}>
                  <h3>{item.text}</h3>
                  <p
                    className={correct(item, r.answers[k]) ? "" : "wrong-text"}
                  >
                    Ваш ответ:{" "}
                    {item.options.find((o) => o.id === r.answers[k])?.text}
                  </p>
                  <p className="correct-text">
                    Правильный ответ:{" "}
                    {item.options.find((o) => o.is_correct)?.text}
                  </p>
                  <p className="caption">{item.explanation}</p>
                </section>
              );
            }),
            "transcript",
          );
        const ok = r.score / r.ids.length >= 0.7;
        return shell(
          "Протокол проверки",
          <>
            <p className="caption subtitle">{title(r.subject)}</p>
            <div className="panel center">
              {icon("check")}
              <div className="metric">
                {r.score} / {r.ids.length}
              </div>
              <span className={"badge " + (ok ? "green" : "red")}>
                {ok ? "Зачтено" : "Не зачтено"}
              </span>
              <p className="caption">
                {percent(r)}%{"\n"}для зачёта нужно 70%
              </p>
            </div>
            <div className="split center">
              {["Верно", "Ошибки", "Время"].map((label, i) => (
                <div key={label}>
                  <h2>
                    {[r.score, r.ids.length - r.score, time(r.seconds)][i]}
                  </h2>
                  <p className="caption">{label}</p>
                </div>
              ))}
            </div>
            <div className="space" />
            <div className="stack">
              {btn("Работа над ошибками", () => go("mistakes", r.subject))}
              {btn("Разбор всех ответов", () => go("review", id), true)}
              {btn("Вернуться к дисциплинам", home, true)}
            </div>
          </>,
          "transcript",
        );
      }
      case "mistakes": {
        const wrong = errors(id ? bySubject(id) : all);
        return shell(
          id ? "Работа над ошибками" : "Мои ошибки",
          <>
            <p className="caption">{wrong.length} вопросов для повторения</p>
            {!wrong.length ? (
              <section className="panel">
                <p>
                  Ошибок пока нет. Здесь появятся вопросы для повторения после
                  теста.
                </p>
              </section>
            ) : id ? (
              <>
                {btn("Повторить вопросы", () => start(id, modes[2]))}
                {wrong.map((k) =>
                  row(q(k).text, q(k).explanation, undefined, "arrow", k),
                )}
              </>
            ) : (
              subjects
                .filter((x) => errors(bySubject(x.id)).length)
                .map((x) =>
                  row(
                    x.title,
                    errors(bySubject(x.id)).length + " вопросов",
                    () => go("mistakes", x.id),
                    "repeat",
                    x.id,
                  ),
                )
            )}
          </>,
          "transcript",
        );
      }
      case "transcript": {
        const list = subjects.filter((x) => !stats || x.semester === stats),
          ids = list.flatMap((x) => bySubject(x.id)),
          rs = s.history.filter((r) => list.some((x) => x.id === r.subject));
        return shell(
          "Ведомость",
          <>
            <section className="panel">
              <div className="caption">Общий прогресс</div>
              <div className="metric">
                {learned(ids)} / {ids.length}
              </div>
              {progress(learned(ids), ids.length)}
              <p className="caption">Освоено вопросов</p>
              <div className="split">
                <span>
                  Тестов: <b>{rs.length}</b>
                </span>
                <span>
                  Ошибок: <b>{errors(ids).length}</b>
                </span>
              </div>
            </section>
            {chips(stats, true)}
            {btn("Работа над ошибками", () => go("mistakes"), true)}
            <h2>История проверок</h2>
            {rs.length ? (
              rs.map(history)
            ) : (
              <section className="panel">
                <p className="caption">
                  Пройдите первый тест. Результат появится здесь.
                </p>
              </section>
            )}
            <h2>По дисциплинам</h2>
            {list.map((x) =>
              row(
                x.title,
                learned(bySubject(x.id)) +
                  " / " +
                  bySubject(x.id).length +
                  " освоено\n" +
                  x.semester +
                  " семестр",
                () => go("subject", x.id),
                "arrow",
                x.id,
              ),
            )}
          </>,
          "transcript",
          true,
        );
      }

      case "profile":
        return shell(
          "Профиль",
          <>
            <section className="panel">
              <div className="center">
                <div className="avatar">
                  {p.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")}
                </div>
                <h2>{p.name}</h2>
                <p className="caption">{p.group}</p>
              </div>
              {btn(
                "Настройки профиля",
                () => {
                  change(p);
                  go("settings");
                },
                true,
              )}
            </section>
            {row(
              "Пакет документов",
              Object.keys(s.docs).length + " из 9 приложений",
              () => go("documents"),
              "folder",
            )}
            {row(
              "Заявление на доступ к заданиям",
              s.submitted
                ? "На согласовании\nдень " + dayNum + " из 120"
                : "Заявление не подано",
              () => go("application"),
              "file",
            )}
            {row(
              "План подготовки",
              s.plan.filter((x) => !x.done).length + " запланировано",
              () => go("plan"),
              "calendar",
            )}
            {row(
              "Уведомления",
              s.read ? "Все прочитаны" : "Есть новые события",
              () => go("notifications"),
              "bell",
            )}
            {row(
              "Зачётка Плюс",
              s.plus
                ? "Заявление на согласовании"
                : "Подготовка без ограничений",
              () => buy(0),
              "star",
            )}
          </>,
          "profile",
          true,
        );
      case "settings":
        return shell(
          "Настройки профиля",
          <form
            id="settings-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (person.phone.replace(/\D/g, "").length < 10)
                return tell("Проверьте номер телефона");
              patch({ profile: person });
              back();
              tell("Профиль сохранён");
            }}
          >
            <Fields full value={person} change={change} />
            {btn("Сохранить изменения")}
          </form>,
        );
      case "documents":
        return shell(
          "Пакет документов",
          <>
            <p className="caption">
              {Object.keys(s.docs).length} из 9 приложений
            </p>
            {docs()}
          </>,
          "profile",
        );
      case "document": {
        const [name, desc] = documents[step],
          doc = s.docs[name];
        const pick = (cam = false) =>
          document
            .getElementById(cam ? "camera-file" : "document-file")
            ?.click();
        return shell(
          doc ? "Документ прикреплён" : "Прикрепить документ",
          <>
            <p className="caption">{name}</p>
            {doc ? (
              <>
                <section className="panel">
                  <div className="center">
                    {icon("check")}
                    <h2>{doc.name}</h2>
                    <p className="caption">
                      {(doc.bytes / 1048576).toFixed(2)} МБ
                    </p>
                  </div>
                </section>
                <div className="stack">
                  {btn("Заменить файл", () => pick())}
                  {btn("Вернуться к документам", back, true)}
                </div>
              </>
            ) : (
              <>
                <p>{desc}</p>
                <div className="stack">
                  {btn("Выбрать файл", () => pick())}
                  {btn("Сделать фото", () => pick(true), true)}
                </div>
                <p className="caption center">PDF, JPG или PNG{"\n"}до 20 МБ</p>
              </>
            )}
            <p className="small">
              Используйте учебные файлы. Сохраняются только название и размер.
            </p>
            {[false, true].map((cam) => (
              <input
                key={String(cam)}
                id={cam ? "camera-file" : "document-file"}
                type="file"
                hidden
                capture={cam ? "environment" : undefined}
                accept={
                  cam ? "image/*" : "application/pdf,image/jpeg,image/png"
                }
                onChange={(e) => {
                  attach(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            ))}
          </>,
        );
      }
      case "application":
        return shell(
          "Моё заявление",
          <>
            <section className="panel">
              {icon("clock")}
              <h2>{s.submitted ? "На согласовании" : "Заявление не подано"}</h2>
              {s.submitted && (
                <p className="caption">
                  Подано {dateText(s.submitted)}
                  {"\n"}день {dayNum} из 120
                </p>
              )}
            </section>
            {row(p.name, p.group + "\n" + p.email)}
            {stageList()}
            <div className="space" />
            <div className="stack">
              {btn("Пакет документов", () => go("documents"), true)}
              {btn("Перейти к подготовке", home)}
            </div>
          </>,
        );
      case "plan":
        return shell(
          "План подготовки",
          <>
            <p className="caption">
              {s.plan.filter((x) => !x.done).length} занятий впереди
            </p>
            {btn("Добавить занятие", () => go("add-plan"))}
            <div className="space" />
            {s.plan.length ? (
              [...s.plan]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((x) => (
                  <section key={x.subject} className="panel">
                    <div className={"plan-item " + (x.done ? "done" : "")}>
                      <input
                        type="checkbox"
                        aria-label="Занятие завершено"
                        checked={x.done}
                        onChange={() =>
                          patch({
                            plan: s.plan.map((t) =>
                              t === x ? { ...t, done: !x.done } : t,
                            ),
                          })
                        }
                      />
                      <div>
                        <h3>{title(x.subject)}</h3>
                        <p className="caption">{dateText(x.date)}</p>
                        <div className="split">
                          {textBtn("Подготовиться", () =>
                            go("subject", x.subject),
                          )}
                          {textBtn("Удалить", () =>
                            patch({ plan: s.plan.filter((t) => t !== x) }),
                          )}
                        </div>
                      </div>
                    </div>
                  </section>
                ))
            ) : (
              <section className="panel">
                <p className="caption">
                  Выберите дисциплину и день подготовки.
                </p>
              </section>
            )}
          </>,
          "home",
        );
      case "add-plan":
        return shell(
          "Добавить занятие",
          <form
            id="plan-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                subject = String(f.get("subjectId")),
                date = String(f.get("date"));
              if (date < day()) return tell("Проверьте дату");
              patch({
                plan: [
                  ...s.plan.filter((t) => t.subject !== subject),
                  { subject, date, done: false },
                ],
              });
              back();
              tell("Занятие добавлено");
            }}
          >
            <label className="field">
              <span>Дисциплина</span>
              <select
                name="subjectId"
                defaultValue={
                  subjects.find((x) => x.semester === s.semester)!.id
                }
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <optgroup key={i} label={i + 1 + " семестр"}>
                    {subjects
                      .filter((x) => x.semester === i + 1)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="field">
              <span>День подготовки</span>
              <input
                type="date"
                name="date"
                defaultValue={day()}
                min={day()}
                required
              />
            </label>
            {btn("Сохранить занятие")}
          </form>,
        );
      case "notifications":
        return shell(
          "Уведомления",
          <>
            {!s.read && btn("Прочитать все", () => patch({ read: true }), true)}
            {s.submitted &&
              row(
                "Заявление принято",
                "На согласовании\n" + dateText(s.submitted),
                () => go("application"),
                "file",
              )}
            {s.plus &&
              row(
                "Заявление на Зачётку Плюс",
                "На согласовании\n" + dateText(s.plus),
                () => buy(0),
                "star",
              )}
            {s.history
              .slice(0, 10)
              .map((r) =>
                row(
                  "Тест завершён",
                  title(r.subject) + "\n" + percent(r) + "%",
                  () => go("result", r.date),
                  "chart",
                  String(r.date),
                ),
              )}
            {!s.submitted && !s.plus && !s.history.length && (
              <section className="panel">
                <p className="caption">Новых событий пока нет.</p>
              </section>
            )}
          </>,
        );
      case "subscription":
        return shell(
          "Зачётка Плюс",
          <>
            <div className="hero">
              {icon("star")}
              <h2>Подготовка без ограничений</h2>
              <div className="metric">
                {price("details" + offerId)} ₽
                <span className="price-period"> / месяц</span>
              </div>
            </div>
            {row("Все дисциплины", "Восемь семестров", undefined, "books")}
            {row(
              "Подробный разбор",
              "Объяснения к каждому ответу",
              undefined,
              "file",
            )}
            {row(
              "Неограниченное повторение",
              "Подготовка в своём темпе",
              undefined,
              "repeat",
            )}
            <div className="space" />
            {s.plus ? (
              <>
                <section className="panel">
                  <h3>Заявление на согласовании</h3>
                  <p className="caption">Подано {dateText(s.plus)}</p>
                </section>
                {btn("Проверить статус", () => go("subapproval"), true)}
              </>
            ) : (
              btn("Оформить подписку", () => {
                agree(false);
                go("checkout");
              })
            )}
          </>,
        );
      case "checkout":
        return shell(
          "Оформление подписки",
          <>
            <p className="checkout-price">
              Зачётка Плюс
              <br />
              <strong>{price("checkout" + offerId)} ₽ / месяц</strong>
            </p>
            <p className="small">Учебная имитация подписки. Списаний нет.</p>
            {row(
              "Условия подключения",
              "Порядок рассмотрения заявления и предоставления доступа",
              () => go("terms"),
              "file",
            )}
            <label className="check-line">
              <input
                type="checkbox"
                id="checkout-agreed"
                checked={agreed}
                onChange={(e) => agree(e.target.checked)}
              />
              Ознакомлен с условиями подключения
            </label>
            <div className="space" />
            {btn(
              "Передать на согласование",
              () => {
                patch({ plus: s.plus || Date.now(), read: false });
                go("subapproval");
              },
              false,
              !agreed,
            )}
          </>,
        );
      case "terms":
        return shell(
          "Условия подключения",
          <>
            <article className="terms-document">
              {terms.map((t) => (
                <section key={t.title}>
                  <h2>{t.title}</h2>
                  {t.paragraphs.map((v) => (
                    <p key={v}>{v}</p>
                  ))}
                </section>
              ))}
            </article>
            <div className="space" />
            {btn("Ознакомлен с условиями", () => {
              agree(true);
              back();
            })}
          </>,
        );
      case "subapproval":
        return shell(
          "Согласование подписки",
          <>
            <section className="panel">
              <h2>Заявление на согласовании</h2>
              <p className="caption">Подано {dateText(s.plus!)}</p>
            </section>
            {stageList([
              "Проверка заявления",
              "Уточнение тарифа",
              "Проверка комплектности сведений",
              "Согласование расчётного периода",
              "Активация доступа",
            ])}
            <div className="space" />
            <div className="stack">
              {btn(
                "Проверить статус",
                () => tell("Заявление находится на согласовании"),
                true,
              )}
              {btn("Вернуться к подготовке", () => {
                if (!s.profile) patch({ profile: person });
                password("");
                home();
              })}
            </div>
          </>,
        );
      case "editor":
        return shell(
          "Редактор вопросов",
          <>
            <p className="caption">{title(id)}</p>
            {bySubject(id).map((k) =>
              row(
                q(k).text,
                q(k).options.find((o) => o.is_correct)!.text,
                () => go("edit", k),
                "edit",
                k,
              ),
            )}
          </>,
        );
      case "edit": {
        const item = q(id);
        function apply(updated?: Question) {
          const edits = { ...s.edits },
            answers = { ...s.answers };
          if (updated) edits[id] = updated;
          else delete edits[id];
          delete answers[id];
          patch({
            edits,
            answers,
            run: run?.ids.includes(id) ? undefined : run,
          });
          back();
          tell(updated ? "Вопрос сохранён" : "Исходный вопрос восстановлен");
        }
        return shell(
          "Редактор вопроса",
          <form
            id="editor-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                read = (k: string) => String(f.get(k)).trim(),
                text = read("text"),
                explanation = read("explanation"),
                options = item.options.map((o, i) => ({
                  ...o,
                  text: read("option-" + i),
                  is_correct: i === Number(read("correct")),
                }));
              if (!text || !explanation || options.some((o) => !o.text))
                return tell("Заполните все поля");
              apply({ ...item, text, explanation, options });
            }}
          >
            <label className="field">
              <span>Вопрос</span>
              <textarea name="text" required defaultValue={item.text} />
            </label>
            {item.options.map((o, i) => (
              <label key={o.id} className="field">
                <span>Вариант {"АБВГ"[i]}</span>
                <input name={"option-" + i} required defaultValue={o.text} />
              </label>
            ))}
            <label className="field">
              <span>Правильный ответ</span>
              <select
                name="correct"
                defaultValue={item.options.findIndex((o) => o.is_correct)}
              >
                {item.options.map((o, i) => (
                  <option key={o.id} value={i}>
                    Вариант {"АБВГ"[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Пояснение</span>
              <textarea
                name="explanation"
                required
                defaultValue={item.explanation}
              />
            </label>
            {run?.ids.includes(id) && (
              <p className="wrong-text">
                Изменение вопроса сбросит начатый тест.
              </p>
            )}
            {btn("Сохранить вопрос")}
            {s.edits[id] && (
              <>
                <div className="space" />
                {btn("Восстановить исходный вопрос", () => apply(), true)}
              </>
            )}
          </form>,
        );
      }
    }
  }
  return (
    <>
      <div className="app" id="app">
        {screen()}
      </div>
      <div id="overlay">
        {modal && (
          <Dialog title={modal.title} close={() => show(null)}>
            {modal.restart && run ? (
              <>
                <p className="caption">{title(run.subject)}</p>
                <div className="stack">
                  {btn("Продолжить начатый", () => go("quiz"))}
                  {btn("Начать заново", modal.restart, true)}
                </div>
              </>
            ) : (
              <>
                {page !== "register" && <p className="caption">Зачётка Плюс</p>}
                <div className="metric">
                  {modal.price} ₽ <span className="caption">/ месяц</span>
                </div>
                <div className="stack">
                  {btn("Подключить доступ", () => buy(modal.price!))}
                  {btn(
                    page === "register"
                      ? "Продолжить"
                      : "Продолжить подготовку",
                    () => {
                      show(null);
                      modal.advance?.();
                    },
                    true,
                  )}
                </div>
              </>
            )}
          </Dialog>
        )}
      </div>
      <div
        id="toast"
        className={message ? "visible" : ""}
        role="status"
        aria-live="polite"
      >
        {message}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
