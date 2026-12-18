import { Separator as SeparatorPrimitive } from "radix-ui"
import type * as React from "react"
import { cn } from "@/lib/utils"

function Separator({
  className,
  orientation = "horizontal",
  decorative = false,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      aria-orientation={decorative ? undefined : orientation}
      orientation={orientation}
      className={cn(
        "tc-separator",
        className
      )}
      {...props}
    />
  )
}

export { Separator }
