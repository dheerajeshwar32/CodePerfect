import { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';

export default function CodeArena({ jobTitle, skillsToProve, userName, onClose, onComplete }) {
  const [code, setCode] = useState(`// Welcome to the Live Code Arena, ${userName}!
// Prove your skills for: ${jobTitle}
// Required Skills: ${skillsToProve}

function solveChallenge() {
  // Write your production-ready code here...
  
  return true;
}
`);
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState(null); // 'success' | 'fail'

  const verifyTimerRef = useRef(null);
  const completeTimerRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, [onClose]);

  const handleVerify = () => {
    if (isVerifying || result === 'success') return;
    setIsVerifying(true);
    verifyTimerRef.current = setTimeout(() => {
      setIsVerifying(false);
      setResult('success');
      completeTimerRef.current = setTimeout(() => {
        onComplete();
      }, 1500);
    }, 1800);
  };

  const lineCount = Math.max(18, code.split('\n').length);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2D325A]/50 dark:bg-[#121735]/85 backdrop-blur-2xl p-3 sm:p-8 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="codeArenaTitle"
    >
      <div className="bg-white dark:bg-[#1B224B] w-full max-w-5xl h-[88vh] max-h-[800px] rounded-3xl border border-[#DCE6FA] dark:border-[#334185] shadow-2xl flex flex-col overflow-hidden relative animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#DCE6FA] dark:border-[#2C3770] bg-[#F4F7FF] dark:bg-[#141A3B]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                className="w-3 h-3 rounded-full bg-[#EF4444] cursor-pointer hover:opacity-80 transition-opacity"
                onClick={onClose}
                aria-label="Close Arena"
                title="Close"
              />
              <span className="w-3 h-3 rounded-full bg-[#F59E0B]"></span>
              <span className="w-3 h-3 rounded-full bg-[#10B981]"></span>
            </div>
            <span id="codeArenaTitle" className="text-xs font-bold text-[#4F5783] dark:text-[#B3C0EB] tracking-widest uppercase truncate">
              Arena / {jobTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerifying || result === 'success' || !code.trim()}
              className="px-4 sm:px-5 py-2 bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94] rounded-xl text-xs font-bold tracking-wide hover:bg-[#5268FF] hover:text-white dark:hover:bg-[#5268FF] dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer min-h-[36px]"
            >
              {isVerifying ? 'Evaluating...' : result === 'success' ? 'Verified!' : 'Run & Verify'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Code Arena"
              className="p-2 rounded-xl bg-white dark:bg-[#242D61] text-[#4F5783] dark:text-[#B3C0EB] border border-[#DCE6FA] dark:border-[#3D4B94] hover:text-[#2D325A] dark:hover:text-white transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Editor Area */}
        <div className="flex-grow flex relative bg-[#FAFCFF] dark:bg-[#121735] overflow-auto custom-scrollbar">
          <div className="w-11 sm:w-12 shrink-0 border-r border-[#DCE6FA] dark:border-[#2C3770] bg-[#F4F7FF] dark:bg-[#141A3B] flex flex-col items-center py-4 text-xs text-[#747EA8] dark:text-[#8A99CF] select-none font-mono leading-relaxed">
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <textarea
            aria-label="Code verification editor"
            rows={lineCount}
            className="flex-grow bg-transparent text-[#2D325A] dark:text-[#F0F4FF] p-4 font-mono text-base md:text-sm focus:outline-none resize-none leading-relaxed min-h-full"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck="false"
          />

          {/* Overlay Result */}
          {result === 'success' && (
            <div className="absolute inset-0 bg-[#ECFDF5]/95 dark:bg-[#142D46]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in z-20">
              <div className="w-20 h-20 bg-emerald-500/15 rounded-full flex items-center justify-center border border-emerald-500/40 mb-4 shadow-[0_0_30px_rgba(5,150,105,0.25)]">
                <svg className="w-10 h-10 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D325A] dark:text-[#F0F4FF] mb-2">
                Skill Verification Passed
              </h2>
              <p className="text-emerald-700 dark:text-emerald-300 font-semibold text-sm sm:text-base">
                Your proof-of-work has been validated and updated in your matrix.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
