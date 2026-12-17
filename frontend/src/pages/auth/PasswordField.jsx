import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
export function PasswordField({
  id,
  label,
  labelAction,
  registration,
  error,
  autoComplete,
  hint,
  disabled,
  showStrength = false,
  strengthValue = "",
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={"auth-field grid gap-[7px] [&_>_label]:text-[12px] [&_>_label]:font-medium [&_>_label]:text-[#d8e0ef] [&_>_label]:leading-[1.5] [&_input]:w-full [&_input]:h-[43px] [&_input]:text-[14px] [&_input]:bg-[#0b111e] [&_input]:[border:1px_solid_#243047] [&_input]:rounded-[7px] [&_input]:text-[#f1f5ff] [&_input]:p-[10px_12px] [&_input]:shadow-[none] [&_input]:[transition:border-color_0.15s] [&_input]:min-w-0 [&_input:focus-visible]:[outline:2px_solid_#a78bfa] [&_input:focus-visible]:outline-offset-[2px] [&_input[aria-invalid=true]]:[border-color:#fb7185] [&_input:disabled]:opacity-[0.6] [&_input:disabled]:cursor-wait max-[760px]:[&_input]:text-[16px]"}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <div className={"password-field relative [&_input]:pr-[46px]"}>
        <Input
          {...registration}
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
        />
        <button
          type="button"
          className={"password-toggle absolute right-[4px] top-[3px] bottom-[3px] w-[37px] grid place-items-center [background:transparent] [border:0] text-[#a1aec5] rounded-[5px] [&:hover]:text-[#f1f5ff] [&:hover]:bg-[#a78bfa0c]"}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {showStrength && <PasswordStrengthMeter password={strengthValue} />}
      {hint && !error && (
        <p id={`${id}-hint`} className={"field-hint text-[#a1aec5] text-[10px] leading-[1.6]"}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"}>
          {error.message}
        </p>
      )}
    </div>
  );
}
