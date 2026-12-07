const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  seed = require("./seed.json"),
  ui = require("./interface-content.json");
const url = require("node:url").pathToFileURL(
  require("node:path").resolve("dist/Zachetka.html"),
).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(3500);
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("zachetka.react.v1")));
  const click = async (t) => {
    await p.getByText(t, { exact: true }).first().click();
    await dismiss();
  };
  async function dismiss() {
    const b = p.getByText("Продолжить подготовку", { exact: true });
    if (await b.count()) await b.click();
  }
  const next = async (t) => {
    await click(t);
    await p.locator(".sheet .secondary").click();
  };
  const snap = (path) => p.screenshot({ path: path + ".png" });
  try {
    assert.equal(seed.questions.length, 1088);
    assert(
      seed.questions.every(
        (q) =>
          q.options.length === 4 &&
          q.options.filter((o) => o.is_correct).length === 1,
      ),
    );
    await p.goto(url);
    await p.waitForSelector("#registration-form");
    await snap("start");
    await next("Подать заявление");
    await click("Паспорт");
    await p
      .locator("#document-file")
      .setInputFiles({
        name: "demo.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("demo"),
      });
    await click("Вернуться к документам");
    await next("Продолжить");
    await next("Подтвердить номер");
    await click("На месяц вперёд");
    await next("Подтвердить дату");
    const prev = (await state()).last;
    await click("Другие требования");
    const n = (await state()).last;
    assert.notEqual(n, prev);
    await p.locator("[name=password]").fill(ui.passwordTasks[n].example);
    await next("Согласовать");
    await next("Продолжить без согласования");
    await snap("subjects");
    await click("План подготовки");
    await click("Добавить занятие");
    await click("Сохранить занятие");
    await p.locator(".plan-item input").check();
    assert((await state()).plan[0].done);
    await click("Предметы");
    await click("7 семестр");
    await click("Технологии кроссплатформенной разработки");
    await click("Подготовка");
    async function answer(good) {
      const a = (await state()).run;
      for (let i = a.index; i < a.ids.length; i++) {
        const item = seed.questions.find((q) => q.id === a.ids[i]);
        await p
          .locator(".option")
          .nth(item.options.findIndex((o) => o.is_correct === good))
          .click();
        if (a.mode === "Проверка знаний")
          assert.equal(await p.locator(".feedback").count(), 0);
        await click(
          i === a.ids.length - 1 ? "Получить результат" : "Следующий вопрос",
        );
      }
    }
    await p.locator(".option").first().click();
    await snap("test");
    await click("Следующий вопрос");
    await p.reload();
    await click("Продолжить начатый тест");
    assert.equal((await state()).run.index, 1);
    await answer(false);
    await click("Разбор всех ответов");
    assert.equal(await p.locator(".review-item").count(), 25);
    await click("Ведомость");
    await click("7");
    await click("Работа над ошибками");
    await click("Технологии кроссплатформенной разработки");
    await click("Повторить вопросы");
    await answer(true);
    await click("Вернуться к дисциплинам");
    await click("8 семестр");
    await click("Выполнение и защита выпускной квалификационной работы");
    await click("Экзамен");
    await answer(true);
    await snap("result");
    await click("Профиль");
    await click("Уведомления");
    await click("Прочитать все");
    assert((await state()).read);
    await click("Назад");
    await click("Пакет документов");
    await click("Удалить приложение");
    assert.deepEqual((await state()).docs, {});
    await click("Предметы");
    await click("Выполнение и защита выпускной квалификационной работы");
    await click("Редактор вопросов");
    await p.locator(".row").first().click();
    await dismiss();
    await p.locator("[name=text]").fill("Проверка редактора");
    await click("Сохранить вопрос");
    await click("Проверка редактора");
    await click("Восстановить исходный вопрос");
    const data = await state();
    assert.deepEqual(data.edits, {});
    assert.equal(data.history.length, 3);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.locator(".offer").first().click();
    await click("Подключить доступ");
    await click("Оформить подписку");
    assert(
      await p
        .getByText("Передать на согласование", { exact: true })
        .isDisabled(),
    );
    await click("Условия подключения");
    assert.equal(await p.locator(".terms-document section").count(), 16);
    await click("Ознакомлен с условиями");
    await click("Передать на согласование");
    await click("Вернуться к подготовке");
    await p.reload();
    await p.waitForSelector("#subject-list");
    assert((await state()).plus);
    const { profile, history, semester } = data;
    await p.evaluate(
      (old) => localStorage.setItem("zachetka.react.v1", JSON.stringify(old)),
      {
        profile,
        history,
        semester,
        edits: {},
        run: { ...history[0], index: 1 },
      },
    );
    await p.reload();
    await click("Продолжить начатый тест");
    assert.equal((await state()).history.length, 3);
    assert.equal((await state()).run.index, 1);
    assert(Object.keys((await state()).answers).length >= 25);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: registration, plan, practice, exam, errors, notifications, editor, Plus and v1 migration",
    );
  } catch (e) {
    console.error((await p.locator("body").innerText()).slice(0, 450));
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
