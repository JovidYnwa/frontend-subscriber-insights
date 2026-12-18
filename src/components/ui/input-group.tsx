import { cva, type VariantProps } from "class-variance-authority"
import type * as React from "react"
import { Button } from "@/lib/suiss-button"
import { cn } from "@/lib/utils"

function InputGroup({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "lg" }) {
  return (
    <div
      data-slot="input-group"
      data-size={size}
      role="group"
      className={cn(
        "tc-input-group group/input-group",
        className
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "tc-input-group-addon",
  {
    variants: {
      align: {
        "inline-start": "tc-input-group-addon-align-inline-start",
        "inline-end": "tc-input-group-addon-align-inline-end",
        "block-start": "tc-input-group-addon-align-block-start",
        "block-end": "tc-input-group-addon-align-block-end",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function InputGroupAddon({
  className,
  align = "inline-start",
  onClick,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          (event.target as HTMLElement).closest("button")
        ) {
          return
        }
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>("input, textarea")
          ?.focus()
      }}
    />
  )
}

const inputGroupButtonVariants = cva(
  "tc-input-group-button",
  {
    variants: {
      size: {
        xs: "tc-input-group-button-size-xs",
        sm: "tc-input-group-button-size-sm",
        "icon-xs": "tc-input-group-button-size-icon-xs",
        "icon-sm": "tc-input-group-button-size-icon-sm",
        icon: "tc-input-group-button-size-icon",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  }
)

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset"
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "tc-input-group-x1",
        className
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "size">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn("tc-input-group-input", className)}
      {...props}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn("tc-input-group-textarea", className)}
      {...props}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
}

/* Внутри группы — простое поле: рамку и фон рисует сама группа. Переходник Input Tcell добавил бы вторую рамку. */
function Input(props: React.ComponentProps<"input">) {
  return <input {...props} />
}

function Textarea(props: React.ComponentProps<"textarea">) {
  return <textarea {...props} />
}
