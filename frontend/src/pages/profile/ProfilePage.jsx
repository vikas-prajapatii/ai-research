import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  BadgeCheck,
  FolderOpen,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { fetchCurrentUser, changePassword } from "@/store/auth/authThunk";
import { clearPasswordError } from "@/store/auth/authSlice";
import { PasswordField } from "@/pages/auth/PasswordField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(10, "Use at least 10 characters.")
      .max(72, "Use no more than 72 characters."),
    confirmation: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmation, {
    path: ["confirmation"],
    message: "Passwords do not match.",
  });

function Detail({ label, children }) {
  return (
    <div className="min-w-0 border-b border-[#243047] py-5 last:border-0">
      <dt className="mb-1 text-xs text-[#929fb8]">{label}</dt>
      <dd className="m-0 break-words text-sm text-[#edf1fa]">
        {children || "Unavailable"}
      </dd>
    </div>
  );
}

export default function ProfilePage() {
  const dispatch = useDispatch();
  const {
    user,
    workspaceCount,
    profileLoading,
    profileError,
    passwordChanging,
    passwordError,
  } = useSelector((state) => state.auth);
  const requestRef = useRef(null);
  const [securityOpen, setSecurityOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmation: "" },
  });
  const newPasswordValue = useWatch({ control, name: "newPassword", defaultValue: "" });
  useEffect(() => {
    dispatch(clearPasswordError());
    const task = dispatch(fetchCurrentUser());
    return () => {
      task.abort();
      requestRef.current?.abort();
    };
  }, [dispatch]);
  async function submit(values) {
    if (passwordChanging) return;
    const task = dispatch(
      changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    );
    requestRef.current = task;
    try {
      await task.unwrap();
      reset();
      setSecurityOpen(false);
      toast.success("Your password has been changed.");
    } catch (error) {
      if (error?.name === "AbortError") return;
      // The form displays the server error from Redux.
    } finally {
      if (requestRef.current === task) requestRef.current = null;
    }
  }
  function changeSecurityOpen(open) {
    if (passwordChanging) return;
    reset();
    dispatch(clearPasswordError());
    setSecurityOpen(open);
  }
  const created =
    user?.createdAt && !Number.isNaN(Date.parse(user.createdAt))
      ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(
          new Date(user.createdAt),
        )
      : "Unavailable";
  return (
    <div className="min-h-screen bg-[#080b14] text-[#edf1fa] [color-scheme:dark] [background-image:radial-gradient(ellipse_at_top_right,#8b5cf610,transparent_50%)] [&_button]:cursor-pointer [&_button:disabled]:cursor-wait [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-violet-400">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-[#243047] px-6 py-6 sm:px-10">
        <Link
          to="/app"
          className="flex items-center gap-2 text-lg font-semibold tracking-tight"
        >
          <Sparkles className="text-violet-400" size={24} />
          noir<span className="font-normal">research</span>
        </Link>
        <Link
          to="/app"
          className="flex items-center gap-2 text-xs text-[#a1aec5] hover:text-white"
        >
          <ArrowLeft size={15} />
          Back to research
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
        <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-violet-300">
          YOUR ACCOUNT
        </p>
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
          Your research starts with you.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[#929fb8]">
          View your account details and manage your password.
        </p>
        {profileLoading && (
          <p
            role="status"
            className="mt-6 flex items-center gap-2 text-sm text-violet-300"
          >
            <LoaderCircle
              size={16}
              className="animate-spin motion-reduce:animate-none"
            />
            Loading account details…
          </p>
        )}
        {profileError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200"
          >
            <p>{profileError.message || "Could not load your profile."}</p>
            <button
              onClick={() => dispatch(fetchCurrentUser())}
              className="mt-2 underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}
        {user && (
          <div className="mt-9 flex max-w-3xl flex-col gap-6">
            <Dialog open={securityOpen} onOpenChange={changeSecurityOpen}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 self-start border-[#35304e] bg-violet-400/10 px-5 text-violet-200 hover:bg-violet-400/20 hover:text-white"
                >
                  <LockKeyhole size={17} />
                  Password &amp; security
                </Button>
              </DialogTrigger>
              <DialogContent
                showCloseButton={!passwordChanging}
                className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-[#243047] bg-[#111827] p-6 text-[#edf1fa] [color-scheme:dark] sm:p-8 [&_button]:cursor-pointer [&_button:disabled]:cursor-wait"
              >
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl border border-violet-300/15 bg-violet-400/10 text-violet-300">
                  <LockKeyhole size={21} />
                </div>
                <DialogHeader className="text-left">
                  <DialogTitle className="text-xl! font-medium tracking-tight">
                    Password &amp; security
                  </DialogTitle>
                  <DialogDescription className="mt-1 text-sm leading-6 text-[#929fb8]">
                    Choose a password you don’t use elsewhere.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={(event) => handleSubmit(submit)(event)}
                  className="mt-7 grid gap-5"
                  noValidate
                >
                  <PasswordField
                    id="current-password"
                    label="Current password"
                    autoComplete="current-password"
                    registration={register("currentPassword")}
                    error={errors.currentPassword}
                    disabled={passwordChanging}
                  />
                  <PasswordField
                    id="new-password"
                    label="New password"
                    autoComplete="new-password"
                    registration={register("newPassword")}
                    error={errors.newPassword}
                    showStrength
                    strengthValue={newPasswordValue}
                    hint="Use 10–72 characters."
                    disabled={passwordChanging}
                  />
                  <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    autoComplete="new-password"
                    registration={register("confirmation")}
                    error={errors.confirmation}
                    disabled={passwordChanging}
                  />
                  {passwordError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-rose-400/20 bg-rose-400/5 p-3 text-xs leading-6 text-rose-200"
                    >
                      {passwordError.message ||
                        "Could not change your password. Please try again."}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={passwordChanging}
                    className="mt-1 h-11 border border-violet-300/20 bg-violet-500 text-white hover:bg-violet-400 focus-visible:ring-violet-400 disabled:opacity-50"
                  >
                    {passwordChanging ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" />
                        Updating password…
                      </>
                    ) : (
                      "Update password"
                    )}
                  </Button>
                </form>
                <p className="mt-6 flex items-start gap-2 border-t border-[#243047] pt-5 text-xs leading-6 text-[#929fb8]">
                  <ShieldCheck
                    size={16}
                    className="mt-1 shrink-0 text-violet-300"
                  />
                  Your current password is required to make this change.
                </p>
              </DialogContent>
            </Dialog>
            <section
              aria-labelledby="profile-heading"
              className="overflow-hidden rounded-2xl border border-[#243047] bg-[#111827]"
            >
              <div className="border-b border-[#243047] bg-gradient-to-br from-violet-500/10 to-transparent p-6 sm:p-8">
                <div
                  className="mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-2xl text-violet-200"
                  aria-hidden="true"
                >
                  {user.fullName?.trim().charAt(0).toUpperCase() || (
                    <UserRound />
                  )}
                </div>
                <h2
                  id="profile-heading"
                  className="break-words text-xl! font-medium tracking-tight"
                >
                  {user.fullName}
                </h2>
                <p className="mt-2 flex items-center gap-2 break-all text-sm text-[#a1aec5]">
                  <Mail size={14} className="shrink-0" />
                  {user.email}
                </p>
              </div>
              <dl className="m-0 px-6 sm:px-8">
                <Detail label="Full name">{user.fullName}</Detail>
                <Detail label="Email address">{user.email}</Detail>
                <Detail label="Account role">
                  {user.role?.replaceAll("_", " ").toLowerCase()}
                </Detail>
                <Detail label="Email status">
                  <span className="inline-flex items-center gap-2">
                    {user.emailVerified && (
                      <BadgeCheck size={15} className="text-emerald-300" />
                    )}
                    {user.emailVerified ? "Verified" : "Not verified"}
                  </span>
                </Detail>
                <Detail label="Member since">{created}</Detail>
                <Detail label="Workspaces">
                  <span className="flex items-center gap-2">
                    <FolderOpen size={15} className="text-violet-300" />
                    {profileLoading || profileError
                      ? "Unavailable"
                      : (workspaceCount ?? "Unavailable")}
                  </span>
                </Detail>
              </dl>
              <p className="px-6 pb-6 pt-3 text-xs leading-6 text-[#929fb8] sm:px-8">
                Your account details are read-only.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
