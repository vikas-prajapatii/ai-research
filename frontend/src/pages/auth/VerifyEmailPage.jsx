import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearCredentials } from "@/store/auth/authSlice";
import { resendVerificationOtp, verifyEmailOtp } from "@/store/auth/authThunk";
import { getAuthError, getAuthFieldErrors, verifyOtpSchema } from "./authSchema";

export function VerifyEmailPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, accessToken } = useSelector((state) => state.auth);
  const email = user?.email || location.state?.email || "";

  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { otp: "" },
  });

  if (user?.emailVerified) {
    return <Navigate to="/" replace />;
  }

  if (!email && !accessToken) {
    return <Navigate to="/login" replace />;
  }

  async function onSubmit(values) {
    try {
      await dispatch(verifyEmailOtp({ email, otp: values.otp.trim() })).unwrap();
      toast.success("Email verified! Welcome to Noir Research.");
      navigate("/", { replace: true });
    } catch (error) {
      for (const [field, message] of Object.entries(getAuthFieldErrors(error))) {
        if (field === "otp") {
          setError("otp", { type: "server", message: String(message) });
        }
      }
      setError("root.server", { message: getAuthError(error) });
    }
  }

  async function handleResend() {
    if (!email || resending || cooldown > 0) return;
    setResending(true);
    try {
      await dispatch(resendVerificationOtp({ email })).unwrap();
      toast.success("A new 6-digit verification code has been sent to your email.");
      setCooldown(30);
    } catch (error) {
      toast.error(getAuthError(error));
    } finally {
      setResending(false);
    }
  }

  function handleSignOut() {
    try {
      localStorage.removeItem("accessToken");
    } catch { /* ignore */ }
    dispatch(clearCredentials());
    navigate("/login", { replace: true });
  }

  return (
    <div className="auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate">
      <header className="max-w-[1280px] m-auto min-h-[96px] p-[24px_48px] flex items-center justify-between gap-[20px] max-[760px]:px-[24px]">
        <Link className="flex items-center gap-[10px] text-[23px] tracking-[-1px] font-bold whitespace-nowrap" to="/">
          <Sparkles className="text-[#a78bfa]" size={26} />
          <span>noir<span className="font-normal">research</span></span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex items-center gap-[8px] text-[#a1aec5] text-[12px] hover:text-[#f1f5ff] bg-transparent border-0 cursor-pointer"
        >
          <ArrowLeft size={15} /> Use another account
        </button>
      </header>
      <main className="max-w-[480px] mx-auto px-6 py-10">
        <section className="[background:linear-gradient(145deg,_#151c2c,_#101624)] [border:1px_solid_#243047] rounded-[18px] p-[32px] shadow-[0_20px_70px_#0003]">
          <div className="w-[44px] h-[44px] grid place-items-center bg-[#8b5cf61a] [border:1px_solid_#8b5cf638] text-[#baa1ff] rounded-[12px] mb-[20px]">
            <MailCheck size={22} />
          </div>
          <p className="text-[10px] font-semibold tracking-[1.7px] text-[#b7a6ed]">
            VERIFY YOUR EMAIL
          </p>
          <h1 className="text-[26px] font-medium tracking-[-0.8px] leading-[1.25] mt-2 mb-2">
            Enter your 6-digit code
          </h1>
          <p className="text-[#a1aec5] text-[12px] leading-[1.8]">
            We sent a verification OTP to <strong className="text-[#f1f5ff]">{email}</strong>. Enter it below to unlock your workspace.
          </p>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="otp" className="text-[12px] font-medium text-[#d8e0ef]">
                Verification code
              </Label>
              <Input
                id="otp"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                className="h-[46px] text-center text-[18px] tracking-[0.35em] bg-[#0b111e] [border:1px_solid_#243047] text-[#f1f5ff]"
                {...register("otp")}
                disabled={isSubmitting}
                aria-invalid={!!errors.otp}
              />
              {errors.otp && (
                <p className="text-[#fda4af] text-[11px]">{errors.otp.message}</p>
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
                  <LoaderCircle className="animate-spin" size={17} /> Verifying…
                </>
              ) : (
                <>
                  Verify email <ArrowRight size={17} />
                </>
              )}
            </Button>
          </form>
          <div className="mt-6 pt-5 [border-top:1px_solid_#243047] flex items-center justify-between text-[12px] text-[#a1aec5]">
            <span>Didn’t receive the code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="inline-flex items-center gap-1.5 text-[#c2acff] font-medium hover:underline disabled:opacity-50 bg-transparent border-0 cursor-pointer"
            >
              <RefreshCw size={13} className={resending ? "animate-spin" : ""} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
