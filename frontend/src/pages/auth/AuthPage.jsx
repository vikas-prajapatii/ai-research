import { AuthForm } from "./AuthForm";
import { AuthStory } from "./AuthStory";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { loginUser, registerUser } from "@/store/auth/authThunk";
import { clearAuthError } from "@/store/auth/authSlice";
import {
  registerSchema,
  loginSchema,
  getAuthError,
  getAuthFieldErrors,
} from "./authSchema";
export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoading: authLoading, error: authError } = useSelector(
    (state) => state.auth,
  );
  useEffect(() => {
    dispatch(clearAuthError());
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);
  const requestRef = useRef(null);
  const activeRef = useRef(true);
  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      requestRef.current?.abort();
    };
  }, []);
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting: formSubmitting },
  } = useForm({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });
  const passwordValue = useWatch({ control, name: "password", defaultValue: "" });
  const isSubmitting = authLoading || formSubmitting;
  const serverError =
    errors.root?.server?.message ||
    (authError ? getAuthError(authError) : null);
  async function onSubmit(values) {
    clearErrors("root");
    const body = isRegister
      ? {
          fullName: values.fullName,
          email: values.email,
          password: values.password,
        }
      : {
          email: values.email,
          password: values.password,
        };
    try {
      requestRef.current = dispatch(
        isRegister ? registerUser(body) : loginUser(body),
      );
      const result = await requestRef.current.unwrap();
      if (!activeRef.current) return;
      if (!result?.accessToken || !result?.user)
        throw new Error("Invalid authentication response");
      if (result.user.emailVerified === false) {
        toast.success(
          isRegister
            ? "Account created! Enter the 6-digit OTP sent to your email."
            : "Please verify your email with the OTP code to continue.",
        );
        navigate("/verify-email", {
          replace: true,
          state: { email: result.user.email },
        });
        return;
      }
      toast.success(
        isRegister
          ? "Your account is ready. Welcome to Noir Research!"
          : "Welcome back to Noir Research!",
      );
      navigate("/", {
        replace: true,
      });
    } catch (error) {
      if (!activeRef.current) return;
      for (const [field, message] of Object.entries(getAuthFieldErrors(error)))
        if (["fullName", "email", "password"].includes(field))
          setError(field, {
            type: "server",
            message: String(message),
          });
      if (error?.data?.error?.code === "ALREADY_EXISTS")
        setError(
          "email",
          {
            type: "server",
            message:
              "An account with this email already exists. Try logging in.",
          },
          {
            shouldFocus: true,
          },
        );
      setError("root.server", {
        message: getAuthError(error),
      });
    }
  }
  return (
    <div className={"auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate [&:before]:[content:\"\"] [&:before]:absolute [&:before]:inset-0 [&:before]:[background-image:radial-gradient(#8090b31c_1px,_transparent_1px)] [&:before]:[background-size:26px_26px] [&:before]:z-[-1] [&:before]:[mask-image:linear-gradient(to_right,_#0008,_transparent)] [&_.brand]:text-[23px] [&_.brand]:gap-[12px] [&_a:focus-visible]:[outline:2px_solid_#bda4ff] [&_a:focus-visible]:outline-offset-[4px] [&_button:focus-visible]:[outline:2px_solid_#bda4ff] [&_button:focus-visible]:outline-offset-[4px] [&_button]:cursor-pointer [&_button:disabled]:cursor-wait [&_input:-webkit-autofill]:[-webkit-text-fill-color:#f1f5ff] [&_input:-webkit-autofill]:shadow-[0_0_0_1000px_#0b111e_inset] max-[760px]:[&_.brand]:text-[20px] max-[760px]:[&_.brand]:gap-[8px] max-[380px]:[&_.brand]:text-[18px]"}>
      <header className={"auth-header max-w-[1280px] m-auto min-h-[96px] p-[24px_48px] flex items-center justify-between gap-[20px] max-[1000px]:px-[30px] max-[760px]:min-h-[80px] max-[760px]:p-[20px_24px] max-[380px]:px-[18px]"}>
        <Link className={"brand flex items-center gap-[5px] text-[23px] tracking-[-1px] font-bold whitespace-nowrap max-[420px]:text-[21px]"} to="/">
          <Sparkles className={"auth-logo text-[#a78bfa]"} size={27} />
          <span>
            noir<span className={"brand-light font-normal"}>research</span>
          </span>
        </Link>
        <Link className={"back-link flex items-center gap-[8px] text-[#a1aec5] text-[12px] [&:hover]:text-[#f1f5ff] max-[760px]:text-[10px] max-[380px]:text-[9px] max-[380px]:gap-[4px]"} to="/">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <main className={"auth-main max-w-[1150px] m-auto grid grid-cols-[1fr_1fr] items-center gap-[100px] p-[35px_40px_55px] max-[1000px]:gap-[45px] max-[1000px]:px-[30px] max-[760px]:grid-cols-[1fr] max-[760px]:max-w-[530px] max-[760px]:gap-[30px] max-[760px]:p-[15px_24px_40px] max-[380px]:px-[18px]"}>
        <AuthStory />
        <section className={"auth-card [background:linear-gradient(145deg,_#151c2c,_#101624)] [border:1px_solid_#243047] rounded-[18px] p-[32px] shadow-[0_20px_70px_#0003] min-w-0 w-full text-[#f1f5ff] [&_.auth-eyebrow]:text-[8px] [&_.auth-eyebrow]:tracking-[1.4px] [&_h2]:text-[27px] [&_h2]:tracking-[-0.8px] [&_h2]:leading-[1.25] [&_h2]:m-[10px_0_9px] [&_form]:mt-[25px] [&_form]:grid [&_form]:gap-[17px] [&_.auth-submit]:h-[44px] [&_.auth-submit]:bg-[#8b5cf6] [&_.auth-submit]:text-[#fff] [&_.auth-submit]:[border:1px_solid_#a78bfa4d] [&_.auth-submit]:text-[13px] [&_.auth-submit]:font-medium [&_.auth-submit]:gap-[12px] [&_.auth-submit]:mt-[2px] max-[1000px]:p-[27px] max-[760px]:p-[28px] max-[760px]:[&_h2]:text-[26px] max-[380px]:p-[23px] max-[380px]:[&_h2]:text-[24px]"} aria-labelledby="auth-title">
          <div className={"auth-card-icon w-[44px] h-[44px] grid place-items-center bg-[#8b5cf61a] [border:1px_solid_#8b5cf638] text-[#baa1ff] rounded-[12px] mb-[20px]"}>
            <Sparkles size={23} />
          </div>
          <div className={"auth-eyebrow text-[10px] leading-[1.6] font-semibold tracking-[1.7px] text-[#b7a6ed] flex gap-[9px] items-center [&_>_span]:w-[6px] [&_>_span]:h-[6px] [&_>_span]:rounded-[50%] [&_>_span]:bg-[#a78bfa] [&_>_span]:shadow-[0_0_14px_#a78bfa66]"}>
            {isRegister ? "START SOMETHING GOOD" : "PICK UP WHERE YOU LEFT OFF"}
          </div>
          <h2 id="auth-title">
            {isRegister
              ? "Make space for your next idea."
              : "Welcome back, curious mind."}
          </h2>
          <p className={"auth-subtitle text-[#a1aec5] text-[12px] leading-[1.8]"}>
            {isRegister
              ? "Create your account and begin your research journey."
              : "Log in to return to your research."}
          </p>
          <AuthForm
            handleSubmit={handleSubmit}
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
            isRegister={isRegister}
            register={register}
            errors={errors}
            serverError={serverError}
            passwordValue={passwordValue}
          />
          <GoogleAuthButton disabled={isSubmitting} />
          <p className={"auth-switch text-[12px] text-[#a1aec5] text-center mt-[23px] [&_>_a]:text-[#c2acff] [&_>_a]:font-medium [&_>_a]:ml-[5px] [&_>_a:hover]:underline"}>
            {isRegister ? "Already have an account?" : "New to Noir Research?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Login" : "Get started"}
            </Link>
          </p>
          <div className={"auth-session-note text-[9px] leading-[1.8] text-[#95a3bd] text-center [border-top:1px_solid_#243047] pt-[17px] mt-[23px]"}>
            You stay signed in until you log out or your session expires.
          </div>
        </section>
      </main>
      <footer className={"auth-footer text-[10px] text-[#7e8ba6] text-center p-[0_20px_25px] max-[760px]:pb-[24px]"}>A clearer way to research.</footer>
    </div>
  );
}
