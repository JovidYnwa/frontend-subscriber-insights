import * as React from "react";
import { Slot } from "radix-ui";
import { buttonClass, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

/*
 * Переходник для компонентов, перенесённых из suiss/ui: они вызывают Button и buttonVariants с вариантами suiss.
 * Здесь эти варианты переводятся в Button Tcell (классы .btn) и иконочную кнопку Tcell (.ibtn).
 * Сам Button Tcell не меняется. В продуктах используйте Button из @/registry/tcell/ui/button.
 */

type SuissVariant = "default" | "outline" | "secondary" | "tinted" | "ghost" | "plain" | "destructive" | "link";
type SuissSize = "default" | "xs" | "sm" | "lg" | "xl" | "form" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl";

const VARIANT: Record<SuissVariant, ButtonVariant> = {
  default: "primary",
  outline: "gray",
  secondary: "gray",
  tinted: "gray",
  ghost: "ghost",
  plain: "ghost",
  destructive: "danger",
  link: "ghost",
};

// Размеры подобраны ближе к suiss/ui: там обычная кнопка 36, крупная 44 (у Tcell sm 36, md 44, lg 52)
const SIZE: Record<Exclude<SuissSize, `icon${string}`>, ButtonSize> = { default: "sm", xs: "sm", sm: "sm", lg: "md", xl: "lg", form: "md" };
const ICON_SIZE = { icon: "sm", "icon-xs": "sm", "icon-sm": "sm", "icon-lg": "md", "icon-xl": "lg" } as const;
const ICON_TONE: Partial<Record<SuissVariant, string>> = { default: "primary", secondary: "gray", outline: "gray", tinted: "gray", destructive: "gray" };

// secondary в suiss — полупрозрачная заливка (у Secondary Tcell белая подложка для серого фона, на белом она пропадает).
// Класс sx-fill красит кнопку временным токеном --tc-fill, sx-outline — фон --tc-background и мягкая обводка; текстовые и иконочные кнопки выглядят одинаково.
const FILL: Partial<Record<SuissVariant, string>> = { secondary: "sx-fill", outline: "sx-outline" };

export type SuissButtonStyle = { variant?: SuissVariant | null; size?: SuissSize | null; block?: boolean | null; className?: string };

export function buttonVariants({ variant, size, block, className }: SuissButtonStyle = {}) {
  const v = variant ?? "default";
  const s = size ?? "default";
  if (s in ICON_SIZE) return ["ibtn", ICON_SIZE[s as keyof typeof ICON_SIZE], ICON_TONE[v], FILL[v], className].filter(Boolean).join(" ");
  if (v === "link") return ["tbtn primary", className].filter(Boolean).join(" ");
  return buttonClass({ variant: VARIANT[v], size: SIZE[s as keyof typeof SIZE], block: !!block, className: [FILL[v], className].filter(Boolean).join(" ") || undefined });
}

export type ButtonProps = React.ComponentProps<"button"> & SuissButtonStyle & { asChild?: boolean };

export function Button({ variant, size, block, asChild, className, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" data-variant={variant ?? "default"} data-size={size ?? "default"} className={buttonVariants({ variant, size, block, className })} {...props} />;
}
