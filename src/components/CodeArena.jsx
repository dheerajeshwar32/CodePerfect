import { useState, useRef, useEffect, useMemo } from 'react';
import { X, CheckCircle2, AlertCircle, RotateCcw, Play } from 'lucide-react';
import TopLayerDialog from './TopLayerDialog';
import { getChallengeForSkill, runChallengeInSandbox } from '../codeArenaChallenges.js';

function formatResultValue(val) {
  if (val === undefined) return 'undefined';
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function CodeArenaContent({ jobTitle, skillsToProve, userName, onClose, onComplete }) {
  const challenge = useMemo(
    () => getChallengeForSkill(skillsToProve || jobTitle),
    [skillsToProve, jobTitle]
  );

  const [code, setCode] = useState(
    () => `// CodePerfect Sandbox • ${userName}\n// Target Skill: ${skillsToProve || jobTitle}\n\n${challenge.starterCode}\n`
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [runReport, setRunReport] = useState(null); // { passed, error, results }

  const completeTimerRef = useRef(null);
  const isUnmountedRef = useRef(false);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      if (completeTimerRef.current) clearTimeout(completeTimerRef.current);
    };
  }, []);

  const handleReset = () => {
    if (isVerifying || runReport?.passed) return;
    setCode(
      `// CodePerfect Sandbox • ${userName}\n// Target Skill: ${skillsToProve || jobTitle}\n\n${challenge.starterCode}\n`
    );
    setRunReport(null);
  };

  const handleVerify = async () => {
    if (isVerifying || runReport?.passed || !code.trim()) return;
    setIsVerifying(true);
    setRunReport(null);

    const outcome = await runChallengeInSandbox(code, challenge.tests);
    if (isUnmountedRef.current) return;

    setIsVerifying(false);
    setRunReport(outcome);

    if (outcome.passed) {
      completeTimerRef.current = setTimeout(() => {
        if (!isUnmountedRef.current) {
          onComplete();
        }
      }, 1300);
    }
  };

  const lineCount = Math.max(16, code.split('\n').length);

  return (
    <div className="bg-[#FFFDFB] dark:bg-[#311E42] w-full h-[88dvh] max-h-[820px] rounded-3xl border border-[#E8DCE3] dark:border-[#4E3266] shadow-2xl flex flex-col overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#E8DCE3] dark:border-[#4E3266] bg-[#F5EFF2] dark:bg-[#261734]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full bg-[#FF2A54]"></span>
            <span className="w-3 h-3 rounded-full bg-[#FF9B00]"></span>
            <span className="w-3 h-3 rounded-full bg-[#06B6D4] dark:bg-[#00F0FF]"></span>
          </div>
          <h1 id="codeArenaTitle" className="font-mono text-xs font-bold text-[#5E445A] dark:text-[#DFC9D8] tracking-widest uppercase truncate">
            Arena / {jobTitle} — {challenge.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={isVerifying || runReport?.passed}
            aria-label="Reset challenge code"
            title="Reset Starter Code"
            className="p-2 rounded-xl bg-[#FFFDFB] dark:bg-[#3D2652] text-[#5E445A] dark:text-[#DFC9D8] border border-[#E8DCE3] dark:border-[#6B4680] hover:text-[#2B1729] dark:hover:text-[#FDF8FA] transition-colors disabled:opacity-50 cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleVerify}
            autoFocus
            disabled={isVerifying || runReport?.passed || !code.trim()}
            className="flex items-center gap-1.5 px-4 sm:px-5 py-2 bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] rounded-xl text-xs font-bold tracking-wide hover:bg-[#BE123C] hover:text-white dark:hover:bg-[#BE123C] dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer min-h-[36px]"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isVerifying ? 'Executing...' : runReport?.passed ? 'Verified!' : 'Run Tests'}</span>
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

      {/* Challenge Brief */}
      <div className="px-4 sm:px-6 py-3 bg-[#FFF0F4]/55 dark:bg-[#2B1739] border-b border-[#E8DCE3] dark:border-[#4E3266]">
        <p className="text-xs sm:text-sm text-[#2B1729] dark:text-[#FDF8FA] leading-relaxed">
          <strong className="font-mono text-[11px] uppercase tracking-wider text-[#BE123C] dark:text-[#FDA4AF] mr-2">
            JS Sandbox Task:
          </strong>
          {challenge.prompt}
        </p>
      </div>

      {/* Scrollable Editor Area */}
      <div className="flex-grow flex relative bg-[#FAF7F5] dark:bg-[#1E1228] overflow-auto custom-scrollbar min-h-[200px]">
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
          onChange={(e) => {
            setCode(e.target.value);
            if (runReport && !runReport.passed) setRunReport(null);
          }}
          spellCheck="false"
        />

        {/* Overlay Result */}
        {runReport?.passed && (
          <div className="absolute inset-0 bg-[#FFF0F4]/95 dark:bg-[#2D183D]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in z-20">
            <div className="w-20 h-20 bg-[#FBBF24]/15 rounded-full flex items-center justify-center border border-[#FBBF24]/40 mb-4 shadow-[0_0_30px_rgba(251,191,36,0.28)]">
              <CheckCircle2 className="w-10 h-10 text-[#BE123C] dark:text-[#FBBF24]" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1729] dark:text-[#FDF8FA] mb-2">
              {challenge.tests.length}/{challenge.tests.length} Tests Passed
            </h2>
            <p className="text-[#BE123C] dark:text-[#FDA4AF] font-semibold text-sm sm:text-base">
              Verified in isolated Web Worker sandbox and saved to your matrix.
            </p>
          </div>
        )}
      </div>

      {/* Live Sandbox Test Runner Output */}
      <div className="px-4 sm:px-6 py-3 bg-[#F5EFF2] dark:bg-[#261734] border-t border-[#E8DCE3] dark:border-[#4E3266] max-h-44 overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5E445A] dark:text-[#DFC9D8]">
            Sandbox Assertion Suite ({challenge.tests.length} cases)
          </span>
          {runReport && !runReport.passed && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#BE123C] dark:text-[#FDA4AF]">
              Fix failing assertions and re-run
            </span>
          )}
        </div>

        {runReport?.error && (
          <div className="mb-2 flex items-start gap-2 rounded-xl bg-[#FFF0F4] dark:bg-[#49223B] border border-[#F5C6D4] dark:border-[#7B3E5E] px-3 py-2 text-xs text-[#BE123C] dark:text-[#FDA4AF] font-mono">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{runReport.error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {challenge.tests.map((testCase, idx) => {
            const res = runReport?.results?.[idx];
            const stateClass = !res
              ? 'bg-[#FFFDFB] dark:bg-[#311E42] border-[#E8DCE3] dark:border-[#4E3266]'
              : res.passed
              ? 'bg-[#FEF3C7]/75 dark:bg-[#432E24]/70 border-[#FDE68A] dark:border-[#7D5736]'
              : 'bg-[#FFF0F4] dark:bg-[#49223B] border-[#F5C6D4] dark:border-[#7B3E5E]';

            return (
              <div key={testCase.label} className={`rounded-xl border px-3 py-2 text-xs ${stateClass}`}>
                <div className="flex items-center justify-between gap-2 font-semibold text-[#2B1729] dark:text-[#FDF8FA]">
                  <span className="truncate">{testCase.label}</span>
                  <span className="font-mono text-[10px] uppercase shrink-0">
                    {!res ? 'Ready' : res.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
                {res && !res.passed && (
                  <p className="font-mono text-[10px] text-[#BE123C] dark:text-[#FDA4AF] mt-1 break-all">
                    Expected {formatResultValue(res.expected)} • Got {formatResultValue(res.actual)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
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
