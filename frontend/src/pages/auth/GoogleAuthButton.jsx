import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { googleAuth } from "@/store/auth/authThunk";
import { getAuthError } from "./authSchema";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || "";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({ disabled }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const gsiContainerRef = useRef(null);
  const [gsiReady, setGsiReady] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !gsiContainerRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) {
            toast.error("Google sign-in did not return a valid credential.");
            return;
          }
          try {
            const result = await dispatch(
              googleAuth({ idToken: response.credential }),
            ).unwrap();
            if (!result?.accessToken || !result?.user) {
              throw new Error("Invalid authentication response");
            }
            toast.success("Signed in with Google. Welcome to Noir Research!");
            navigate("/", { replace: true });
          } catch (error) {
            toast.error(getAuthError(error));
          }
        },
      });

      gsiContainerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(gsiContainerRef.current, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: gsiContainerRef.current.offsetWidth || 340,
      });
      setGsiReady(true);
      return true;
    };

    if (initGoogle()) return () => { cancelled = true; };

    const interval = setInterval(() => {
      if (initGoogle()) clearInterval(interval);
    }, 250);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [dispatch, navigate]);

  function handleFallbackClick() {
    if (!GOOGLE_CLIENT_ID) {
      toast.info(
        "Configure VITE_GOOGLE_CLIENT_ID (matching backend GOOGLE_CLIENT_ID) to enable Google Sign-In.",
      );
      return;
    }
    window.google?.accounts?.id?.prompt();
  }

  return (
    <div className="mt-4">
      <div className="relative flex items-center justify-center my-4">
        <span className="w-full [border-top:1px_solid_#243047]" />
        <span className="px-3 text-[11px] uppercase tracking-[0.14em] text-[#7e8ba6] bg-[#121928]">
          or
        </span>
        <span className="w-full [border-top:1px_solid_#243047]" />
      </div>

      <div className="relative">
        <div
          ref={gsiContainerRef}
          className={
            gsiReady
              ? "w-full flex justify-center overflow-hidden rounded-[7px]"
              : "hidden"
          }
        />
        {!gsiReady && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={handleFallbackClick}
            className="w-full h-[43px] bg-[#0b111e] hover:bg-[#151e31] text-[#f1f5ff] [border:1px_solid_#243047] rounded-[7px] text-[13px] font-medium flex items-center justify-center gap-2.5"
          >
            <GoogleIcon />
            Continue with Google
          </Button>
        )}
      </div>
    </div>
  );
}
