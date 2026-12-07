import { type ReactNode, useEffect, useRef } from "react";
import icons from "./icons.json";
import type { Profile } from "./model";
import { stages } from "./content";
export type SymbolName = keyof typeof icons;
export const icon = (id: SymbolName) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden
    dangerouslySetInnerHTML={{ __html: icons[id] }}
  />
);
export function btn(
  label: string,
  click?: () => void,
  secondary = false,
  disabled = false,
) {
  return (
    <button
      type={click ? "button" : "submit"}
      className={"button " + (secondary ? "secondary" : "")}
      onClick={click}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
export const textBtn = (label: string, click: () => void) => (
  <button type="button" className="text-button" onClick={click}>
    {label}
  </button>
);
export function row(
  title: string,
  subtitle = "",
  click?: () => void,
  symbol: SymbolName = "arrow",
  key = title,
) {
  const Tag = click ? "button" : "div";
  return (
    <Tag className="row" onClick={click} key={key}>
      {symbol !== "arrow" && icon(symbol)}
      <div>
        <strong>{title}</strong>
        {subtitle && <span className="caption">{subtitle}</span>}
      </div>
      {click && <span className="end">{icon("arrow")}</span>}
    </Tag>
  );
}
export const stageList = (items = stages) => (
  <div>
    {items.map((t) => (
      <div key={t} className="stage">
        <i />
        {t}
      </div>
    ))}
  </div>
);
export const progress = (done: number, total: number) => (
  <div className="progress">
    <i style={{ width: (100 * done) / (total || 1) + "%" }} />
  </div>
);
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
      {(["name", "group", "email", "phone", "date"] as const)
        .slice(0, full ? 5 : 3)
        .map((k, i) => (
          <label className="field" key={k}>
            <span>
              {
                [
                  "Как к вам обращаться",
                  "Группа",
                  "Электронная почта",
                  "Номер телефона",
                  "Дата рождения",
                ][i]
              }
            </span>
            <input
              name={k}
              type={["text", "text", "email", "tel", "date"][i]}
              required
              max={
                k === "date"
                  ? new Date().toLocaleDateString("sv-SE")
                  : undefined
              }
              pattern={i < 2 ? ".*\\S.*" : undefined}
              value={value[k]}
              onChange={(e) => change({ ...value, [k]: e.target.value })}
            />
          </label>
        ))}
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
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("button")?.focus();
    return () => {
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        ref={ref}
        className="sheet"
        role="dialog"
        aria-modal
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          if (e.key === "Tab") {
            const list = e.currentTarget.querySelectorAll("button");
            const first = list[0],
              last = list[list.length - 1];
            if (e.shiftKey && e.target === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && e.target === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <button className="close" aria-label="Закрыть" onClick={close}>
          {icon("close")}
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  );
}
