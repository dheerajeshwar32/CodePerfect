import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import KycLogo from "./KycLogo";

export default function Login({ onSignIn, onGuest }) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState("");

  const handleLogin = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onSignIn(result.user);
    } catch (error) {
      console.error("Authentication failed:", error);
      const code = error?.code || "";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setAuthError(
          code === "auth/network-request-failed"
            ? "You appear to be offline. Use Guest Mode below for full offline access."
            : "Google Sign-In could not complete. Try again or continue in offline Guest Mode."
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col items-center justify-center px-4 py-10 overflow-hidden transition-colors duration-300">
      {/* Subtle Spatial Ambient Orb Backdrop */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-[360px] h-[360px] sm:w-[560px] sm:h-[560px] rounded-full border border-[#2D325A]/[0.06] dark:border-[#9DB0FF]/[0.1] bg-[radial-gradient(circle,rgba(82,104,255,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(82,104,255,0.2)_0%,transparent_70%)]" />
        <div className="absolute w-[580px] h-[580px] sm:w-[840px] sm:h-[840px] rounded-full border border-[#2D325A]/[0.04] dark:border-[#9DB0FF]/[0.06]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-2 sm:px-4 w-full animate-fade-in-up">
        {/* Authentic Multi-Color Gradient K Y C Centerpiece */}
        <div className="mb-8 flex justify-center">
          <KycLogo className="h-16 sm:h-20 w-auto drop-shadow-sm dark:drop-shadow-[0_0_24px_rgba(140,165,255,0.18)]" idPrefix="hero" />
        </div>

        {/* Hero Typography (Velvety Dusk Navy — Zero Black) */}
        <h1 className="text-4xl sm:text-6xl md:text-[68px] font-extrabold tracking-tight text-center leading-[1.08] mb-6">
          <span className="block text-[#2D325A] dark:text-[#F0F4FF]">
            Your True Potential.
          </span>
          <span className="block bg-gradient-to-b from-[#3A4175] via-[#4D568E] to-[#747EA8] dark:from-[#FFFFFF] dark:via-[#D5E0FF] dark:to-[#8FA2DB] bg-clip-text text-transparent pb-1">
            Mathematically Proven.
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#4F5783] dark:text-[#B3C0EB] font-normal max-w-xl text-center leading-relaxed mb-10">
          Upload your resume and let our Spatial AI engine align your skills with the universe of top-tier opportunities.
        </p>

        {/* Auth Error Notice (if popup blocked / offline) */}
        {authError && (
          <div className="mb-5 w-full max-w-md px-4 py-3 rounded-2xl bg-amber-50 dark:bg-[#2B254A] border border-amber-200 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 text-xs font-medium text-center">
            {authError}
          </div>
        )}

        {/* Elevated Enter with Google Button */}
        <button
          type="button"
          onClick={handleLogin}
          disabled={isSigningIn}
          className="w-full max-w-md h-14 rounded-2xl bg-white/95 dark:bg-[#1E254D]/95 hover:bg-white dark:hover:bg-[#263063] text-[#2D325A] dark:text-[#F0F4FF] font-semibold text-[15px] border border-[#DCE6FA] dark:border-[#3A488E] shadow-[0_20px_45px_rgba(45,50,90,0.12),0_4px_12px_rgba(45,50,90,0.06)] dark:shadow-[0_20px_45px_rgba(18,23,53,0.7),0_0_28px_rgba(82,104,255,0.2)] flex items-center justify-center gap-3 transition-all duration-200 active:scale-[0.98] disabled:opacity-70 cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>{isSigningIn ? "Signing in..." : "Enter with Google"}</span>
        </button>

        {/* Continue as Guest */}
        <button
          type="button"
          onClick={onGuest}
          className="mt-6 py-2 px-4 text-[#5A628A] dark:text-[#9DB0EB] hover:text-[#2D325A] dark:hover:text-white transition-colors text-xs font-semibold tracking-widest uppercase cursor-pointer min-h-[36px]"
        >
          CONTINUE AS GUEST
        </button>
      </div>
    </div>
  );
}
