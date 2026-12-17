import { Link } from "react-router-dom";
import { PasswordField } from "./PasswordField";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function AuthForm({
  handleSubmit,
  onSubmit,
  isSubmitting,
  isRegister,
  register,
  errors,
  serverError,
  passwordValue = "",
}) {
  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
      noValidate
      aria-busy={isSubmitting}
    >
      {isRegister && (
        <div className={"auth-field grid gap-[7px] [&_>_label]:text-[12px] [&_>_label]:font-medium [&_>_label]:text-[#d8e0ef] [&_>_label]:leading-[1.5] [&_input]:w-full [&_input]:h-[43px] [&_input]:text-[14px] [&_input]:bg-[#0b111e] [&_input]:[border:1px_solid_#243047] [&_input]:rounded-[7px] [&_input]:text-[#f1f5ff] [&_input]:p-[10px_12px] [&_input]:shadow-[none] [&_input]:[transition:border-color_0.15s] [&_input]:min-w-0 [&_input:focus-visible]:[outline:2px_solid_#a78bfa] [&_input:focus-visible]:outline-offset-[2px] [&_input[aria-invalid=true]]:[border-color:#fb7185] [&_input:disabled]:opacity-[0.6] [&_input:disabled]:cursor-wait max-[760px]:[&_input]:text-[16px]"}>
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            autoComplete="name"
            maxLength={120}
            {...register("fullName")}
            disabled={isSubmitting}
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
          />
          {errors.fullName && (
            <p className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"} id="fullName-error">
              {errors.fullName.message}
            </p>
          )}
        </div>
      )}
      <div className={"auth-field grid gap-[7px] [&_>_label]:text-[12px] [&_>_label]:font-medium [&_>_label]:text-[#d8e0ef] [&_>_label]:leading-[1.5] [&_input]:w-full [&_input]:h-[43px] [&_input]:text-[14px] [&_input]:bg-[#0b111e] [&_input]:[border:1px_solid_#243047] [&_input]:rounded-[7px] [&_input]:text-[#f1f5ff] [&_input]:p-[10px_12px] [&_input]:shadow-[none] [&_input]:[transition:border-color_0.15s] [&_input]:min-w-0 [&_input:focus-visible]:[outline:2px_solid_#a78bfa] [&_input:focus-visible]:outline-offset-[2px] [&_input[aria-invalid=true]]:[border-color:#fb7185] [&_input:disabled]:opacity-[0.6] [&_input:disabled]:cursor-wait max-[760px]:[&_input]:text-[16px]"}>
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          {...register("email")}
          disabled={isSubmitting}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"} id="email-error">
            {errors.email.message}
          </p>
        )}
      </div>
      <PasswordField
        id="password"
        label="Password"
        labelAction={
          !isRegister ? (
            <Link
              to="/forgot-password"
              className="text-[11px] font-medium text-[#c2acff] hover:underline"
            >
              Forgot password?
            </Link>
          ) : null
        }
        registration={register("password")}
        error={errors.password}
        autoComplete={isRegister ? "new-password" : "current-password"}
        showStrength={isRegister}
        strengthValue={passwordValue}
        hint={
          isRegister
            ? "Use 10–72 characters. Avoid common passwords."
            : undefined
        }
        disabled={isSubmitting}
      />
      {isRegister && (
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          registration={register("confirmPassword")}
          error={errors.confirmPassword}
          autoComplete="new-password"
          disabled={isSubmitting}
        />
      )}
      <div aria-live="polite">
        {serverError && (
          <div className={"auth-error bg-[#fb718510] [border:1px_solid_#fb718533] text-[#fda4af] rounded-[7px] p-[12px] text-[12px] leading-[1.7] [overflow-wrap:anywhere]"} role="alert">
            {serverError}
          </div>
        )}
      </div>
      <Button
        type="submit"
        className={"auth-submit [&:hover]:bg-[#9a72fa] [&:disabled]:opacity-[0.6] [&:disabled]:cursor-wait w-full"}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <LoaderCircle className="animate-spin" size={17} />{" "}
            {isRegister ? "Creating your accountâ€¦" : "Logging inâ€¦"}
          </>
        ) : (
          <>
            {isRegister ? "Create account" : "Login"}
            <ArrowRight size={17} />
          </>
        )}
      </Button>
    </form>
  );
}
