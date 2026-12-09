import { MazeDialog, useMaze } from "./MazeDialog";
import {
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
  Fragment,
  type ReactNode,
} from "react";
import {
  AppState,
  BackHandler,
  View,
  Pressable,
  Text,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Camera from "expo-image-picker";
import * as Picker from "expo-document-picker";
import {
  st,
  blue,
  green,
  red,
  muted,
  line,
  pale,
  ink,
  DateField,
  Field,
} from "./ui";
import { Editor, PlanForm } from "./Forms";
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
function Screens({ initial }: { initial: Store }) {
  const scroll = useRef<ScrollView>(null),
    offset = useRef(0);
  const [s, set] = useState(initial),
    [route, move] = useState<Route>({
      page: initial.profile ? "home" : "register",
      id: "",
      scroll: 0,
    }),
    [modal, show] = useState<Modal | null>(null);
  const stack = useRef<Route[]>([]),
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
  const maze = useMaze(
    !!modal ||
      ["register", "settings", "document", "add-plan", "edit"].includes(page) ||
      (page === "quiz" && run?.mode === modes[1]),
  );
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
    Keyboard.dismiss();
    if (root) stack.current = [];
    else stack.current.push({ ...route, scroll: offset.current });
    move({ page: to, id: String(arg), scroll: 0 });
    promote(to);
  }
  function back() {
    show(null);
    Keyboard.dismiss();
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

  useLayoutEffect(() => {
    offset.current = route.scroll;
    const handle = requestAnimationFrame(() =>
      scroll.current?.scrollTo({ y: route.scroll, animated: false }),
    );
    return () => cancelAnimationFrame(handle);
  }, [route]);
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (modal) {
        show(null);
        return true;
      }
      if (stack.current.length) {
        back();
        return true;
      }
      if (page === "transcript" || page === "profile") {
        home();
        return true;
      }
      return false;
    });
    return () => h.remove();
  });
  useEffect(() => {
    AsyncStorage.setItem(key, JSON.stringify(s)).catch(() =>
      tell("Не удалось сохранить прогресс. Проверьте свободное место."),
    );
  }, [s]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => tell(""), 3000);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    if (page !== "quiz" || modal || maze.visible) return;
    const t = setInterval(() => {
      if (AppState.currentState === "active")
        set((prev) =>
          prev.run
            ? { ...prev, run: { ...prev.run, seconds: prev.run.seconds + 1 } }
            : prev,
        );
    }, 1000);
    return () => clearInterval(t);
  }, [page, modal, maze.visible]);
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
  function attach(file?: { name: string; size: number }) {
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
  async function pick(camera = false) {
    try {
      if (camera) {
        if (!(await Camera.requestCameraPermissionsAsync()).granted)
          return tell("Нет доступа к камере. Выберите файл.");
        const result = await Camera.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.85,
        });
        if (!result.canceled) {
          const f = result.assets[0];
          attach({ name: f.fileName || "photo.jpg", size: f.fileSize || 0 });
        }
      } else {
        const result = await Picker.getDocumentAsync({
          type: [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/heic",
            "image/heif",
          ],
          copyToCacheDirectory: false,
        });
        if (!result.canceled) {
          const f = result.assets[0];
          attach({ name: f.name, size: f.size || 0 });
        }
      }
    } catch {
      tell("Не удалось открыть камеру или файл. Попробуйте другой способ.");
    }
  }
  function valid(full = false) {
    if (
      !person.name.trim() ||
      !person.group.trim() ||
      !/^\S+@\S+\.\S+$/.test(person.email)
    ) {
      tell("Проверьте имя, группу и электронную почту");
      return false;
    }
    if (full && person.phone.replace(/\D/g, "").length < 10) {
      tell("Проверьте номер телефона");
      return false;
    }
    return true;
  }
  function chips(current: number, statsMode = false) {
    return (
      <View style={st.wrap}>
        {(statsMode
          ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
          : [1, 2, 3, 4, 5, 6, 7, 8]
        ).map((i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: i === current }}
            style={[st.chip, i === current && st.active]}
            onPress={() => {
              if (statsMode) filter(i);
              else {
                patch({ semester: i });
                promote(page);
              }
            }}
          >
            <Text style={[st.link, { fontSize: 15 }]}>
              {statsMode ? i || "Все" : i + " семестр"}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }
  function banner() {
    const text =
        promotionTitles[
          Array.from(keyPage).reduce((n, c) => n + c.charCodeAt(0), 0) %
            promotionTitles.length
        ],
      n = price("banner:" + keyPage);
    return (
      <Pressable style={st.offer} onPress={() => buy(n)}>
        <Text style={[st.strong, st.white]}>{text}</Text>
        <Text style={[st.caption, st.white]}>Зачётка Плюс</Text>
        <Text style={[st.h2, st.white]}>{n} ₽ / месяц</Text>
      </Pressable>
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
        <View style={st.bar}>
          {root ? (
            <View />
          ) : (
            <Pressable onPress={back} style={st.split} hitSlop={10}>
              {icon("back")}
              <Text style={st.link}>Назад</Text>
            </Pressable>
          )}
          {page === "home" && (
            <Pressable
              accessibilityLabel="Уведомления"
              hitSlop={12}
              onPress={() => go("notifications")}
            >
              {icon("bell")}
              {!s.read && (
                <View
                  style={{
                    position: "absolute",
                    right: -2,
                    top: -3,
                    width: 9,
                    height: 9,
                    borderRadius: 6,
                    backgroundColor: blue,
                  }}
                />
              )}
            </Pressable>
          )}
        </View>
        <ScrollView
          key={page + id}
          ref={scroll}
          style={st.fill}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            offset.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={100}
          contentContainerStyle={[
            st.page,
            center && { justifyContent: "center" },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[st.h1, page === "register" && !step && st.center]}
          >
            {heading}
          </Text>
          {children}
          {page !== "register" && banner()}
        </ScrollView>
        {tab && (
          <View style={st.nav}>
            {tabs.map(([name, label, img]) => (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === name }}
                style={[st.tab, tab === name && st.active]}
                onPress={() => go(name, "", true)}
              >
                {icon(img, tab === name ? blue : muted)}
                <Text
                  style={[
                    st.small,
                    { color: tab === name ? blue : muted, fontWeight: "600" },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </>
    );
  }
  function quiz(a: Run) {
    const k = a.ids[a.index],
      item = q(k),
      chosen = a.answers[k],
      reveal = a.mode !== modes[1] && !!chosen;
    function jump(i: number) {
      patch({ run: { ...a, index: i } });
      scroll.current?.scrollTo({ y: 0, animated: false });
      if (i > a.index) promote("quiz", 1);
    }
    return shell(
      a.mode === modes[1] ? "Экзамен" : a.mode,
      <>
        <Text style={st.caption}>{title(a.subject)}</Text>
        <View style={st.split}>
          <Text style={[st.caption, st.fill]}>
            Вопрос {a.index + 1} из {a.ids.length}
          </Text>
          <Text style={st.caption}>{time(a.seconds)}</Text>
        </View>
        {progress(a.index + 1, a.ids.length)}
        <Text style={st.h2}>{item.text}</Text>
        {item.options.map((o, i) => {
          const selected = chosen === o.id,
            highlight = reveal && (o.is_correct || selected),
            color = highlight ? (o.is_correct ? green : red) : blue;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              key={o.id}
              style={[
                st.split,
                st.chip,
                {
                  paddingVertical: 17,
                  backgroundColor: highlight
                    ? o.is_correct
                      ? "#edf9f2"
                      : "#fff2ef"
                    : selected
                      ? pale
                      : "white",
                  borderColor: highlight || selected ? color : line,
                },
              ]}
              disabled={reveal}
              onPress={() =>
                patch({ run: { ...a, answers: { ...a.answers, [k]: o.id } } })
              }
            >
              <Text style={st.small}>{"АБВГ"[i]}</Text>
              <Text style={[st.body, st.fill]}>{o.text}</Text>
              {(highlight || selected) &&
                icon(reveal && !o.is_correct ? "close" : "check", color)}
            </Pressable>
          );
        })}
        {reveal && (
          <View
            style={[
              st.panel,
              {
                borderLeftWidth: 3,
                borderLeftColor: correct(item, chosen) ? green : red,
              },
            ]}
          >
            <Text style={st.strong}>
              {correct(item, chosen) ? "Верно" : "Неверно"}
            </Text>
            <Text style={st.body}>{item.explanation}</Text>
          </View>
        )}
        {a.index === a.ids.length - 1
          ? btn("Получить результат", () => finish(a), false, !chosen)
          : btn("Следующий вопрос", () => jump(a.index + 1), false, !chosen)}
        {a.index > 0 && btn("Предыдущий вопрос", () => jump(a.index - 1), true)}
      </>,
      "home",
    );
  }
  function screen(): ReactNode {
    switch (page) {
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
            offer={(next) => {
              if (!step && !valid()) return;
              Keyboard.dismiss();
              show({
                title: offers[step][0],
                price: price("step" + step, offers[step][1] + 10),
                advance: next ? advance : undefined,
              });
            }}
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
            <View style={st.hero}>
              {icon("cap", "white", 29)}
              <Text style={[st.h2, st.white]}>Подготовка к сессии</Text>
              <Text style={[st.caption, st.white]}>
                {learned()} из {all.length} вопросов освоено
              </Text>
              {progress(learned(), all.length, true)}
            </View>
            <View style={st.split}>
              <View style={st.fill}>
                {btn("План подготовки", () => go("plan"), true)}
              </View>
              <View style={st.fill}>
                {btn("Мои ошибки", () => go("mistakes"), true)}
              </View>
            </View>
            {run && btn("Продолжить начатый тест", () => go("quiz"))}
            <Text style={st.strong}>Дисциплины</Text>
            <TextInput
              style={st.input}
              placeholderTextColor={muted}
              placeholder="Поиск дисциплины"
              value={search}
              onChangeText={find}
              autoCorrect={false}
            />
            {chips(s.semester)}
            <Text style={st.caption}>
              {s.semester} семестр{"\n"}
              {list.length} дисциплин
            </Text>
            <View>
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
                <Text style={st.caption}>
                  Дисциплина не найдена. Попробуйте другое название.
                </Text>
              )}
            </View>
          </>,
          "home",
          true,
        );
      }
      case "subject": {
        const x = subjects.find((x) => x.id === id)!,
          ids = bySubject(id),
          last = s.history.find((r) => r.subject === id);
        return shell(
          x.title,
          <>
            <Text style={st.caption}>
              {x.semester} семестр{"\n"}
              {ids.length} вопросов
            </Text>
            <View style={[st.panel, st.split]}>
              <View style={st.fill}>
                <Text style={st.small}>Освоено</Text>
                <Text style={st.h2}>
                  {learned(ids)} / {ids.length}
                </Text>
              </View>
              <View style={st.fill}>
                <Text style={st.small}>Повторить</Text>
                <Text style={st.h2}>{errors(ids).length}</Text>
              </View>
            </View>
            <View>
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
            </View>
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
                <View style={st.panel} key={k}>
                  <Text style={st.strong}>{item.text}</Text>
                  <Text
                    style={[
                      st.body,
                      { color: correct(item, r.answers[k]) ? ink : red },
                    ]}
                  >
                    Ваш ответ:{" "}
                    {item.options.find((o) => o.id === r.answers[k])?.text}
                  </Text>
                  <Text style={[st.body, { color: green }]}>
                    Правильный ответ:{" "}
                    {item.options.find((o) => o.is_correct)?.text}
                  </Text>
                  <Text style={st.caption}>{item.explanation}</Text>
                </View>
              );
            }),
            "transcript",
          );
        const ok = r.score / r.ids.length >= 0.7;
        return shell(
          "Протокол проверки",
          <>
            <Text style={st.caption}>{title(r.subject)}</Text>
            <View style={[st.panel, { alignItems: "center" }]}>
              {icon(ok ? "check" : "close", ok ? green : red)}
              <Text style={st.metric}>
                {r.score} / {r.ids.length}
              </Text>
              <Text style={[st.strong, { color: ok ? green : red }]}>
                {ok ? "Зачтено" : "Не зачтено"}
              </Text>
              <Text style={[st.caption, st.center]}>
                {percent(r)}%{"\n"}для зачёта нужно 70%
              </Text>
            </View>
            <View style={st.split}>
              {["Верно", "Ошибки", "Время"].map((label, i) => (
                <View style={st.fill} key={label}>
                  <Text style={[st.h2, st.center]}>
                    {[r.score, r.ids.length - r.score, time(r.seconds)][i]}
                  </Text>
                  <Text style={[st.caption, st.center]}>{label}</Text>
                </View>
              ))}
            </View>
            {btn("Работа над ошибками", () => go("mistakes", r.subject))}
            {btn("Разбор всех ответов", () => go("review", id), true)}
            {btn("Вернуться к дисциплинам", home, true)}
          </>,
          "transcript",
        );
      }
      case "mistakes": {
        const wrong = errors(id ? bySubject(id) : all);
        return shell(
          id ? "Работа над ошибками" : "Мои ошибки",
          <>
            <Text style={st.caption}>
              {wrong.length} вопросов для повторения
            </Text>
            {!wrong.length ? (
              <View style={st.panel}>
                <Text style={st.body}>
                  Ошибок пока нет. Здесь появятся вопросы для повторения после
                  теста.
                </Text>
              </View>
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
            <View style={st.panel}>
              <Text style={st.caption}>Общий прогресс</Text>
              <Text style={st.metric}>
                {learned(ids)} / {ids.length}
              </Text>
              {progress(learned(ids), ids.length)}
              <Text style={st.caption}>Освоено вопросов</Text>
              <Text style={st.body}>
                Тестов: {rs.length} Ошибок: {errors(ids).length}
              </Text>
            </View>
            {chips(stats, true)}
            {btn("Работа над ошибками", () => go("mistakes"), true)}
            <Text style={st.h2}>История проверок</Text>
            {rs.length ? (
              rs.map((r) => (
                <Pressable
                  key={r.date}
                  style={st.panel}
                  onPress={() => go("result", r.date)}
                >
                  <Text style={st.strong}>{title(r.subject)}</Text>
                  <View style={st.split}>
                    <Text style={[st.h2, st.fill]}>
                      {r.score} из {r.ids.length}
                    </Text>
                    <Text
                      style={[
                        st.strong,
                        { color: r.score / r.ids.length >= 0.7 ? green : red },
                      ]}
                    >
                      {percent(r)}%
                    </Text>
                  </View>
                  <Text style={st.caption}>{dateText(r.date)}</Text>
                </Pressable>
              ))
            ) : (
              <Text style={st.caption}>
                Пройдите первый тест. Результат появится здесь.
              </Text>
            )}
            <Text style={st.h2}>По дисциплинам</Text>
            <View>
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
            </View>
          </>,
          "transcript",
          true,
        );
      }

      case "profile":
        return shell(
          "Профиль",
          <>
            <View style={st.panel}>
              <View
                style={{
                  alignSelf: "center",
                  padding: 15,
                  backgroundColor: blue,
                  borderRadius: 50,
                }}
              >
                <Text style={[st.h2, st.white]}>
                  {p.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")}
                </Text>
              </View>
              <Text style={[st.h2, st.center]}>{p.name}</Text>
              <Text style={[st.caption, st.center]}>{p.group}</Text>
              {btn(
                "Настройки профиля",
                () => {
                  change(p);
                  go("settings");
                },
                true,
              )}
            </View>
            <View>
              {row(
                "Лабиринт",
                "Управляйте шариком наклоном телефона",
                maze.open,
                "repeat",
              )}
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
            </View>
          </>,
          "profile",
          true,
        );
      case "settings":
        return shell(
          "Настройки профиля",
          <>
            <Fields full value={person} change={change} />
            {btn("Сохранить изменения", () => {
              if (valid(true)) {
                patch({ profile: person });
                back();
                tell("Профиль сохранён");
              }
            })}
          </>,
        );
      case "documents":
        return shell(
          "Пакет документов",
          <>
            <Text style={st.caption}>
              {Object.keys(s.docs).length} из 9 приложений
            </Text>
            <View>{docs()}</View>
          </>,
          "profile",
        );
      case "document": {
        const [name, desc] = documents[step],
          doc = s.docs[name];
        return shell(
          doc ? "Документ прикреплён" : "Прикрепить документ",
          <>
            <Text style={st.caption}>{name}</Text>
            {doc ? (
              <>
                <View style={st.panel}>
                  {icon("check")}
                  <Text style={st.h2}>{doc.name}</Text>
                  <Text style={st.caption}>
                    {(doc.bytes / 1048576).toFixed(2)} МБ
                  </Text>
                </View>
                {btn("Заменить файл", () => pick())}
                {btn("Вернуться к документам", back, true)}
              </>
            ) : (
              <>
                <Text style={st.body}>{desc}</Text>
                {btn("Выбрать файл", () => pick())}
                {btn("Сделать фото", () => pick(true), true)}
                <Text style={[st.caption, st.center]}>
                  PDF, JPG или PNG{"\n"}до 20 МБ
                </Text>
              </>
            )}
            <Text style={st.small}>
              Используйте учебные файлы. В профиле сохраняются только название и
              размер.
            </Text>
          </>,
        );
      }
      case "application":
        return shell(
          "Моё заявление",
          <>
            <View style={st.panel}>
              {icon("clock")}
              <Text style={st.h2}>
                {s.submitted ? "На согласовании" : "Заявление не подано"}
              </Text>
              {s.submitted && (
                <Text style={st.caption}>
                  Подано {dateText(s.submitted)}
                  {"\n"}день {dayNum} из 120
                </Text>
              )}
            </View>
            {row(p.name, p.group + "\n" + p.email)}
            {stageList()}
            {btn("Пакет документов", () => go("documents"), true)}
            {btn("Перейти к подготовке", home)}
          </>,
        );
      case "plan":
        return shell(
          "План подготовки",
          <>
            <Text style={st.caption}>
              {s.plan.filter((x) => !x.done).length} занятий впереди
            </Text>
            {btn("Добавить занятие", () => go("add-plan"))}
            {s.plan.length ? (
              [...s.plan]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((x) => (
                  <View key={x.subject} style={st.panel}>
                    <View style={st.split}>
                      <Switch
                        accessibilityLabel="Занятие завершено"
                        value={x.done}
                        onValueChange={(done) =>
                          patch({
                            plan: s.plan.map((t) =>
                              t === x ? { ...t, done } : t,
                            ),
                          })
                        }
                      />
                      <Text
                        style={[
                          st.strong,
                          st.fill,
                          x.done && { textDecorationLine: "line-through" },
                        ]}
                      >
                        {title(x.subject)}
                      </Text>
                    </View>
                    <Text style={st.caption}>{dateText(x.date)}</Text>
                    <View
                      style={[st.split, { justifyContent: "space-between" }]}
                    >
                      {textBtn("Подготовиться", () => go("subject", x.subject))}
                      {textBtn("Удалить", () =>
                        patch({ plan: s.plan.filter((t) => t !== x) }),
                      )}
                    </View>
                  </View>
                ))
            ) : (
              <Text style={st.caption}>
                Выберите дисциплину и день подготовки.
              </Text>
            )}
          </>,
          "home",
        );
      case "add-plan":
        return shell(
          "Добавить занятие",
          <PlanForm
            semester={s.semester}
            save={(subject, date) => {
              patch({
                plan: [
                  ...s.plan.filter((t) => t.subject !== subject),
                  { subject, date, done: false },
                ],
              });
              back();
              tell("Занятие добавлено");
            }}
          />,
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
              <Text style={st.caption}>Новых событий пока нет.</Text>
            )}
          </>,
        );
      case "subscription":
        return shell(
          "Зачётка Плюс",
          <>
            <View style={st.hero}>
              {icon("star", "white")}
              <Text style={[st.h2, st.white]}>Подготовка без ограничений</Text>
              <Text style={[st.metric, st.white]}>
                {price("details" + offerId)} ₽
                <Text style={[st.body, st.white]}> / месяц</Text>
              </Text>
            </View>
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
            {s.plus ? (
              <>
                <View style={st.panel}>
                  <Text style={st.strong}>Заявление на согласовании</Text>
                  <Text style={st.caption}>Подано {dateText(s.plus)}</Text>
                </View>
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
            <Text style={st.strong}>Зачётка Плюс</Text>
            <Text style={st.h2}>{price("checkout" + offerId)} ₽ / месяц</Text>
            <Text style={st.small}>
              Учебная имитация подписки. Списаний нет.
            </Text>
            {row(
              "Условия подключения",
              "Порядок рассмотрения заявления и предоставления доступа",
              () => go("terms"),
              "file",
            )}
            <View style={st.split}>
              <Switch
                accessibilityLabel="Ознакомлен с условиями подключения"
                value={agreed}
                onValueChange={agree}
              />
              <Text style={[st.body, st.fill]}>
                Ознакомлен с условиями подключения
              </Text>
            </View>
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
            {terms.map((t) => (
              <View key={t.title} style={{ gap: 13 }}>
                <Text style={st.h2}>{t.title}</Text>
                {t.paragraphs.map((v) => (
                  <Text style={st.body} key={v}>
                    {v}
                  </Text>
                ))}
              </View>
            ))}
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
            <View style={st.panel}>
              <Text style={st.h2}>Заявление на согласовании</Text>
              <Text style={st.caption}>Подано {dateText(s.plus!)}</Text>
            </View>
            {stageList([
              "Проверка заявления",
              "Уточнение тарифа",
              "Проверка комплектности сведений",
              "Согласование расчётного периода",
              "Активация доступа",
            ])}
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
          </>,
        );
      case "editor":
        return shell(
          "Редактор вопросов",
          <>
            <Text style={st.caption}>{title(id)}</Text>
            <View>
              {bySubject(id).map((k) =>
                row(
                  q(k).text,
                  q(k).options.find((o) => o.is_correct)!.text,
                  () => go("edit", k),
                  "edit",
                  k,
                ),
              )}
            </View>
          </>,
        );
      case "edit":
        return shell(
          "Редактор вопроса",
          <Editor
            initial={q(id)}
            edited={!!s.edits[id]}
            active={!!run?.ids.includes(id)}
            save={(updated) => {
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
              tell(
                updated ? "Вопрос сохранён" : "Исходный вопрос восстановлен",
              );
            }}
          />,
        );
    }
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={st.screen}
    >
      {screen()}
      {maze.visible && <MazeDialog close={maze.close} />}
      {modal && (
        <Dialog title={modal.title} close={() => show(null)}>
          {modal.restart && run ? (
            <>
              <Text style={st.caption}>{title(run.subject)}</Text>
              {btn("Продолжить начатый", () => go("quiz"))}
              {btn("Начать заново", modal.restart, true)}
            </>
          ) : (
            <>
              {page !== "register" && (
                <Text style={st.caption}>Зачётка Плюс</Text>
              )}
              <Text style={st.metric}>
                {modal.price} ₽ <Text style={st.caption}>/ месяц</Text>
              </Text>
              {btn("Подключить доступ", () => buy(modal.price!))}
              {btn(
                page === "register" ? "Продолжить" : "Продолжить подготовку",
                () => {
                  show(null);
                  modal.advance?.();
                },
                true,
              )}
            </>
          )}
        </Dialog>
      )}
      {!!message && (
        <View pointerEvents="none" style={st.toast}>
          <Text accessibilityLiveRegion="polite" style={[st.white, st.center]}>
            {message}
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
export default function App() {
  const [initial, setInitial] = useState<Store | null>(null),
    [error, setError] = useState(false);
  function boot() {
    setError(false);
    Promise.all([
      AsyncStorage.getItem(key),
      new Promise((resolve) => setTimeout(resolve, 1600)),
    ])
      .then(([data]) => setInitial(load(data)))
      .catch(() => setError(true));
  }
  useEffect(boot, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.screen}>
        <StatusBar barStyle="dark-content" />
        {initial ? (
          <Screens initial={initial} />
        ) : (
          <View
            style={[
              st.fill,
              {
                backgroundColor: pale,
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
              },
            ]}
          >
            <View
              style={{ backgroundColor: blue, padding: 25, borderRadius: 30 }}
            >
              {icon("cap", "white", 66)}
            </View>
            <Text
              style={[st.h1, { color: blue, fontSize: 36, lineHeight: 44 }]}
            >
              Зачётка
            </Text>
            {error && btn("Повторить загрузку данных", boot)}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
