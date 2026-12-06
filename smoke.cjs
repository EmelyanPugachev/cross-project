const { chromium } = require("playwright-core"),
  assert = require("assert"),
  d = require("./seed.json");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    assert(
      d.questions.length === 1088 &&
        d.questions.every(
          (q) =>
            q.options.length === 4 &&
            q.options.filter((o) => o.is_correct).length === 1 &&
            d.subjects.some((s) => s.id === q.subject_id),
        ),
    );
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(2400);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    const click = (t) => p.getByText(t, { exact: true }).first().click(),
      shot = (path) => p.screenshot({ path: path + ".png" }),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("zachetka.react.v1")));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("dist/Zachetka.html"),
      ).href,
    );
    await p.waitForTimeout(200);
    await shot("start");
    await click("Подать заявление");
    await click("Продолжить");
    await click("Паспорт");
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles({
        name: "demo.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("demo"),
      });
    await click("Продолжить");
    await click("Нет, попробовать ещё раз");
    await click("Подтвердить номер");
    await click("15");
    await click("Подтвердить дату");
    await p.locator(".sheet input").fill("Сессия?2026!!!");
    await click("Согласовать");
    await click("Проверить статус");
    await click("Перейти к дисциплинам");
    await shot("subjects");
    await p.setViewportSize({ width: 375, height: 800 });
    await click("7 семестр");
    await click("Технологии кроссплатформенной разработки");
    await p.locator(".row").first().click();
    await p.locator(".option").first().click();
    await shot("test");
    await click("Следующий вопрос");
    await p.reload();
    await p.locator(".resume").click();
    assert.equal((await state()).run.index, 1);
    async function answer(allGood) {
      let a = (await state()).run;
      for (let i = a.index; i < a.ids.length; i++) {
        let q = d.questions.find((q) => q.id === a.ids[i]);
        await p
          .locator(".option")
          .nth(q.options.findIndex((o) => o.is_correct === allGood))
          .click();
        if (a.mode === "Проверка знаний")
          assert.equal(await p.locator(".explain").count(), 0);
        await p.locator(".actions .primary").click();
      }
    }
    await answer(false);
    await click("Разбор всех ответов");
    await click("Назад");
    await p.locator(".outline").first().click();
    await answer(true);
    await click("Вернуться к дисциплинам");
    await p.locator("[type=search]").fill("Базы данных");
    await click("Базы данных");
    await p.locator(".row").nth(1).click();
    await answer(true);
    await shot("result");
    await click("Ведомость");
    await p.locator(".row").first().click();
    await click("Разбор всех ответов");
    assert.equal(
      await p.locator("article").count(),
      (await state()).history[0].ids.length,
    );
    await click("Профиль");
    await click("Вернуться к регистрации");
    await shot("mobile");
    await p.locator(".promo").click();
    await click("Оформить подписку");
    await click("Передать на согласование");
    await click("Перейти к дисциплинам");
    await p.reload();
    assert((await state()).profile.subscription);
    assert.equal((await state()).history.length, 3);
    await p.locator("[type=search]").fill("Базы данных");
    await click("Базы данных");
    await click("Редактор вопросов");
    await p.locator(".row").first().click();
    await p.locator("textarea").first().fill("Новый текст вопроса");
    await click("Сохранить вопрос");
    await p.reload();
    assert.equal(
      Object.values((await state()).edits)[0].text,
      "Новый текст вопроса",
    );
    assert.equal(errors.length, 0);
    console.log(
      "PASS",
      d.questions.length,
      (await state()).history.map((h) => h.score),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
