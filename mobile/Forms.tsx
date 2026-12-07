import { useState } from "react";
import { View, Text, Pressable, Alert } from "react-native";
import { type Question, subjects, title, day } from "./model";
import { Field, DateField, Dialog, st, row, btn, blue, red } from "./ui";
export function PlanForm({
  semester,
  save,
}: {
  semester: number;
  save: (subject: string, date: string) => void;
}) {
  const [subject, select] = useState(
      subjects.find((x) => x.semester === semester)!.id,
    ),
    [date, setDate] = useState(day()),
    [open, show] = useState(false),
    [search, find] = useState("");
  return (
    <>
      <Text style={st.strong}>Дисциплина</Text>
      <Pressable style={st.input} onPress={() => show(true)}>
        <Text style={st.body}>{title(subject)}</Text>
      </Pressable>
      {open && (
        <Dialog title="Дисциплина" close={() => show(false)}>
          <Field label="Поиск" value={search} onChange={find} />
          <View>
            {subjects
              .filter((x) =>
                x.title.toLowerCase().includes(search.toLowerCase()),
              )
              .map((x) =>
                row(
                  x.title,
                  x.semester + " семестр",
                  () => {
                    select(x.id);
                    show(false);
                  },
                  x.id === subject ? "check" : "arrow",
                  x.id,
                ),
              )}
          </View>
        </Dialog>
      )}
      <DateField value={date} change={setDate} future />
      {btn("Сохранить занятие", () => save(subject, date), false, date < day())}
    </>
  );
}
export function Editor({
  initial,
  save,
  edited,
  active,
}: {
  initial: Question;
  save: (value?: Question) => void;
  edited: boolean;
  active: boolean;
}) {
  const [item, set] = useState(initial);
  function apply(value?: Question) {
    if (active)
      Alert.alert(
        "Есть начатый тест",
        "Изменение вопроса сбросит начатый тест.",
        [
          { text: "Отмена", style: "cancel" },
          { text: "Продолжить", onPress: () => save(value) },
        ],
      );
    else save(value);
  }
  return (
    <>
      <Field
        label="Вопрос"
        multi
        value={item.text}
        onChange={(text) => set({ ...item, text })}
      />
      {item.options.map((o, i) => (
        <Field
          key={o.id}
          multi
          label={"Вариант " + "АБВГ"[i]}
          value={o.text}
          onChange={(text) =>
            set({
              ...item,
              options: item.options.map((a) =>
                a.id === o.id ? { ...a, text } : a,
              ),
            })
          }
        />
      ))}
      <Text style={st.strong}>Правильный ответ</Text>
      <View style={st.split}>
        {item.options.map((o, i) => (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: o.is_correct }}
            style={[st.chip, st.fill, o.is_correct && st.active]}
            onPress={() =>
              set({
                ...item,
                options: item.options.map((a) => ({
                  ...a,
                  is_correct: a.id === o.id,
                })),
              })
            }
          >
            <Text style={st.link}>{"АБВГ"[i]}</Text>
          </Pressable>
        ))}
      </View>
      <Field
        multi
        label="Пояснение"
        value={item.explanation}
        onChange={(explanation) => set({ ...item, explanation })}
      />
      {btn(
        "Сохранить вопрос",
        () => apply(item),
        false,
        ![
          item.text,
          item.explanation,
          ...item.options.map((o) => o.text),
        ].every((t) => t.trim()),
      )}
      {edited && btn("Восстановить исходный вопрос", () => apply(), true)}
    </>
  );
}
