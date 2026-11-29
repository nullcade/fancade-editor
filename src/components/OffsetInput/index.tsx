import React from "react";

import ControlledTextField from "components/ControlledTextArea";
import { Vec } from "custom_modules/GameFormat";
import { cn } from "lib/utils";

function OffsetInput({
  setValue,
  valueCheck,
  value,
  label,
  className,
  ...props
}: {
  setValue: (value: Vec) => void;
  value: Vec;
  valueCheck?: (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => number | null;
  label?: string;
  className?: string;
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type"
>) {
  return (
    <div className={cn("flex w-full shrink flex-col", className)}>
      {label ? (
        <span className="mb-1 text-left text-xs text-muted-foreground">
          {label}
        </span>
      ) : null}
      <div className="flex flex-nowrap">
        <ControlledTextField
          {...props}
          className="min-w-0 flex-1"
          inputClassName="rounded-r-none text-center"
          value={value[0]}
          setValue={(v) => {
            value[0] = parseInt(v as string);
            setValue(value);
          }}
          valueCheck={valueCheck}
          type="number"
        />
        <ControlledTextField
          {...props}
          className="min-w-0 flex-1"
          inputClassName="rounded-none border-l-0 text-center"
          value={value[1]}
          setValue={(v) => {
            value[1] = parseInt(v as string);
            setValue(value);
          }}
          valueCheck={valueCheck}
          type="number"
        />
        <ControlledTextField
          {...props}
          className="min-w-0 flex-1"
          inputClassName="rounded-l-none border-l-0 text-center"
          value={value[2]}
          setValue={(v) => {
            value[2] = parseInt(v as string);
            setValue(value);
          }}
          valueCheck={valueCheck}
          type="number"
        />
      </div>
    </div>
  );
}

export default OffsetInput;