import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/store/auth/authThunk";
import { forgotPasswordSchema, getAuthError } from "./authSchema";

export function ForgotPasswordPage() {
  const dispatch = useDispatch();
  const [submittedEmail, setSubmittedEmail] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values) {
    try {
      await dispatch(forgotPassword({ email: values.email })).unwrap();
      setSubmittedEmail(values.email);
    } catch (error) {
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
            {submittedEmail ? <CheckCircle2 size={22} className="text-emerald-400" /> : <KeyRound size={22} />}
          </div>
          <p className="text-[10px] font-semibold tracking-[1.7px] text-[#b7a6ed]">
            ACCOUNT RECOVERY
          </p>
          <h1 className="text-[26px] font-medium tracking-[-0.8px] leading-[1.25] mt-2 mb-2">
            {submittedEmail ? "Check your inbox" : "Forgot your password?"}
          </h1>
          {submittedEmail ? (
            <div className="grid gap-5 mt-3">
              <p className="text-[#a1aec5] text-[12px] leading-[1.8]">
                If an account exists for <strong className="text-[#f1f5ff]">{submittedEmail}</strong>, we’ve sent a password reset link that expires in 15 minutes.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-[44px] rounded-[7px] bg-[#8b5cf6] hover:bg-[#9a72fa] text-white text-[13px] font-medium"
              >
                Return to login
              </Link>
            </div>
          ) : (
            <>
              <p className="text-[#a1aec5] text-[12px] leading-[1.8]">
                Enter the email address for your account and we’ll send you a reset link.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="reset-email" className="text-[12px] font-medium text-[#d8e0ef]">
                    Email address
                  </Label>
                  <Input
                    id="reset-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className="h-[43px] bg-[#0b111e] [border:1px_solid_#243047] text-[#f1f5ff]"
                    {...register("email")}
                    disabled={isSubmitting}
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && (
                    <p className="text-[#fda4af] text-[11px]">{errors.email.message}</p>
                  )}
                </div>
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
                      <LoaderCircle className="animate-spin" size={17} /> Sending link…
                    </>
                  ) : (
                    <>
                      Send reset link <ArrowRight size={17} />
                    </>
                  )}
                </Button>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
