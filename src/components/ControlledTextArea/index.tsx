import React, { forwardRef, useEffect, useState } from "react";

import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { cn } from "lib/utils";

export type ControlledTextFieldProps = {
  label?: string;
  value: string | number;
  setValue: (value: string | number) => void;
  valueCheck?: (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => string | number | null;
  multiline?: boolean;
  rows?: number;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  labelPosition?: "top" | "left";
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type" | "defaultValue"
>;

function ControlledTextField(
  {
    setValue,
    valueCheck = (event) => event.target.value,
    label,
    labelPosition = "top",
    multiline,
    rows,
    className,
    inputClassName,
    ...props
  }: ControlledTextFieldProps,
  ref: React.ForwardedRef<HTMLInputElement | HTMLTextAreaElement>,
) {
  const [value, setLocalValue] = useState<string | number>(props.value);
  useEffect(() => {
    setLocalValue(props.value);
  }, [props.value]);

  const sharedClassName = cn(
    "text-center font-sans",
    inputClassName,
  );

  return (
    <div
      className={cn(
        "flex min-w-0",
        labelPosition === "left"
          ? "flex-row items-center gap-2"
          : "flex-col",
        className,
      )}
    >
      {label ? (
        <Label
          className={cn(
            "text-left text-xs text-muted-foreground",
            labelPosition === "left" ? "mb-0" : "mb-1",
          )}
        >
          {label}
        </Label>
      ) : null}
      {multiline ? (
        <textarea
          {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          value={value}
          rows={rows}
          onChange={(event) => {
            const checkedValue = valueCheck(event);
            if (checkedValue !== null) setLocalValue(checkedValue);
          }}
          onBlur={() => setValue(value)}
          ref={ref as React.ForwardedRef<HTMLTextAreaElement>}
          className={cn(
            "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            sharedClassName,
          )}
        />
      ) : (
        <Input
          {...props}
          value={value}
          onChange={(event) => {
            const checkedValue = valueCheck(event);
            if (checkedValue !== null) setLocalValue(checkedValue);
          }}
          onBlur={() => setValue(value)}
          ref={ref as React.ForwardedRef<HTMLInputElement>}
          className={sharedClassName}
        />
      )}
    </div>
  );
}
export default forwardRef(ControlledTextField);