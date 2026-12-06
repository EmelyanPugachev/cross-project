import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  ClipboardList,
  UserRound,
  ArrowLeft,
  ChevronRight,
  Search,
  Monitor,
  GraduationCap,
  Calculator,
  PencilRuler,
  Languages,
  Network,
  Landmark,
  BookMarked,
  Cpu,
  Scale,
  Dumbbell,
  Timer,
  CheckCircle2,
  XCircle,
  RotateCcw,
  PenLine,
  Play,
  ArrowRight,
} from "lucide-react";
import Registration, { Fields, type Profile } from "./Registration";
import { Brand } from "./Campus";
import {
  subjects,
  bank,
  bySubject,
  title,
  count,
  correct,
  percent,
  time,
  mistakes,
  shuffle,
  type Question,
  type Run,
  type Mode,
  type Result,
} from "./model";
import "./style.css";
type Store = {
  profile?: Profile;
  history: Result[];
  run?: Run;
  edits: Record<string, Question>;
  semester: number;
};
type Page =
  | "Предметы"
  | "Ведомость"
  | "Профиль"
  | "subject"
  | "quiz"
  | "result"
  | "review"
  | "edit"
  | "offer";
const key = "zachetka.react.v1";
let failed = false;
function load(): Store {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    failed = true;
  }
  return { history: [], edits: {}, semester: 1 };
}
function save(data: Store) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    failed = true;
  }
}
const icons = [
  Monitor,
  GraduationCap,
  Calculator,
  PencilRuler,
  Languages,
  Network,
  Landmark,
  BookMarked,
  Cpu,
  Scale,
  Dumbbell,
];
const modes: Mode[] = ["Подготовка", "Проверка знаний", "Работа над ошибками"];
function Explanation({ q, answer }: { q: Question; answer: string }) {
  const ok = correct(q, answer);
  return (
    <div className={"explain " + (ok ? "right" : "wrong")}>
      <b>{ok ? "Верно" : "Неверно"}</b>
      {!ok && (
        <p>Правильный ответ — {q.options.find((o) => o.is_correct)!.text}</p>
      )}
      <div>{q.explanation}</div>
      {q.source_url && (
        <a href={q.source_url} target="_blank" rel="noreferrer">
          Источник
        </a>
      )}
    </div>
  );
}
function Editor({ q, done }: { q: Question; done: (q: Question) => void }) {
  const [draft, set] = useState(q);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        done(draft);
      }}
    >
      <h2>Редактор вопроса</h2>
      <label>
        Вопрос
        <textarea
          required
          value={draft.text}
          onChange={(e) => set({ ...draft, text: e.target.value })}
        />
      </label>
      <p>Отметьте один правильный ответ.</p>
      {draft.options.map((o, i) => (
        <div className="answerEdit" key={o.id}>
          <input
            aria-label={"Правильный вариант " + (i + 1)}
            type="radio"
            name="choice"
            checked={o.is_correct}
            onChange={() =>
              set({
                ...draft,
                options: draft.options.map((a) => ({
                  ...a,
                  is_correct: a.id === o.id,
                })),
              })
            }
          />
          <textarea
            aria-label={"Вариант " + (i + 1)}
            required
            value={o.text}
            onChange={(e) =>
              set({
                ...draft,
                options: draft.options.map((a) =>
                  a.id === o.id ? { ...a, text: e.target.value } : a,
                ),
              })
            }
          />
        </div>
      ))}
      <label>
        Пояснение
        <textarea
          required
          value={draft.explanation}
          onChange={(e) => set({ ...draft, explanation: e.target.value })}
        />
      </label>
      <button
        disabled={
          ![
            draft.text,
            draft.explanation,
            ...draft.options.map((o) => o.text),
          ].every((t) => t.trim())
        }
        className="primary"
      >
        Сохранить вопрос
      </button>
    </form>
  );
}
function App() {
  const [data, setData] = useState(load),
    [page, setPage] = useState<Page>("Предметы"),
    [search, find] = useState(""),
    [sid, select] = useState(subjects[0].id),
    [record, view] = useState(0),
    [editing, edit] = useState(""),
    [notice, tell] = useState(""),
    [draft, setDraft] = useState(data.profile),
    [origin, backTo] = useState<Page>("Ведомость");
  const { run, history, profile, edits, semester } = data;
  const subject = subjects.find((s) => s.id === sid)!,
    ids = bySubject(sid),
    wrong = mistakes(history, sid),
    r = history[record];
  const question = (id: string) => edits[id] || bank[id];
  function update(patch: Partial<Store>) {
    setData((old) => ({ ...old, ...patch }));
  }
  useEffect(() => {
    save(data);
    if (failed)
      tell(
        "Браузер ограничил сохранение прогресса. Данные могут пропасть при закрытии.",
      );
  }, [data]);
  useEffect(() => {
    if (page !== "quiz") return;
    const timer = setInterval(() => {
      if (!document.hidden)
        setData((d) =>
          d.run ? { ...d, run: { ...d.run, seconds: d.run.seconds + 1 } } : d,
        );
    }, 1000);
    return () => clearInterval(timer);
  }, [page]);
  function go(next: Page) {
    tell("");
    setPage(next);
    window.scrollTo(0, 0);
  }
  function open(id: string) {
    select(id);
    go("subject");
  }
  function resume() {
    if (run) {
      select(run.subject);
      go("quiz");
    }
  }
  function start(mode: Mode) {
    if (run && !confirm("Есть незавершённый тест. Заменить его новым?")) return;
    update({
      run: {
        subject: sid,
        mode,
        ids: shuffle(mode === modes[2] ? wrong : ids),
        answers: {},
        seconds: 0,
        index: 0,
      },
    });
    go("quiz");
  }
  function finish(a: Run) {
    const versions = Object.fromEntries(
      a.ids.filter((id) => edits[id]).map((id) => [id, edits[id]]),
    );
    const result = {
      ...a,
      versions,
      date: Date.now(),
      score: a.ids.filter((id) => correct(question(id), a.answers[id])).length,
    };
    update({ history: [result, ...history], run: undefined });
    view(0);
    backTo("subject");
    go("result");
  }
  if (!profile || page === "offer")
    return (
      <Registration
        initial={profile}
        finish={(p) => {
          update({ profile: p });
          setDraft(p);
          go(profile ? "Профиль" : "Предметы");
        }}
      />
    );
  const tabs = ["Предметы", "Ведомость", "Профиль"] as const;
  const active = page === "result" || page === "review" ? origin : page;
  function previous() {
    if (page === "review") go("result");
    else if (page === "result") go(origin);
    else if (page === "edit" && editing) edit("");
    else go(page === "subject" ? "Предметы" : "subject");
  }
  const filtered = subjects.filter((s) =>
    search.trim()
      ? s.title
          .toLowerCase()
          .replaceAll("ё", "е")
          .includes(search.trim().toLowerCase().replaceAll("ё", "е"))
      : s.semester === semester,
  );
  const latest = history.find((h) => h.subject === sid);
  const resumeButton = run && (
    <button className="resume" onClick={resume}>
      <Play />
      <span>
        Продолжить начатый тест
        <small>
          {title(run.subject)} · {Object.keys(run.answers).length} из{" "}
          {run.ids.length}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
  function resultRow(h: Result) {
    return (
      <button
        className="row"
        key={h.date}
        onClick={() => {
          view(history.indexOf(h));
          select(h.subject);
          backTo(page);
          go("result");
        }}
      >
        <span>
          {title(h.subject)}
          <small>
            {h.mode} · {new Date(h.date).toLocaleString("ru")} · {h.score} из{" "}
            {h.ids.length}
          </small>
        </span>
        <b className={percent(h) >= 70 ? "good" : "bad"}>{percent(h)}%</b>
        <ChevronRight />
      </button>
    );
  }
  function quiz(a: Run) {
    const id = a.ids[a.index],
      q = question(id),
      choice = a.answers[id],
      reveal = !!choice && a.mode !== modes[1],
      last = a.index === a.ids.length - 1;
    function patch(change: Partial<Run>) {
      update({ run: { ...a, ...change } });
    }
    return (
      <>
        <div className="between">
          <b>{a.mode}</b>
          <span className="clock">
            <Timer />
            {time(a.seconds)}
          </span>
        </div>
        <p>{subject.title}</p>
        <progress max={a.ids.length} value={a.index + 1} />
        <small>
          Вопрос {a.index + 1} из {a.ids.length}
        </small>
        <h2>{q.text}</h2>
        {q.options.map((o, i) => (
          <button
            aria-pressed={o.id === choice}
            key={o.id}
            className={
              "option " +
              (reveal && o.is_correct
                ? "right"
                : o.id === choice
                  ? reveal
                    ? "wrong"
                    : "selected"
                  : "")
            }
            onClick={() => {
              if (!reveal) patch({ answers: { ...a.answers, [id]: o.id } });
            }}
          >
            <b>{"АБВГ"[i]}</b>
            <span>{o.text}</span>
            {reveal && o.is_correct ? (
              <CheckCircle2 />
            ) : reveal && choice === o.id ? (
              <XCircle />
            ) : null}
          </button>
        ))}
        {reveal && <Explanation q={q} answer={choice} />}
        <div className="actions">
          <button
            className="outline"
            disabled={!a.index}
            onClick={() => {
              patch({ index: a.index - 1 });
              window.scrollTo(0, 0);
            }}
          >
            Назад
          </button>
          <button
            className="primary"
            disabled={!choice}
            onClick={() => {
              if (last) finish(a);
              else {
                patch({ index: a.index + 1 });
                window.scrollTo(0, 0);
              }
            }}
          >
            {last ? "Получить результат" : "Следующий вопрос"}
            <ArrowRight />
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      <header>
        <div className="bar">
          <Brand />
          <nav>
            {tabs.map((t, i) => {
              const Icon = [BookOpen, ClipboardList, UserRound][i];
              return (
                <button
                  key={t}
                  className={
                    (tabs.some((tab) => tab === active)
                      ? active
                      : "Предметы") === t
                      ? "current"
                      : ""
                  }
                  onClick={() => {
                    setDraft(profile);
                    go(t);
                  }}
                >
                  <Icon />
                  {t}
                </button>
              );
            })}
          </nav>
          <button
            className="avatar"
            aria-label="Настройки профиля"
            onClick={() => {
              setDraft(profile);
              go("Профиль");
            }}
          >
            {profile.name
              .trim()
              .split(/\s+/)
              .map((s) => s[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </button>
        </div>
      </header>
      <main className={page === "Предметы" ? "wide" : "panel"}>
        {!tabs.some((t) => t === page) && (
          <button className="back" onClick={previous}>
            <ArrowLeft />
            {page === "quiz" ? "Сохранить и выйти" : "Назад"}
          </button>
        )}
        {notice && <p role="status">{notice}</p>}
        {page === "Предметы" && (
          <>
            {resumeButton}
            <div className="between catalog">
              <h1>Дисциплины</h1>
              <div className="search">
                <Search />
                <input
                  type="search"
                  aria-label="Поиск по всем семестрам"
                  placeholder="Поиск по всем семестрам"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
              </div>
            </div>
            <div className="semesters">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  key={i}
                  className={
                    !search.trim() && semester === i + 1 ? "active" : ""
                  }
                  onClick={() => {
                    update({ semester: i + 1 });
                    find("");
                  }}
                >
                  {i + 1} семестр
                </button>
              ))}
            </div>
            {!filtered.length && (
              <p>Ничего не найдено. Попробуйте другое название.</p>
            )}
            <div className="grid">
              {filtered.map((s) => {
                const i = subjects.indexOf(s),
                  Icon = icons[i % icons.length],
                  h = history.find((a) => a.subject === s.id);
                return (
                  <button
                    className="card"
                    key={s.id}
                    onClick={() => open(s.id)}
                  >
                    <div className="between">
                      <i className={"symbol c" + (i % 5)}>
                        <Icon />
                      </i>
                      <small>
                        {search.trim()
                          ? s.semester + " семестр"
                          : s.assessments[0]}
                      </small>
                    </div>
                    <h3>{s.title}</h3>
                    <div className="between">
                      <small>
                        {count(bySubject(s.id).length)}
                        {h ? " · " + percent(h) + "%" : ""}
                      </small>
                      <ChevronRight />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {page === "subject" && (
          <>
            <small>
              {subject.semester} семестр · {subject.assessments.join(" · ")} ·{" "}
              {count(ids.length)}
            </small>
            <h1>{subject.title}</h1>
            {run?.subject === sid && resumeButton}
            {modes.map((mode, i) => {
              const Icon = [BookOpen, ClipboardList, RotateCcw][i];
              return (
                <button
                  className="row"
                  key={mode}
                  disabled={i === 2 && !wrong.length}
                  onClick={() => start(mode)}
                >
                  <Icon />
                  <span>
                    {mode}
                    <small>
                      {
                        [
                          "Ответ и пояснение сразу",
                          "Экзамен · результат после всех вопросов",
                          count(wrong.length) + " для повторения",
                        ][i]
                      }
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
            <button
              className="row"
              onClick={() => {
                edit("");
                go("edit");
              }}
            >
              <PenLine />
              <span>Редактор вопросов</span>
              <ChevronRight />
            </button>
            {latest && (
              <>
                <h3>Последняя проверка</h3>
                {resultRow(latest)}
              </>
            )}
          </>
        )}
        {page === "quiz" && run && quiz(run)}
        {page === "result" && r && (
          <>
            <small>Протокол проверки · {r.mode}</small>
            <h1>{title(r.subject)}</h1>
            <div className="summary">
              <strong>{percent(r)}%</strong>
              <h2>{percent(r) >= 70 ? "Зачтено" : "Не зачтено"}</h2>
              <small>Для зачёта нужно 70%</small>
            </div>
            <div className="stats">
              {["Верно", "Ошибки", "Время"].map((s, i) => (
                <div key={s}>
                  <b>{[r.score, r.ids.length - r.score, time(r.seconds)][i]}</b>
                  <small>{s}</small>
                </div>
              ))}
            </div>
            <button className="primary" onClick={() => go("review")}>
              Разбор всех ответов
            </button>
            {!!wrong.length && (
              <button className="outline" onClick={() => start(modes[2])}>
                Работа над ошибками · {wrong.length}
              </button>
            )}
            <button className="outline" onClick={() => start(modes[0])}>
              Повторить дисциплину
            </button>
            <button className="outline" onClick={() => go("Предметы")}>
              Вернуться к дисциплинам
            </button>
          </>
        )}
        {page === "review" && (
          <>
            <h1>Разбор ответов</h1>
            {r.ids.map((id, i) => {
              const q = r.versions[id] || bank[id];
              return (
                <article key={id}>
                  <h3>
                    {i + 1}. {q.text}
                  </h3>
                  <p>
                    Ваш ответ —{" "}
                    {q.options.find((o) => o.id === r.answers[id])?.text}
                  </p>
                  <Explanation q={q} answer={r.answers[id]} />
                </article>
              );
            })}
          </>
        )}
        {page === "Ведомость" && (
          <>
            <h1>Ведомость</h1>
            {resumeButton}
            {history.length ? (
              history.map(resultRow)
            ) : (
              <>
                <p>Здесь появятся результаты завершённых тестов.</p>
                <button className="primary" onClick={() => go("Предметы")}>
                  Выбрать дисциплину
                </button>
              </>
            )}
          </>
        )}
        {page === "Профиль" && draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update({ profile: draft });
              tell("Профиль сохранён");
              window.scrollTo(0, 0);
            }}
          >
            <h1>Профиль</h1>
            <Fields data={draft} set={setDraft} />
            <label>
              Телефон
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              />
            </label>
            <label>
              Дата рождения
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
            <button className="primary">Сохранить</button>
            <button
              type="button"
              className="outline"
              onClick={() => go("offer")}
            >
              {profile.subscription
                ? "Подписка · День 1 из 30"
                : "Прямой доступ · 149 ₽ / месяц"}
            </button>
            <button
              type="button"
              className="outline"
              onClick={() => {
                update({ profile: undefined });
                go("Предметы");
              }}
            >
              Вернуться к регистрации
            </button>
            <p>
              Прогресс хранится в этом браузере. При повторной регистрации он
              сохранится.
            </p>
            <small>
              {
                "Вопросы тренировочные. Сверяйте их с материалами преподавателя."
              }
            </small>
          </form>
        )}
        {page === "edit" &&
          (editing ? (
            <Editor
              q={question(editing)}
              done={(q) => {
                update({ edits: { ...edits, [editing]: q } });
                edit("");
                tell("Вопрос сохранён");
                window.scrollTo(0, 0);
              }}
            />
          ) : (
            <>
              <h1>Редактор вопросов</h1>
              <p>Изменения сохраняются только на этом устройстве.</p>
              {ids.map((id) => (
                <button
                  key={id}
                  className="row"
                  disabled={run?.ids.includes(id)}
                  onClick={() => {
                    edit(id);
                    tell("");
                    window.scrollTo(0, 0);
                  }}
                >
                  <span>
                    {question(id).text}
                    <small>
                      {run?.ids.includes(id)
                        ? "Завершите текущий тест для изменения"
                        : edits[id]
                          ? "Изменено"
                          : ""}
                    </small>
                  </span>
                  <PenLine />
                </button>
              ))}
            </>
          ))}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
