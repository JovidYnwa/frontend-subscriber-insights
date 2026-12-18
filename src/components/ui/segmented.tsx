"use client";

import * as React from "react";
import { ToggleGroup } from "radix-ui";

/*
 * Segmented — переключатель из 2–5 вариантов. Основа — ToggleGroup из Radix
 * (одна остановка Tab на группу, стрелки внутри, роли radiogroup и radio), оформление — классы .seg.
 * Группа хранит значение в контексте, поэтому пункты сами подсвечивают выбранный.
 * Выбранный вариант нельзя снять повторным нажатием: в сегменте всегда что-то выбрано.
 *
 *   <Segmented defaultValue="month" aria-label="Период">
 *     <SegmentedItem value="month">Месяц</SegmentedItem>
 *     <SegmentedItem value="year">Год</SegmentedItem>
 *   </Segmented>
 */

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

const SegmentedContext = React.createContext<string | undefined>(undefined);

export type SegmentedProps = Omit<React.ComponentProps<"div">, "defaultValue" | "dir"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: "md" | "sm";
  /** Во всю ширину, пункты делят её поровну. */
  block?: boolean;
  disabled?: boolean;
};

export function Segmented({ value, defaultValue, onValueChange, size = "md", block, disabled, className, ...props }: SegmentedProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const current = value ?? inner;
  const change = (v: string) => {
    if (!v) return; // повторное нажатие на выбранный пункт не снимает выбор
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  return (
    <SegmentedContext.Provider value={current}>
      <ToggleGroup.Root
        data-slot="segmented"
        type="single"
        value={current ?? ""}
        onValueChange={change}
        disabled={disabled}
        className={cx("seg", size === "sm" && "sm", block && "block", className)}
        {...props}
      />
    </SegmentedContext.Provider>
  );
}

export function SegmentedItem({ className, value, ...props }: React.ComponentProps<typeof ToggleGroup.Item>) {
  const current = React.useContext(SegmentedContext);
  return <ToggleGroup.Item data-slot="segmented-item" value={value} className={cx(current === value && "on", className)} {...props} />;
}
