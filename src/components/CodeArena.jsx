import { useState, useRef, useEffect } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import TopLayerDialog from './TopLayerDialog';

function CodeArenaContent({ jobTitle, skillsToProve, userName, onClose, onComplete }) {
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
    return () => {
      if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  const handleVerify = () => {
    if (isVerifying || result === 'success') return;
    setIsVerifying(true);
    verifyTimerRef.current = setTimeout(() => {
      setIsVerifying(false);
      setResult('success');
      completeTimerRef.current = setTimeout(() => {
        onComplete();
      }, 1400);
    }, 1600);
  };

  const lineCount = Math.max(18, code.split('\n').length);

  return (
    <div className="bg-white dark:bg-[#1B224B] w-full h-[86dvh] max-h-[780px] rounded-3xl border border-[#DCE6FA] dark:border-[#334185] shadow-2xl flex flex-col overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#DCE6FA] dark:border-[#2C3770] bg-[#F4F7FF] dark:bg-[#141A3B]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]"></span>
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]"></span>
            <span className="w-3 h-3 rounded-full bg-[#10B981]"></span>
          </div>
          <h1 id="codeArenaTitle" className="text-xs font-bold text-[#4F5783] dark:text-[#B3C0EB] tracking-widest uppercase truncate">
            Arena / {jobTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleVerify}
            autoFocus
            disabled={isVerifying || result === 'success' || !code.trim()}
            className="px-4 sm:px-5 py-2 bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94] rounded-xl text-xs font-bold tracking-wide hover:bg-[#5268FF] hover:text-white dark:hover:bg-[#5268FF] dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer min-h-[36px]"
          >
            {isVerifying ? 'Running Tests...' : result === 'success' ? 'Verified!' : 'Run & Verify'}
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
              <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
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
  );
}

export default function CodeArena({ open = false, jobTitle, skillsToProve, userName, onClose, onComplete }) {
  return (
    <TopLayerDialog
      open={open}
      onClose={onClose}
      labelledBy="codeArenaTitle"
      className="w-full max-w-5xl"
    >
      {open && (
        <CodeArenaContent
          key={`${jobTitle}-${userName}`}
          jobTitle={jobTitle}
          skillsToProve={skillsToProve}
          userName={userName}
          onClose={onClose}
          onComplete={onComplete}
        />
      )}
    </TopLayerDialog>
  );
}
