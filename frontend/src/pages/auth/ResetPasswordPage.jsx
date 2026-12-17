import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PasswordField } from "./PasswordField";
import { resetPassword } from "@/store/auth/authThunk";
import { getAuthError, getAuthFieldErrors, resetPasswordSchema } from "./authSchema";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const newPasswordValue = useWatch({ control, name: "newPassword", defaultValue: "" });

  async function onSubmit(values) {
    try {
      await dispatch(
        resetPassword({ token, newPassword: values.newPassword }),
      ).unwrap();
      toast.success("Password reset successfully. Please log in.");
      navigate("/login", { replace: true });
    } catch (error) {
      for (const [field, message] of Object.entries(getAuthFieldErrors(error))) {
        if (field === "newPassword") {
          setError("newPassword", { type: "server", message: String(message) });
        }
      }
      setError("root.server", { message: getAuthError(error) });
    }
  }

  return (
    <div className="auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate">
      <header className="max-w-[1280px] m-auto min-h-[96px] p-[24px_48px] flex items-center justify-between gap-[20px] max-[760px]:px-[24px]">
        <Link className="flex items-center gap-[10px] text-[23px] tracking-[-1px] font-bold whitespace-nowrap" to="/">
          <Sparkles className="text-[#a78bfa]" size={26} />
          <span>noir<span className="font-normal">research</span></span>
        </Link>
        <Link className="flex items-center gap-[8px] text-[#a1aec5] text-[12px] hover:text-[#f1f5ff]" to="/login">
          <ArrowLeft size={15} /> Back to login
        </Link>
      </header>
      <main className="max-w-[480px] mx-auto px-6 py-10">
        <section className="[background:linear-gradient(145deg,_#151c2c,_#101624)] [border:1px_solid_#243047] rounded-[18px] p-[32px] shadow-[0_20px_70px_#0003]">
          <div className="w-[44px] h-[44px] grid place-items-center bg-[#8b5cf61a] [border:1px_solid_#8b5cf638] text-[#baa1ff] rounded-[12px] mb-[20px]">
            <LockKeyhole size={22} />
          </div>
          <p className="text-[10px] font-semibold tracking-[1.7px] text-[#b7a6ed]">
            CHOOSE A NEW PASSWORD
          </p>
          <h1 className="text-[26px] font-medium tracking-[-0.8px] leading-[1.25] mt-2 mb-2">
            Reset your password
          </h1>
          {!token ? (
            <div className="grid gap-4 mt-4">
              <p className="text-[#fda4af] text-[12px] leading-[1.7]">
                This reset link is missing a token. Request a new password reset link to continue.
              </p>
              <Link
                to="/forgot-password"
                className="inline-flex items-center justify-center h-[44px] rounded-[7px] bg-[#8b5cf6] hover:bg-[#9a72fa] text-white text-[13px] font-medium"
              >
                Request reset link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-4">
              <PasswordField
                id="newPassword"
                label="New password"
                registration={register("newPassword")}
                error={errors.newPassword}
                autoComplete="new-password"
                showStrength
                strengthValue={newPasswordValue}
                hint="Use 10–72 characters."
                disabled={isSubmitting}
              />
              <PasswordField
                id="confirmPassword"
                label="Confirm new password"
                registration={register("confirmPassword")}
                error={errors.confirmPassword}
                autoComplete="new-password"
                disabled={isSubmitting}
              />
              {errors.root?.server && (
                <div className="bg-[#fb718510] [border:1px_solid_#fb718533] text-[#fda4af] rounded-[7px] p-[12px] text-[12px]" role="alert">
                  {errors.root.server.message}
                </div>
              )}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-[44px] bg-[#8b5cf6] hover:bg-[#9a72fa] text-white w-full"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="animate-spin" size={17} /> Resetting password…
                  </>
                ) : (
                  <>
                    Reset password <ArrowRight size={17} />
                  </>
                )}
              </Button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
