import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCurrentUser } from "@/store/auth/authThunk";
import { clearCredentials } from "@/store/auth/authSlice";
import { Button } from "@/components/ui/button";

export function SessionBootstrap({ children }) {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { accessToken, user, profileError } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!accessToken || user) return;
    const request = dispatch(fetchCurrentUser());
    return () => request.abort();
  }, [accessToken, user, dispatch]);

  if (!accessToken || user || (pathname === "/" && profileError)) return children;

  return (
    <div className={"auth-shell min-h-[100svh] [background:radial-gradient(ellipse_at_16%_32%,_#5942ac19,_transparent_45%),_radial-gradient(ellipse_at_85%_85%,_#16748a10,_transparent_45%),_#080b14] text-[#f1f5ff] [color-scheme:dark] relative isolate [&:before]:[content:\"\"] [&:before]:absolute [&:before]:inset-0 [&:before]:[background-image:radial-gradient(#8090b31c_1px,_transparent_1px)] [&:before]:[background-size:26px_26px] [&:before]:z-[-1] [&:before]:[mask-image:linear-gradient(to_right,_#0008,_transparent)] [&_.brand]:text-[23px] [&_.brand]:gap-[12px] [&_a:focus-visible]:[outline:2px_solid_#bda4ff] [&_a:focus-visible]:outline-offset-[4px] [&_button:focus-visible]:[outline:2px_solid_#bda4ff] [&_button:focus-visible]:outline-offset-[4px] [&_button]:cursor-pointer [&_button:disabled]:cursor-wait [&_input:-webkit-autofill]:[-webkit-text-fill-color:#f1f5ff] [&_input:-webkit-autofill]:shadow-[0_0_0_1000px_#0b111e_inset] max-[760px]:[&_.brand]:text-[20px] max-[760px]:[&_.brand]:gap-[8px] max-[380px]:[&_.brand]:text-[18px]"}>
      <main className={"welcome-main min-h-[70vh] grid place-items-center p-[40px_24px] max-[760px]:p-[25px_20px] max-[760px]:min-h-[75vh]"}>
        {profileError ? (
          <section className={"auth-card [background:linear-gradient(145deg,_#151c2c,_#101624)] [border:1px_solid_#243047] rounded-[18px] p-[32px] shadow-[0_20px_70px_#0003] min-w-0 w-full text-[#f1f5ff] [&_.auth-eyebrow]:text-[8px] [&_.auth-eyebrow]:tracking-[1.4px] [&_h2]:text-[27px] [&_h2]:tracking-[-0.8px] [&_h2]:leading-[1.25] [&_h2]:m-[10px_0_9px] [&_form]:mt-[25px] [&_form]:grid [&_form]:gap-[17px] [&_.auth-submit]:h-[44px] [&_.auth-submit]:bg-[#8b5cf6] [&_.auth-submit]:text-[#fff] [&_.auth-submit]:[border:1px_solid_#a78bfa4d] [&_.auth-submit]:text-[13px] [&_.auth-submit]:font-medium [&_.auth-submit]:gap-[12px] [&_.auth-submit]:mt-[2px] max-[1000px]:p-[27px] max-[760px]:p-[28px] max-[760px]:[&_h2]:text-[26px] max-[380px]:p-[23px] max-[380px]:[&_h2]:text-[24px]"}>
            <h1>We couldn’t restore your session</h1>
            <p role="alert">Please check your connection and try again.</p>
            <div className="flex gap-3 mt-6">
              <Button onClick={() => dispatch(fetchCurrentUser())}>Try again</Button>
              <Button variant="outline" onClick={() => dispatch(clearCredentials())}>
                Sign out
              </Button>
            </div>
          </section>
        ) : (
          <p role="status">Restoring your session…</p>
        )}
      </main>
    </div>
  );
}
