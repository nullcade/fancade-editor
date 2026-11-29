import * as React from "react";

import { cn } from "lib/utils";

// Equivalent of the old MUI `Area` (a themed Box): a rounded surface with the
// area background colour and default padding.
export default function Area({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-2xl bg-area p-4", className)} {...props}>
      {children}
    </div>
  );
}