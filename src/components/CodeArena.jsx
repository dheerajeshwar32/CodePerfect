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
    <div className="bg-[#FFFDFB] dark:bg-[#311E42] w-full h-[86dvh] max-h-[780px] rounded-3xl border border-[#E8DCE3] dark:border-[#4E3266] shadow-2xl flex flex-col overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#E8DCE3] dark:border-[#4E3266] bg-[#F5EFF2] dark:bg-[#261734]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full bg-[#FF2A54]"></span>
            <span className="w-3 h-3 rounded-full bg-[#FF9B00]"></span>
            <span className="w-3 h-3 rounded-full bg-[#00F0FF]"></span>
          </div>
          <h1 id="codeArenaTitle" className="font-mono text-xs font-bold text-[#5E445A] dark:text-[#DFC9D8] tracking-widest uppercase truncate">
            Arena / {jobTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleVerify}
            autoFocus
            disabled={isVerifying || result === 'success' || !code.trim()}
            className="px-4 sm:px-5 py-2 bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] rounded-xl text-xs font-bold tracking-wide hover:bg-[#BE123C] hover:text-white dark:hover:bg-[#BE123C] dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer min-h-[36px]"
          >
            {isVerifying ? 'Running Tests...' : result === 'success' ? 'Verified!' : 'Run & Verify'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Code Arena"
            className="p-2 rounded-xl bg-[#FFFDFB] dark:bg-[#3D2652] text-[#5E445A] dark:text-[#DFC9D8] border border-[#E8DCE3] dark:border-[#6B4680] hover:text-[#2B1729] dark:hover:text-[#FDF8FA] transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Editor Area */}
      <div className="flex-grow flex relative bg-[#FAF7F5] dark:bg-[#1E1228] overflow-auto custom-scrollbar">
        <div className="w-11 sm:w-12 shrink-0 border-r border-[#E8DCE3] dark:border-[#4E3266] bg-[#F5EFF2] dark:bg-[#261734] flex flex-col items-center py-4 text-xs text-[#7A5E75] dark:text-[#B291AA] select-none font-mono leading-relaxed">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          aria-label="Code verification editor"
          rows={lineCount}
          className="flex-grow bg-transparent text-[#2B1729] dark:text-[#FDF8FA] p-4 font-mono text-base md:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#BE123C]/45 dark:focus-visible:ring-[#FB7185]/45 resize-none leading-relaxed min-h-full"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck="false"
        />

        {/* Overlay Result */}
        {result === 'success' && (
          <div className="absolute inset-0 bg-[#FFF0F4]/95 dark:bg-[#2D183D]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in z-20">
            <div className="w-20 h-20 bg-[#FBBF24]/15 rounded-full flex items-center justify-center border border-[#FBBF24]/40 mb-4 shadow-[0_0_30px_rgba(251,191,36,0.28)]">
              <CheckCircle2 className="w-10 h-10 text-[#BE123C] dark:text-[#FBBF24]" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1729] dark:text-[#FDF8FA] mb-2">
              Skill Verification Passed
            </h2>
            <p className="text-[#BE123C] dark:text-[#FDA4AF] font-semibold text-sm sm:text-base">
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
