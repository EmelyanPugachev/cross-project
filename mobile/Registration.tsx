import { checkPasswordRule, offers } from "./content";
import { passwordTasks } from "./interface-content.json";
import { btn, icon, Fields, textBtn, stageList } from "./ui";
import type { Profile } from "./model";
import { View, Text, Pressable } from "react-native";
import { st, blue, green, muted, Field } from "./ui";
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
          <Text style={[st.caption, st.center, { marginBottom: 12 }]}>
            Заявление на доступ к заданиям
          </Text>
          <Fields value={p} change={set} />
          {btn("Подать заявление", next)}
        </>
      )}
      {step === 1 && (
        <>
          <Text style={st.caption}>Приложения к заявлению</Text>
          <View>{docs}</View>
          {btn("Продолжить", next)}
        </>
      )}
      {step === 2 && (
        <>
          <Text style={[st.h2, st.center, { marginVertical: 22 }]}>
            {p.phone}
          </Text>
          {btn("Нет, попробовать ещё раз", () =>
            set({
              ...p,
              phone:
                "+7 " +
                Math.random()
                  .toString()
                  .slice(2, 12)
                  .padEnd(10, "0")
                  .replace(/(\d{3})(\d{3})(\d\d)(\d\d)/, "($1) $2-$3-$4"),
            }),
          )}
          {btn("Подтвердить номер", next, true)}
        </>
      )}
      {step === 3 && (
        <>
          <Text style={[st.h2, st.center]}>
            {months[m - 1]} {String(y).padStart(4, "0")}
          </Text>
          <View style={[st.wrap, { gap: 0 }]}>
            {"ПН ВТ СР ЧТ ПТ СБ ВС".split(" ").map((t) => (
              <Text key={t} style={[st.small, st.center, { width: "14.28%" }]}>
                {t}
              </Text>
            ))}
            {Array.from({ length: (date(m, 1).getDay() + 6) % 7 }, (_, i) => (
              <View key={"empty" + i} style={{ width: "14.28%" }} />
            ))}
            {Array.from({ length: date(m + 1, 0).getDate() }, (_, i) => (
              <Pressable
                key={i}
                style={{
                  width: "14.28%",
                  alignItems: "center",
                  paddingVertical: 11,
                  borderRadius: 9,
                  backgroundColor: d === i + 1 ? blue : "transparent",
                }}
                onPress={() => choose(i + 1)}
              >
                <Text style={[st.body, d === i + 1 && st.white]}>{i + 1}</Text>
              </Pressable>
            ))}
          </View>
          {btn("На месяц вперёд", () => choose(1, 1), true)}
          {btn("Подтвердить дату", next)}
        </>
      )}
      {step === 4 && (
        <>
          <Field label="Пароль" value={pass} onChange={password} />
          <Text style={st.small}>
            Используйте учебный пароль. Он не сохраняется.
          </Text>
          {checks.map((ok, i) => (
            <View key={i} style={st.split}>
              {icon(ok ? "check" : "close", ok ? green : muted)}
              <Text style={[st.fill, st.caption, ok && { color: green }]}>
                {task.labels[i]}
              </Text>
            </View>
          ))}
          {textBtn("Другие требования", refresh)}
          {btn("Согласовать", next, false, !checks.every(Boolean))}
        </>
      )}
      {step === 5 && (
        <>
          <Text style={st.metric}>День 1 из 120</Text>
          {stageList()}
          {btn("Продолжить без согласования", next)}
        </>
      )}
      <Pressable style={st.offer} onPress={() => offer(false)}>
        <Text style={[st.strong, st.white]}>{offers[step][0]}</Text>
        <Text style={[st.caption, st.white]}>{offers[step][1]} ₽ / месяц</Text>
      </Pressable>
      <View style={st.split}>
        {titles.map((t, i) => (
          <View
            key={t}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 3,
              backgroundColor: i <= step ? blue : "#ccd9f4",
            }}
          />
        ))}
      </View>
      <Text style={[st.small, st.center]}>Шаг {step + 1} из 6</Text>
    </>
  );
}
