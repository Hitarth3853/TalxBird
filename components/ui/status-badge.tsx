import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Badge } from "@/components/ui/badge"

const statusBadgeVariants = cva(
  "",
  {
    variants: {
      status: {
        success: "bg-success/10 text-success border-success/20 hover:bg-success/20",
        warning: "bg-warning/10 text-warning border-warning/20 hover:bg-warning/20",
        error: "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20",
        info: "bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20",
        default: "bg-muted text-muted-foreground border-border hover:bg-muted/80",
      },
    },
    defaultVariants: {
      status: "default",
    },
  }
)

export interface StatusBadgeProps
  extends React.ComponentPropsWithoutRef<typeof Badge>,
    VariantProps<typeof statusBadgeVariants> {}

export function StatusBadge({ className, status, ...props }: StatusBadgeProps) {
  return (
    <Badge className={statusBadgeVariants({ status, className })} variant="outline" {...props} />
  )
}
