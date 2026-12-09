// Component smoke test with native UI and device services replaced by test doubles.
const { createRequire } = require("node:module"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const mobile = createRequire(
  require("node:path").resolve(__dirname, "mobile/package.json"),
);
const ts = mobile("typescript"),
  React = mobile("react"),
  { create, act } = mobile("react-test-renderer");
global.IS_REACT_ACT_ENVIRONMENT = true;
global.requestAnimationFrame = (f) => setTimeout(() => f(Date.now()), 16);
global.cancelAnimationFrame = clearTimeout;
let stored = null,
  app;
const mock = {
  "react-native": {
    ...Object.fromEntries(
      "Text View ScrollView Pressable TextInput Switch Modal KeyboardAvoidingView StatusBar"
        .split(" ")
        .map((n) => [n, n]),
    ),
    StyleSheet: { create: (x) => x },
    Platform: { OS: "android" },
    AppState: {
      currentState: "active",
      addEventListener: () => ({ remove() {} }),
    },
    useWindowDimensions: () => ({ width: 390, height: 844 }),
    Animated: {
      ValueXY: class {
        constructor(p) {
          Object.assign(this, p);
        }
        setValue(p) {
          Object.assign(this, p);
        }
      },
      multiply: (v, n) => v * n,
      View: "View",
    },
    Keyboard: { dismiss() {}, isVisible: () => false },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
  },
  "react-native-safe-area-context": {
    SafeAreaProvider: "Provider",
    SafeAreaView: "Root",
  },
  "react-native-svg": { SvgXml: "Svg" },
  "@react-native-community/datetimepicker": "DatePicker",
  "expo-image-picker": {},
  "expo-sensors": { DeviceMotion: { isAvailableAsync: async () => false } },
  "expo-document-picker": {
    getDocumentAsync: async () => ({
      canceled: false,
      assets: [{ name: "учебный.pdf", size: 100 }],
    }),
  },
  "@react-native-async-storage/async-storage": {
    getItem: async () => stored,
    setItem: async (k, data) => {
      stored = data;
    },
  },
};
const Module = require("node:module"),
  real = Module._load;
Module._load = function (id, ...args) {
  return mock[id] || real.call(this, id, ...args);
};
for (const ext of [".tsx", ".ts"])
  require.extensions[ext] = (m, path) =>
    m._compile(
      ts.transpileModule(fs.readFileSync(path, "utf8"), {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      }).outputText,
      path,
    );
const App = mobile("./App.tsx").default,
  { bank, subjects, correct } = mobile("./model.ts"),
  { checkPasswordRule } = mobile("./content.ts"),
  { passwordTasks } = mobile("./interface-content.json");
const data = () => JSON.parse(stored);
const content = (n) =>
  typeof n === "string" ? n : n.children.map(content).join("");
const buttons = () => app.root.findAllByType("Pressable").reverse();
const find = (label) =>
  buttons().find(
    (n) => n.props.accessibilityLabel === label || content(n) === label,
  ) || buttons().find((n) => content(n).startsWith(label));
async function press(label) {
  const target = find(label);
  assert(
    target && !target.props.disabled,
    "No enabled button " +
      label +
      " on " +
      buttons().map(content).join(" | ").slice(0, 300),
  );
  await act(async () => target.props.onPress());
  const promo = find("Продолжить подготовку");
  if (promo) await act(async () => promo.props.onPress());
  const bad = app.root.findAll(
    (n) =>
      typeof n.type === "string" &&
      n.type !== "Text" &&
      n.children.some((c) => typeof c === "string"),
  );
  assert.equal(bad.length, 0, "Raw text outside Text");
}
async function mount() {
  if (app) await act(async () => app.unmount());
  await act(async () => {
    app = create(React.createElement(App));
  });
  await act(async () => new Promise((r) => setTimeout(r, 1720)));
  await press("Заново");
  await press("Позже");
}
async function fill(label, value) {
  const el = app.root
    .findAllByType("TextInput")
    .find((n) => n.props.accessibilityLabel === label);
  await act(async () => el.props.onChangeText(value));
}
async function next(label) {
  await press(label);
  await press("Продолжить");
}
async function test(good) {
  const run = data().run;
  for (let i = run.index; i < run.ids.length; i++) {
    const q = bank[run.ids[i]],
      choice = q.options.find((o) => o.is_correct === good);
    await press("АБВГ"[q.options.indexOf(choice)] + choice.text);
    if (run.mode === "Проверка знаний")
      assert(!content(app.root).includes(q.explanation));
    else assert(content(app.root).includes(q.explanation));
    await press(
      i === run.ids.length - 1 ? "Получить результат" : "Следующий вопрос",
    );
  }
}
async function testMazeLifecycle() {
  const { MazeDialog, useMaze } = mobile("./MazeDialog.tsx");
  const rn = mock["react-native"],
    motion = mock["expo-sensors"].DeviceMotion;
  const saved = {
    now: Date.now,
    interval: global.setInterval,
    clear: global.clearInterval,
    app: rn.AppState,
    keyboard: rn.Keyboard,
    sensor: { ...motion },
  };
  let tree,
    clock = 1000,
    tick,
    state,
    maze,
    typing = false,
    listener,
    removed = 0;
  function Harness({ blocked }) {
    maze = useMaze(blocked);
    return null;
  }
  const view = (blocked) => React.createElement(Harness, { blocked });
  try {
    rn.AppState = {
      currentState: "active",
      addEventListener: (_, f) => {
        state = f;
        return {
          remove() {
            state = null;
          },
        };
      },
    };
    rn.Keyboard = { isVisible: () => typing };
    Date.now = () => clock;
    global.setInterval = (f) => {
      tick = f;
      return 123;
    };
    global.clearInterval = () => {
      tick = null;
    };
    await act(async () => {
      tree = create(view(false));
    });
    assert(maze.visible);
    await act(async () => maze.close());
    state("background");
    clock += 200000;
    state("active");
    await act(async () => tick());
    assert(!maze.visible, "background time should not count");
    await act(async () => tree.update(view(true)));
    clock += 151000;
    await act(async () => tick());
    assert(!maze.visible, "blocked screen should defer popup");
    typing = true;
    await act(async () => tree.update(view(false)));
    await act(async () => tick());
    assert(!maze.visible, "keyboard should defer popup");
    typing = false;
    await act(async () => tick());
    assert(maze.visible);
    await act(async () => tree.unmount());
    assert(!tick && !state);
    Object.assign(motion, {
      isAvailableAsync: async () => true,
      requestPermissionsAsync: async () => ({ granted: true }),
      setUpdateInterval: (ms) => assert.equal(ms, 16),
      addListener: (f) => {
        listener = f;
        return {
          remove() {
            listener = null;
            removed++;
          },
        };
      },
    });
    await act(async () => {
      tree = create(React.createElement(MazeDialog, { close() {} }));
    });
    assert(listener);
    listener({ rotation: { beta: 0, gamma: 0 }, orientation: 0 });
    listener({ rotation: { beta: 0.2, gamma: 0.1 }, orientation: 0 });
    await act(async () => state("background"));
    assert.equal(removed, 1);
    assert(!listener);
    await act(async () => state("active"));
    assert(listener);
    await act(async () => tree.unmount());
    assert.equal(removed, 2);
    motion.requestPermissionsAsync = async () => ({ granted: false });
    await act(async () => {
      tree = create(React.createElement(MazeDialog, { close() {} }));
    });
    assert(!listener);
    assert(
      tree.root
        .findAllByType("Text")
        .some((n) => content(n).includes("Ведите пальцем")),
    );
    const board = tree.root.findByProps({
      accessibilityLabel:
        "Лабиринт. Проведите шарик к зелёной цели наклоном или пальцем",
    });
    await act(async () =>
      board.props.onResponderGrant({
        nativeEvent: { locationX: 100, locationY: 110 },
      }),
    );
    assert.equal(tree.root.findByType("ScrollView").props.scrollEnabled, false);
    await act(async () => board.props.onResponderRelease());
    assert.equal(tree.root.findByType("ScrollView").props.scrollEnabled, true);
    console.log(
      "PASS popup schedule, app state, motion subscription, denied permission and touch control",
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
    Date.now = saved.now;
    global.setInterval = saved.interval;
    global.clearInterval = saved.clear;
    rn.AppState = saved.app;
    rn.Keyboard = saved.keyboard;
    mock["expo-sensors"].DeviceMotion = saved.sensor;
    Object.keys(motion).forEach((k) => delete motion[k]);
    Object.assign(motion, saved.sensor);
  }
}

(async () => {
  await testMazeLifecycle();
  assert.equal(Object.keys(bank).length, 1088);
  for (const q of Object.values(bank)) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((o) => correct(q, o.id)).length, 1);
    assert(subjects.some((x) => x.id === q.subject_id));
  }
  assert(
    passwordTasks.every((t) =>
      t.rules.every((r) => checkPasswordRule(r, t.example)),
    ),
  );
  await mount();
  await next("Подать заявление");
  await press("Паспорт");
  await press("Выбрать файл");
  assert.equal(data().docs["Паспорт"].bytes, 100);
  await press("Вернуться к документам");
  await next("Продолжить");
  await next("Подтвердить номер");
  await press("На месяц вперёд");
  await next("Подтвердить дату");
  await press("Другие требования");
  await fill("Пароль", passwordTasks[data().last].example);
  await next("Согласовать");
  await next("Продолжить без согласования");
  await press("План подготовки");
  await press("Добавить занятие");
  await press("Сохранить занятие");
  assert.equal(data().plan.length, 1);
  await press("Предметы");
  await press("7 семестр");
  await press("Технологии кроссплатформенной разработки");
  await press("Подготовка");
  const item = bank[data().run.ids[0]];
  await press("А" + item.options[0].text);
  await press("Следующий вопрос");
  await mount();
  await press("Продолжить начатый тест");
  assert.equal(data().run.index, 1);
  await test(false);
  await press("Разбор всех ответов");
  await press("Ведомость");
  await press("7");
  await press("Работа над ошибками");
  await press("Технологии кроссплатформенной разработки");
  await press("Повторить вопросы");
  await test(true);
  await press("Вернуться к дисциплинам");
  await press("8 семестр");
  await press("Выполнение и защита выпускной квалификационной работы");
  await press("Экзамен");
  await test(true);
  assert.equal(data().history[0].score, 3);
  await press("Профиль");
  await press("Лабиринт");
  await press("Позже");
  await press("Уведомления");
  await press("Прочитать все");
  assert(data().read);
  await press("Назад");
  await press("Пакет документов");
  await press("Удалить приложение");
  assert.deepEqual(data().docs, {});
  await press("Предметы");
  await press("Выполнение и защита выпускной квалификационной работы");
  await press("Редактор вопросов");
  const q = bank[data().history[0].ids[0]];
  await press(q.text);
  await fill("Вопрос", "Проверка редактора");
  await press("Сохранить вопрос");
  await press("Проверка редактора");
  await press("Восстановить исходный вопрос");
  assert.deepEqual(data().edits, {});
  stored = null;
  await mount();
  await press("Регистрация без согласований");
  await press("Подключить доступ");
  await press("Оформить подписку");
  assert(find("Передать на согласование").props.disabled);
  await press("Условия подключения");
  await press("Ознакомлен с условиями");
  await press("Передать на согласование");
  await press("Вернуться к подготовке");
  assert(data().plus && data().profile);
  console.log(
    "PASS registration, simulated subscription, plan, attachments, practice, exam, resume, review, mistakes, editor, notifications and all 1088 questions",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (app) await act(async () => app.unmount());
  });
