import { Cpu, Layers, Sparkles } from 'lucide-react';

const STAGES = [
  { icon: Cpu, label: 'Tokenizing Skills Profile' },
  { icon: Layers, label: 'Projecting 384-D Vector Embedding' },
  { icon: Sparkles, label: 'Scoring 174 Engineering Roles' },
];

export default function ProcessingScreen({ onCancel }) {
  return (
    <div className="kyc-card max-w-2xl w-full mx-auto mt-10 sm:mt-16 p-8 sm:p-12 rounded-3xl border border-[#E3DFD3] dark:border-[#2A5E56] text-center flex flex-col items-center relative overflow-hidden animate-fade-in-up">
      {/* Orbital Pulse */}
      <div className="relative w-20 h-20 flex items-center justify-center mb-8">
        <div className="absolute inset-0 rounded-full border-2 border-[#BCE3DC] dark:border-[#35776D] border-t-[#0F766E] dark:border-t-[#2DD4BF] animate-spin"></div>
        <div className="w-12 h-12 rounded-2xl kyc-cta-gradient flex items-center justify-center text-white shadow-[0_8px_24px_rgba(15,118,110,0.34)]">
          <Cpu className="w-6 h-6" />
        </div>
      </div>

      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#123934] dark:text-[#F1FAF7] mb-3 tracking-tight">
        Analyzing Profile Vectors
      </h2>
      <p className="text-[#3B5B56] dark:text-[#B6DCD4] text-base mb-8 leading-relaxed font-normal max-w-[46ch]">
        Matching your capabilities privately on-device with cosine similarity across our career matrix.
      </p>

      <div className="w-full max-w-md space-y-2.5 mb-8 text-left">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.label}
              className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F0EDE4] dark:bg-[#173D38] border border-[#E3DFD3] dark:border-[#2A5E56]"
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-[#123934] dark:text-[#F1FAF7]">
                  {stage.label}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0F766E] dark:text-[#5EEAD4] animate-pulse">
                0{idx + 1}
              </span>
            </div>
          );
        })}
      </div>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="font-mono text-[11px] font-bold text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#0F766E] dark:hover:text-[#5EEAD4] uppercase tracking-widest transition-colors bg-[#F0EDE4] dark:bg-[#1D4640] hover:bg-[#E7F6F3] dark:hover:bg-[#23564F] px-6 py-2.5 rounded-full border border-[#E3DFD3] dark:border-[#35776D] cursor-pointer min-h-[36px]"
        >
          Cancel &amp; Edit Skills
        </button>
      )}
    </div>
  );
}
