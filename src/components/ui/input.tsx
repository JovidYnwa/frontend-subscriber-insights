"use client";

import * as React from "react";
import { IconEye, IconEyeClosed, IconX } from "@/components/ui/tcell-icons";

/*
 * Input — поле ввода Tcell из частей. Field связывает подпись, поле и подсказку через контекст:
 * id, aria-describedby, aria-invalid и disabled проставляются сами.
 *
 *   <Field status="error">
 *     <FieldLabel>Номер договора</FieldLabel>
 *     <FieldControl>
 *       <Input value={v} onChange={…} />
 *       <FieldButton aria-label="Очистить" onClick={clear}><IconX /></FieldButton>
 *     </FieldControl>
 *     <FieldHelp>Номер договора состоит из 8 цифр</FieldHelp>
 *   </Field>
 *
 * Поле без подписи — просто <FieldControl><Input aria-label="Поиск" /></FieldControl>.
 */

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type Status = "error" | "warning";
type FieldCtx = { id?: string; helpId?: string; status?: Status; disabled?: boolean; readOnly?: boolean };
const FieldContext = React.createContext<FieldCtx>({});

export type FieldProps = React.ComponentProps<"div"> & {
  /** Ошибка или предупреждение: красит рамку и подсказку. */
  status?: Status;
  disabled?: boolean;
  readOnly?: boolean;
};

export function Field({ status, disabled, readOnly, className, ...props }: FieldProps) {
  const id = React.useId();
  return (
    <FieldContext.Provider value={{ id, helpId: `${id}-help`, status, disabled, readOnly }}>
      <div
        data-slot="field"
        className={cx("field", status, disabled && "disabled", readOnly && "readonly", className)}
        {...props}
      />
    </FieldContext.Provider>
  );
}

export function FieldLabel({ className, ...props }: React.ComponentProps<"label">) {
  const { id } = React.useContext(FieldContext);
  return <label data-slot="field-label" htmlFor={id} className={cx("field-label", className)} {...props} />;
}

export type FieldControlProps = React.ComponentProps<"div"> & {
  /** lg — 52 (по умолчанию), md — 44, sm — 36. */
  size?: "lg" | "md" | "sm";
  /** Для Textarea: высота по содержимому. */
  multiline?: boolean;
};

/** Рамка поля: в ней Input или Textarea и, при необходимости, иконки, суффикс и кнопки. */
export function FieldControl({ size = "lg", multiline, className, ...props }: FieldControlProps) {
  return <div data-slot="field-control" className={cx("field-box", size !== "lg" && size, multiline && "ta", className)} {...props} />;
}

function useFieldProps<T extends { id?: string; disabled?: boolean; readOnly?: boolean }>(props: T) {
  const ctx = React.useContext(FieldContext);
  return {
    id: props.id ?? ctx.id,
    "aria-describedby": ctx.helpId,
    "aria-invalid": ctx.status === "error" || undefined,
    disabled: props.disabled ?? ctx.disabled,
    readOnly: props.readOnly ?? ctx.readOnly,
  };
}

export function Input(props: React.ComponentProps<"input">) {
  return <input data-slot="input" {...props} {...useFieldProps(props)} />;
}

export function Textarea(props: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" {...props} {...useFieldProps(props)} />;
}

/** Иконка в поле: поиск слева, статус справа. */
export function FieldIcon({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="field-icon" aria-hidden="true" className={cx("icn", className)} {...props} />;
}

/** Текст после значения: «сом.», «ГБ». */
export function FieldSuffix({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="field-suffix" className={cx("ifx", className)} {...props} />;
}

/** Кнопка в поле: очистить, показать пароль. Обязателен aria-label. */
export function FieldButton({ className, ...props }: React.ComponentProps<"button"> & { "aria-label": string }) {
  return <button type="button" data-slot="field-button" className={cx("icn icn-btn", className)} {...props} />;
}

export function FieldHelp({ className, ...props }: React.ComponentProps<"span">) {
  const { helpId } = React.useContext(FieldContext);
  return <span data-slot="field-help" id={helpId} className={cx("field-help", className)} {...props} />;
}

/** Счётчик символов внутри FieldHelp: <FieldCount value={7} max={20} />. */
export function FieldCount({ value, max, className, ...props }: React.ComponentProps<"span"> & { value: number; max: number }) {
  return (
    <span data-slot="field-count" className={cx("field-count", className)} {...props}>
      {value} / {max}
    </span>
  );
}

/** Кнопка очистки: показывается, только когда есть что очищать. */
export function FieldClear({ onClear, visible = true }: { onClear: () => void; visible?: boolean }) {
  if (!visible) return null;
  return (
    <FieldButton aria-label="Очистить" onClick={onClear}>
      <IconX />
    </FieldButton>
  );
}

/** Пароль: Input и кнопка «показать / скрыть», собранные из тех же частей. */
export function PasswordInput(props: Omit<React.ComponentProps<"input">, "type">) {
  const [shown, setShown] = React.useState(false);
  return (
    <>
      <Input type={shown ? "text" : "password"} autoComplete="current-password" {...props} />
      <FieldButton aria-label={shown ? "Скрыть пароль" : "Показать пароль"} aria-pressed={shown} onClick={() => setShown((s) => !s)}>
        {shown ? <IconEyeClosed /> : <IconEye />}
      </FieldButton>
    </>
  );
}
