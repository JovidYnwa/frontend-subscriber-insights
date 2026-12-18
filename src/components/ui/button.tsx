import * as React from "react";
import { Slot } from "radix-ui";

/*
 * Button — кнопка Tcell. Внешний вид — классы .btn-* из components.css (только токены).
 * Код лежит в вашем проекте: новый вариант добавляется одной строкой в `variants`
 * и сразу появляется в типах. Обёртки не нужны.
 */

const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  gray: "btn-gray",
  ghost: "btn-ghost",
  static: "btn-static",
  danger: "btn-danger",
  "danger-solid": "btn-danger-solid",
} as const;

const sizes = { lg: "btn-lg", md: "btn-md", sm: "btn-sm" } as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Во всю ширину контейнера. */
  block?: boolean;
  /** Полностью скруглённая. */
  round?: boolean;
  className?: string;
};

/** Классы кнопки — для ссылок и чужих компонентов, которым нужен вид кнопки. */
export function buttonClass({ variant = "primary", size = "md", block, round, className }: ButtonStyle = {}) {
  return ["btn", sizes[size], variants[variant], block && "btn-block", round && "btn-round", className]
    .filter(Boolean)
    .join(" ");
}

export type ButtonProps = React.ComponentProps<"button"> &
  ButtonStyle & {
    /** Показывает спиннер и блокирует нажатие. */
    loading?: boolean;
    /** Отдать оформление дочернему элементу, например ссылке роутера. */
    asChild?: boolean;
  };

export function Button({ variant, size, block, round, loading, asChild, className, disabled, children, ...props }: ButtonProps) {
  const cls = buttonClass({ variant, size, block, round, className: [loading && "loading", className].filter(Boolean).join(" ") });

  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={cls} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button data-slot="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <span className="spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Счётчик внутри кнопки: `<Button>Корзина <ButtonCount>3</ButtonCount></Button>`. */
export function ButtonCount({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="button-count" className={["count", className].filter(Boolean).join(" ")} {...props} />;
}
