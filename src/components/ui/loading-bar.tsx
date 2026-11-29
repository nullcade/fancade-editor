import * as React from "react";

import { cn } from "lib/utils";

// Indeterminate loading bar (replacement for the MUI <LinearProgress />).
export function LoadingBar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      role="progressbar"
      aria-label="Loading"
    >
      <div className="absolute inset-y-0 w-1/3 animate-loading-bar rounded-full bg-primary" />
    </div>
  );
}