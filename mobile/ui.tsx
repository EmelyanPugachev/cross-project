import React, { useState, type ReactNode } from "react";
import {
  Text,
  View,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
} from "react-native";
import { SvgXml } from "react-native-svg";
import DateTimePicker from "@react-native-community/datetimepicker";
import icons from "./icons.json";
import { stages } from "./content";
import { day, dateText, type Profile } from "./model";
export const blue = "#075bea",
  ink = "#10213b",
  muted = "#40516d",
  line = "#cbd9ee",
  green = "#107140",
  red = "#bd251d",
  pale = "#edf3ff";
export const st = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: "white" },
  page: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 38,
    gap: 15,
    width: "100%",
    maxWidth: 650,
    alignSelf: "center",
    flexGrow: 1,
  },
  bar: {
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: "#f1f4f9",
  },
  btn: {
    borderRadius: 11,
    minHeight: 54,
    paddingHorizontal: 12,
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: blue,
  },
  secondary: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#b9ccea",
  },
  label: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
    color: "white",
    textAlign: "center",
  },
  body: { fontSize: 17, lineHeight: 25, color: ink },
  caption: { fontSize: 16, lineHeight: 24, color: muted },
  small: { fontSize: 14, lineHeight: 21, color: muted },
  strong: { fontSize: 18, lineHeight: 25, color: ink, fontWeight: "600" },
  h1: {
    color: ink,
    fontSize: 30,
    lineHeight: 37,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  h2: { fontSize: 23, lineHeight: 30, fontWeight: "700", color: ink },
  metric: { fontSize: 32, lineHeight: 41, fontWeight: "800", color: blue },
  center: { textAlign: "center" },
  white: { color: "white" },
  link: { color: blue, fontWeight: "600", fontSize: 16, lineHeight: 22 },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderColor: line,
  },
  split: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", gap: 7, flexWrap: "wrap" },
  panel: {
    padding: 19,
    borderRadius: 15,
    gap: 10,
    backgroundColor: pale,
    borderColor: "#d5e2fb",
    borderWidth: 1,
  },
  hero: { padding: 23, borderRadius: 18, backgroundColor: blue, gap: 13 },
  input: {
    fontSize: 17,
    color: ink,
    lineHeight: 24,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 54,
    backgroundColor: "#fbfdff",
    borderColor: "#b9ccea",
    borderWidth: 1,
  },
  chip: {
    borderWidth: 1,
    borderColor: line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  active: { backgroundColor: "#dceaff", borderColor: "#84b1f8" },
  nav: {
    flexDirection: "row",
    padding: 8,
    borderTopWidth: 1,
    borderColor: line,
    gap: 4,
  },
  tab: {
    flex: 1,
    gap: 4,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 12,
  },
  offer: {
    backgroundColor: blue,
    padding: 20,
    borderRadius: 12,
    gap: 5,
    marginTop: 10,
  },
  track: {
    height: 7,
    borderRadius: 10,
    backgroundColor: "#c8dcff",
    overflow: "hidden",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "#10213b70",
  },
  sheet: {
    backgroundColor: "white",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    maxHeight: "90%",
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  toast: {
    position: "absolute",
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: ink,
    padding: 14,
    borderRadius: 14,
  },
});
export const icon = (id: keyof typeof icons, color = blue, size = 23) => (
  <SvgXml
    width={size}
    height={size}
    xml={
      '<svg viewBox="0 0 24 24" fill="none" stroke="' +
      color +
      '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
      icons[id] +
      "</svg>"
    }
  />
);
export function btn(
  label: string,
  click: () => void,
  secondary = false,
  disabled = false,
) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={click}
      style={({ pressed }) => [
        st.btn,
        secondary && st.secondary,
        { opacity: disabled ? 0.42 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[st.label, secondary && { color: blue }]}>{label}</Text>
    </Pressable>
  );
}
export const textBtn = (label: string, click: () => void) => (
  <Pressable
    accessibilityRole="button"
    hitSlop={6}
    onPress={click}
    style={{ paddingVertical: 9 }}
  >
    <Text style={st.link}>{label}</Text>
  </Pressable>
);
export function row(
  name: string,
  subtitle = "",
  click?: () => void,
  symbol: keyof typeof icons = "arrow",
  key = name,
) {
  return (
    <Pressable
      key={key}
      disabled={!click}
      accessibilityRole={click ? "button" : undefined}
      style={({ pressed }) => [st.row, pressed && { backgroundColor: pale }]}
      onPress={click}
    >
      {symbol !== "arrow" && icon(symbol)}
      <View style={[st.fill, { gap: 5 }]}>
        <Text style={st.strong}>{name}</Text>
        {!!subtitle && <Text style={st.caption}>{subtitle}</Text>}
      </View>
      {click && icon("arrow")}
    </Pressable>
  );
}
export function progress(done: number, total: number, light = false) {
  return (
    <View style={[st.track, light && { backgroundColor: "#4583f5" }]}>
      <View
        style={{
          height: 7,
          width: ((100 * done) / (total || 1) + "%") as `${number}%`,
          backgroundColor: light ? "white" : blue,
        }}
      />
    </View>
  );
}
export const stageList = (items = stages) => (
  <View>
    {items.map((label, i) => (
      <View key={label} style={[st.split, { paddingVertical: 14 }]}>
        <View
          style={{
            backgroundColor: i === 0 ? green : i === 1 ? blue : line,
            width: 9,
            height: 9,
            borderRadius: 5,
          }}
        />
        <Text style={[st.caption, st.fill]}>{label}</Text>
      </View>
    ))}
  </View>
);
export function Field({
  label,
  value,
  onChange,
  multi = false,
  kind = "default",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multi?: boolean;
  kind?: "default" | "email-address" | "phone-pad";
}) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={st.strong}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[st.input, multi && { minHeight: 94, textAlignVertical: "top" }]}
        keyboardType={kind}
        autoCapitalize="none"
        autoCorrect={false}
        multiline={multi}
        value={value}
        onChangeText={onChange}
      />
    </View>
  );
}
export function DateField({
  value,
  change,
  future = false,
}: {
  value: string;
  change: (v: string) => void;
  future?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const date = new Date(value + "T12:00:00");
  const min = new Date();
  min.setHours(0, 0, 0, 0);
  return (
    <View style={{ gap: 7 }}>
      <Text style={st.strong}>
        {future ? "День подготовки" : "Дата рождения"}
      </Text>
      <Pressable style={st.input} onPress={() => setOpen(!open)}>
        <Text style={st.body}>{dateText(value)}</Text>
      </Pressable>
      {open && (
        <DateTimePicker
          themeVariant="light"
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          value={date.getFullYear() < 1900 ? new Date(2005, 0, 1) : date}
          minimumDate={future ? min : new Date(1900, 0, 1)}
          maximumDate={future ? undefined : new Date()}
          onChange={(e, d) => {
            if (Platform.OS === "android") setOpen(false);
            if (d && e.type === "set") change(day(d));
          }}
        />
      )}
    </View>
  );
}
export function Fields({
  value,
  change,
  full = false,
}: {
  value: Profile;
  change: (v: Profile) => void;
  full?: boolean;
}) {
  return (
    <>
      {(["name", "group", "email", "phone"] as const)
        .slice(0, full ? 4 : 3)
        .map((k, i) => (
          <Field
            key={k}
            label={
              [
                "Как к вам обращаться",
                "Группа",
                "Электронная почта",
                "Номер телефона",
              ][i]
            }
            value={value[k]}
            kind={i === 2 ? "email-address" : i === 3 ? "phone-pad" : "default"}
            onChange={(v) => change({ ...value, [k]: v })}
          />
        ))}
      {full && (
        <DateField
          value={value.date}
          change={(date) => change({ ...value, date })}
        />
      )}
    </>
  );
}
export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        style={st.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Закрыть"
        />
        <View style={st.sheet}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 24, paddingBottom: 45, gap: 16 }}
          >
            <Pressable
              accessibilityLabel="Закрыть"
              style={[
                st.chip,
                { alignSelf: "flex-end", backgroundColor: pale },
              ]}
              onPress={close}
            >
              {icon("close")}
            </Pressable>
            <Text style={st.h2}>{title}</Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
