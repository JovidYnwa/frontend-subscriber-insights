import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import type * as React from "react"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "tc-badge group/badge",
  {
    variants: {
      variant: {
        default: "tc-badge-variant-default",
        secondary: "tc-badge-variant-secondary",
        destructive: "tc-badge-variant-destructive",
        outline: "tc-badge-variant-outline",
        ghost: "tc-badge-variant-ghost",
        link: "tc-badge-variant-link",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge }
