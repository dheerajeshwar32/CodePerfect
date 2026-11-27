import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import KycLogo from './KycLogo';
import { ShieldCheck, Sparkles, Compass, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: '100% On-Device AI',
    desc: 'WASM neural embeddings run locally in your browser — resumes stay private.',
  },
  {
    icon: Compass,
    title: '55+ Role Vectors',
    desc: 'Semantic cosine matching across 174 curated engineering opportunities.',
  },
  {
    icon: Sparkles,
    title: 'Coach, Arena & Voice',
    desc: 'Localized learning roadmaps, live skill challenges, and mock voice interviews.',
  },
];

export default function Login({ onSignIn, onGuest }) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleLogin = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onSignIn(result.user);
    } catch (error) {
      console.error('Authentication failed:', error);
      const code = error?.code || '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(
          code === 'auth/network-request-failed'
            ? 'You appear to be offline. Use Guest Mode below for full offline access.'
            : 'Google Sign-In could not complete. Try again or continue in offline Guest Mode.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col items-center justify-center px-4 py-10 sm:py-14 overflow-hidden transition-colors duration-300 isolate">
      {/* Precision Architectural Grid + Rotating Spatial Orbital Constellation */}
      <div className="pointer-events-none absolute inset-0 kyc-grid-bg" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
        <div className="w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full border border-[#5268FF]/[0.14] dark:border-[#9DB0FF]/[0.18] bg-[radial-gradient(circle,rgba(82,104,255,0.1)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(82,104,255,0.22)_0%,transparent_70%)] relative flex items-center justify-center kyc-orbit-slow">
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#00F0FF] shadow-[0_0_12px_#00F0FF]" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#FF9B00] shadow-[0_0_10px_#FF9B00]" />
        </div>
        <div className="absolute w-[560px] h-[560px] sm:w-[820px] sm:h-[820px] rounded-full border border-dashed border-[#2D325A]/[0.07] dark:border-[#9DB0FF]/[0.09] kyc-orbit-reverse">
          <span className="absolute top-1/4 -left-1 w-2 h-2 rounded-full bg-[#A800FF] shadow-[0_0_10px_#A800FF]" />
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-2 sm:px-4 w-full animate-fade-in-up">
        {/* Authentic Multi-Color Gradient K Y C Centerpiece */}
        <div className="mb-7 sm:mb-8 flex justify-center">
          <KycLogo
            className="h-16 sm:h-20 w-auto drop-shadow-[0_10px_28px_rgba(82,104,255,0.2)] dark:drop-shadow-[0_0_32px_rgba(140,165,255,0.28)]"
            idPrefix="hero"
          />
        </div>

        {/* Hero Typography */}
        <h1 className="text-4xl sm:text-6xl md:text-[68px] font-extrabold tracking-tight text-center leading-[1.06] mb-5 sm:mb-6">
          <span className="block text-[#2D325A] dark:text-[#F0F4FF]">Your True Potential.</span>
          <span className="block bg-gradient-to-b from-[#3A4175] via-[#4D568E] to-[#747EA8] dark:from-[#FFFFFF] dark:via-[#D5E0FF] dark:to-[#8FA2DB] bg-clip-text text-transparent pb-1">
            Mathematically Proven.
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#4F5783] dark:text-[#B3C0EB] font-normal max-w-xl text-center leading-relaxed mb-9">
          Upload your resume and let our Spatial AI engine align your skills with the universe of top-tier opportunities.
        </p>

        {/* Auth Error Notice */}
        {authError && (
          <div className="mb-5 w-full max-w-md px-4 py-3 rounded-2xl bg-amber-50 dark:bg-[#2B254A] border border-amber-200 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 text-xs font-medium text-center">
            {authError}
          </div>
        )}

        {/* Primary Action Stack */}
        <div className="flex flex-col items-center w-full max-w-md gap-3.5">
          <button
            type="button"
            onClick={handleLogin}
            disabled={isSigningIn}
            className="group w-full h-14 rounded-2xl bg-white/95 dark:bg-[#1E254D]/95 hover:bg-white dark:hover:bg-[#273166] text-[#2D325A] dark:text-[#F0F4FF] font-semibold text-[15px] border border-[#DCE6FA] dark:border-[#3D4B94] shadow-[0_18px_40px_rgba(45,50,90,0.12),0_2px_8px_rgba(45,50,90,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_20px_45px_rgba(18,23,53,0.7),0_0_28px_rgba(82,104,255,0.22),inset_0_1px_0_rgba(157,176,255,0.25)] flex items-center justify-center gap-3 transition-all duration-300 active:scale-[0.98] disabled:opacity-70 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>{isSigningIn ? 'Signing in...' : 'Enter with Google'}</span>
            <ArrowRight className="w-4 h-4 text-[#5268FF] dark:text-[#9DB0FF] opacity-70 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onGuest}
            className="py-2.5 px-5 rounded-full text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#5268FF] dark:hover:text-white hover:bg-white/60 dark:hover:bg-[#1E254D]/60 transition-colors text-xs font-bold tracking-widest uppercase cursor-pointer min-h-[38px]"
          >
            CONTINUE AS GUEST →
          </button>
        </div>

        {/* Sculptural 3-Pillar Architecture Highlights */}
        <div className="mt-12 sm:mt-14 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 w-full text-left">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="kyc-card kyc-card-interactive rounded-2xl p-4 sm:p-5 border border-[#DCE6FA] dark:border-[#2C3770]"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] dark:bg-[#242D61] border border-[#C7D4FF] dark:border-[#3D4B94] flex items-center justify-center text-[#5268FF] dark:text-[#9DB0FF] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-[#2D325A] dark:text-[#F0F4FF] tracking-tight">
                    {item.title}
                  </h2>
                </div>
                <p className="text-xs text-[#4F5783] dark:text-[#B3C0EB] leading-relaxed">
                  {item.desc}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
