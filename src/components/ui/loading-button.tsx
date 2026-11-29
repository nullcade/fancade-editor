import * as React from "react";
import { Loader2 } from "lucide-react";

import { Button, ButtonProps } from "components/ui/button";
import { cn } from "lib/utils";

export interface LoadingButtonProps extends ButtonProps {
  loading?: boolean;
}

export function LoadingButton({
  loading,
  disabled,
  children,
  className,
  ...props
}: LoadingButtonProps) {
  return (
    <Button
      {...props}
      disabled={loading || disabled}
      className={cn(className)}
    >
      {loading ? <Loader2 className="animate-spin" /> : null}
      {children}
    </Button>
  );
}