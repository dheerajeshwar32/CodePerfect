import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import KycLogo from './KycLogo';
import { ShieldCheck, Sparkles, Compass, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  {
    code: '01',
    icon: ShieldCheck,
    badgeClass: 'bg-[#FFF0F4] dark:bg-[#49223B] border-[#F5C6D4] dark:border-[#7B3E5E] text-[#BE123C] dark:text-[#FDA4AF]',
    title: '100% On-Device AI',
    desc: 'WASM neural embeddings run locally in your browser — resumes never leave your machine.',
  },
  {
    code: '02',
    icon: Compass,
    badgeClass: 'bg-[#FEF3C7] dark:bg-[#432E24] border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24]',
    title: '55+ Role Vectors',
    desc: 'Semantic cosine matching across 174 curated engineering opportunities and salary benchmarks.',
  },
  {
    code: '03',
    icon: Sparkles,
    badgeClass: 'bg-[#F3E8FF] dark:bg-[#3A2454] border-[#DDD6FE] dark:border-[#6A4594] text-[#7E22CE] dark:text-[#D8B4FE]',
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
    <section className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col items-center justify-center px-4 py-6 sm:py-8 overflow-hidden transition-colors duration-300 isolate">
      {/* Editorial Coordinate Blueprint + Diagonal Spectral Orbital Constellation */}
      <div className="pointer-events-none absolute inset-0 kyc-grid-bg" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
        <div className="w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] rounded-full border border-[#BE123C]/[0.14] dark:border-[#FDA4AF]/[0.18] bg-[radial-gradient(circle,rgba(251,113,133,0.085)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(251,113,133,0.14)_0%,transparent_70%)] relative flex items-center justify-center kyc-orbit-slow">
          <span className="absolute top-[14%] right-[14%] w-2 h-2 rounded-full bg-[#06B6D4] dark:bg-[#00F0FF] shadow-[0_0_12px_#06B6D4] dark:shadow-[0_0_12px_#00F0FF]" />
          <span className="absolute bottom-[14%] left-[14%] w-2 h-2 rounded-full bg-[#FF9B00] shadow-[0_0_10px_#FF9B00]" />
        </div>
        <div className="absolute w-[540px] h-[540px] sm:w-[780px] sm:h-[780px] rounded-full border border-dashed border-[#2B1729]/[0.09] dark:border-[#FDA4AF]/[0.12] kyc-orbit-reverse">
          <span className="absolute top-[22%] left-[8%] w-2 h-2 rounded-full bg-[#FF2A54] shadow-[0_0_10px_#FF2A54]" />
          <span className="absolute bottom-[22%] right-[8%] w-2 h-2 rounded-full bg-[#A800FF] shadow-[0_0_10px_#A800FF]" />
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-2 sm:px-4 w-full animate-fade-in-up">
        {/* Authentic Multi-Color Gradient K Y C Centerpiece */}
        <div className="mb-5 sm:mb-6 flex justify-center">
          <KycLogo
            className="h-14 sm:h-18 w-auto drop-shadow-[0_12px_26px_rgba(190,18,60,0.16)] dark:drop-shadow-[0_0_32px_rgba(253,164,175,0.26)]"
            idPrefix="hero"
          />
        </div>

        {/* Hero Typography */}
        <h1 className="font-display kyc-hero-display font-extrabold tracking-tight text-center mb-4">
          <span className="block text-[#2B1729] dark:text-[#FDF8FA]">Your True Potential.</span>
          <span className="block bg-gradient-to-r from-[#BE123C] via-[#E11D48] to-[#D97706] dark:from-[#FDA4AF] dark:via-[#FB7185] dark:to-[#FBBF24] bg-clip-text text-transparent pb-1">
            Mathematically Proven.
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#5E445A] dark:text-[#DFC9D8] font-normal max-w-[54ch] text-center leading-relaxed mb-6 sm:mb-7">
          Upload your resume and let our private on-device AI engine align your skills with the universe of top-tier opportunities.
        </p>

        {/* Auth Error Notice */}
        {authError && (
          <div className="mb-4 w-full max-w-sm px-4 py-3 rounded-2xl bg-[#FEF3C7] dark:bg-[#432E24] border border-[#FDE68A] dark:border-[#7D5736] text-[#92400E] dark:text-[#FDE68A] text-xs font-medium text-center">
            {authError}
          </div>
        )}

        {/* Primary Action Stack */}
        <div className="flex flex-col items-center w-full max-w-sm gap-2.5">
          <button
            type="button"
            onClick={handleLogin}
            disabled={isSigningIn}
            className="group w-full min-h-13 py-3 px-5 rounded-2xl bg-[#FFFDFB] dark:bg-[#311E42] hover:bg-white dark:hover:bg-[#3D2652] text-[#2B1729] dark:text-[#FDF8FA] font-semibold text-base border border-[#E2D3DC] dark:border-[#6B4680] shadow-[0_18px_38px_rgba(43,23,41,0.11),0_2px_8px_rgba(43,23,41,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_20px_42px_rgba(20,11,28,0.65),0_0_26px_rgba(251,113,133,0.18),inset_0_1px_0_rgba(253,164,175,0.22)] flex items-center justify-center gap-3 transition-all duration-300 active:scale-[0.98] disabled:opacity-70 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>{isSigningIn ? 'Signing in...' : 'Enter with Google'}</span>
            <ArrowRight className="w-4 h-4 text-[#BE123C] dark:text-[#FDA4AF] opacity-75 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onGuest}
            className="font-mono py-2 px-5 rounded-full text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] hover:bg-white/75 dark:hover:bg-[#311E42]/80 transition-colors text-xs font-semibold tracking-widest uppercase cursor-pointer min-h-[36px]"
          >
            CONTINUE AS GUEST →
          </button>
        </div>

        {/* Sculptural Swiss Instrument 3-Pillar Architecture Highlights */}
        <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 w-full text-left">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="kyc-card kyc-card-interactive rounded-2xl p-4 sm:p-5 border border-[#E8DCE3] dark:border-[#4E3266]"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${item.badgeClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-bold text-[#2B1729] dark:text-[#FDF8FA] tracking-tight">
                      {item.title}
                    </h2>
                  </div>
                  <span className="font-mono text-[10px] font-semibold text-[#7A5E75] dark:text-[#B291AA]">
                    {item.code}
                  </span>
                </div>
                <p className="text-xs text-[#5E445A] dark:text-[#DFC9D8] leading-relaxed">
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
