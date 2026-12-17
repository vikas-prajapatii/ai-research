import { lazy, Suspense, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  Link,
} from "react-router-dom";
import { SessionBootstrap } from "./SessionBootstrap";
const ProfilePage = lazy(() => import("@/pages/profile/ProfilePage"));
const App = lazy(() => import("@/pages/home/HomePage"));
const AuthPage = lazy(() =>
  import("@/pages/auth/AuthPage").then((module) => ({
    default: module.AuthPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/auth/ForgotPasswordPage").then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/auth/ResetPasswordPage").then((module) => ({
    default: module.ResetPasswordPage,
  })),
);
const VerifyEmailPage = lazy(() =>
  import("@/pages/auth/VerifyEmailPage").then((module) => ({
    default: module.VerifyEmailPage,
  })),
);
const Dashboard = lazy(() =>
  import("@/pages/research/dashboard/Dashboard").then((module) => ({
    default: module.Dashboard,
  })),
);
function ProtectedRoute() {
  const { accessToken, user } = useSelector((state) => state.auth);
  const authenticated = Boolean(accessToken && user?.id);
  if (!authenticated) return <Navigate to="/login" replace />;
  if (user?.emailVerified === false) return <Navigate to="/verify-email" replace />;
  return <Outlet />;
}
function GuestRoute() {
  const authenticated = useSelector((state) => Boolean(state.auth.accessToken && state.auth.user?.id));
  return authenticated ? <Navigate to="/" replace /> : <Outlet />;
}
function HomeRoute() {
  const { accessToken, user } = useSelector((state) => state.auth);
  const authenticated = Boolean(accessToken && user?.id);
  if (authenticated && user?.emailVerified === false) {
    return <Navigate to="/verify-email" replace />;
  }
  return authenticated ? <Dashboard /> : <App />;
}
function RouteEffects() {
  const { pathname } = useLocation();
  const authenticated = useSelector((state) => Boolean(state.auth.accessToken && state.auth.user?.id));
  useEffect(() => {
    window.scrollTo(0, 0);
    const names = {
      "/": authenticated ? "Your research workspace" : "Less searching. More understanding.",
      "/register": "Create your account",
      "/login": "Login",
      "/verify-email": "Verify your email",
      "/forgot-password": "Forgot password",
      "/reset-password": "Reset password",
      "/welcome": "Welcome",
      "/app": "Your research workspace",
    };
    document.title = `Noir Research - ${names[pathname] || (pathname.startsWith("/app/") ? "Your research workspace" : "Page not found")}`;
  }, [pathname, authenticated]);
  return null;
}
export function AppRouter() {
  return (
    <>
      <RouteEffects />
      <SessionBootstrap>
      <Suspense
        fallback={
          <div className={"auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate [&:before]:[content:\"\"] [&:before]:absolute [&:before]:inset-0 [&:before]:[background-image:radial-gradient(#8090b31c_1px,_transparent_1px)] [&:before]:[background-size:26px_26px] [&:before]:z-[-1] [&:before]:[mask-image:linear-gradient(to_right,_#0008,_transparent)] [&_.brand]:text-[23px] [&_.brand]:gap-[12px] [&_a:focus-visible]:[outline:2px_solid_#bda4ff] [&_a:focus-visible]:outline-offset-[4px] [&_button:focus-visible]:[outline:2px_solid_#bda4ff] [&_button:focus-visible]:outline-offset-[4px] [&_button]:cursor-pointer [&_button:disabled]:cursor-wait [&_input:-webkit-autofill]:[-webkit-text-fill-color:#f1f5ff] [&_input:-webkit-autofill]:shadow-[0_0_0_1000px_#0b111e_inset] max-[760px]:[&_.brand]:text-[20px] max-[760px]:[&_.brand]:gap-[8px] max-[380px]:[&_.brand]:text-[18px]"}>
            <main className={"welcome-main min-h-[70vh] grid place-items-center p-[40px_24px] max-[760px]:p-[25px_20px] max-[760px]:min-h-[75vh]"}>
              <p role="status">Loading your research space</p>
            </main>
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route element={<GuestRoute />}>
            <Route
              path="/register"
              element={<AuthPage key="register" mode="register" />}
            />
            <Route
              path="/login"
              element={<AuthPage key="login" mode="login" />}
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/welcome" element={<Navigate to="/" replace />} />
            <Route path="/app" element={<Navigate to="/" replace />} />
            <Route path="/app/profile" element={<ProfilePage />} />
            <Route
              path="/app/workspaces/:workspaceId"
              element={<Dashboard />}
            />
            <Route
              path="/app/workspaces/:workspaceId/chats/:chatId"
              element={<Dashboard />}
            />
          </Route>
          <Route
            path="*"
            element={
              <div className={"auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate [&:before]:[content:\"\"] [&:before]:absolute [&:before]:inset-0 [&:before]:[background-image:radial-gradient(#8090b31c_1px,_transparent_1px)] [&:before]:[background-size:26px_26px] [&:before]:z-[-1] [&:before]:[mask-image:linear-gradient(to_right,_#0008,_transparent)] [&_.brand]:text-[23px] [&_.brand]:gap-[12px] [&_a:focus-visible]:[outline:2px_solid_#bda4ff] [&_a:focus-visible]:outline-offset-[4px] [&_button:focus-visible]:[outline:2px_solid_#bda4ff] [&_button:focus-visible]:outline-offset-[4px] [&_button]:cursor-pointer [&_button:disabled]:cursor-wait [&_input:-webkit-autofill]:[-webkit-text-fill-color:#f1f5ff] [&_input:-webkit-autofill]:shadow-[0_0_0_1000px_#0b111e_inset] max-[760px]:[&_.brand]:text-[20px] max-[760px]:[&_.brand]:gap-[8px] max-[380px]:[&_.brand]:text-[18px]"}>
                <main className={"welcome-main min-h-[70vh] grid place-items-center p-[40px_24px] max-[760px]:p-[25px_20px] max-[760px]:min-h-[75vh]"}>
                  <section className={"auth-card [background:linear-gradient(145deg,_#151c2c,_#101624)] [border:1px_solid_#243047] rounded-[18px] p-[32px] shadow-[0_20px_70px_#0003] min-w-0 w-full text-[#f1f5ff] [&_.auth-eyebrow]:text-[8px] [&_.auth-eyebrow]:tracking-[1.4px] [&_h2]:text-[27px] [&_h2]:tracking-[-0.8px] [&_h2]:leading-[1.25] [&_h2]:m-[10px_0_9px] [&_form]:mt-[25px] [&_form]:grid [&_form]:gap-[17px] [&_.auth-submit]:h-[44px] [&_.auth-submit]:bg-[#8b5cf6] [&_.auth-submit]:text-[#fff] [&_.auth-submit]:[border:1px_solid_#a78bfa4d] [&_.auth-submit]:text-[13px] [&_.auth-submit]:font-medium [&_.auth-submit]:gap-[12px] [&_.auth-submit]:mt-[2px] max-[1000px]:p-[27px] max-[760px]:p-[28px] max-[760px]:[&_h2]:text-[26px] max-[380px]:p-[23px] max-[380px]:[&_h2]:text-[24px]"}>
                    <h1>Page not found</h1>
                    <p>Let's get you back to your research.</p>
                    <Link to="/">Back to home</Link>
                  </section>
                </main>
              </div>
            }
          />
        </Routes>
      </Suspense>
      </SessionBootstrap>
    </>
  );
}
