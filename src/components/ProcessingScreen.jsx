import { Cpu, Layers, Sparkles } from 'lucide-react';

const STAGES = [
  { icon: Cpu, label: 'Tokenizing Skills Profile' },
  { icon: Layers, label: 'Projecting 384-D Vector Embedding' },
  { icon: Sparkles, label: 'Scoring 174 Engineering Roles' },
];

export default function ProcessingScreen({ onCancel }) {
  return (
    <div className="kyc-card max-w-2xl w-full mx-auto mt-10 sm:mt-16 p-8 sm:p-12 rounded-3xl border border-[#DCE6FA] dark:border-[#2C3770] text-center flex flex-col items-center relative overflow-hidden animate-fade-in-up">
      {/* Orbital Pulse */}
      <div className="relative w-20 h-20 flex items-center justify-center mb-8">
        <div className="absolute inset-0 rounded-full border-2 border-[#C7D4FF] dark:border-[#3D4B94] border-t-[#5268FF] animate-spin"></div>
        <div className="w-12 h-12 rounded-2xl kyc-cta-gradient flex items-center justify-center text-white shadow-[0_8px_24px_rgba(82,104,255,0.4)]">
          <Cpu className="w-6 h-6" />
        </div>
      </div>

      <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2D325A] dark:text-[#F0F4FF] mb-3 tracking-tight">
        Analyzing Profile Vectors
      </h2>
      <p className="text-[#4F5783] dark:text-[#B3C0EB] text-base mb-8 leading-relaxed font-normal max-w-md">
        Matching your capabilities privately on-device with cosine similarity across our career matrix.
      </p>

      <div className="w-full max-w-md space-y-2.5 mb-8 text-left">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.label}
              className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F4F7FF] dark:bg-[#141A3B] border border-[#DCE6FA] dark:border-[#2C3770]"
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-[#5268FF] dark:text-[#9DB0FF] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-[#2D325A] dark:text-[#F0F4FF]">
                  {stage.label}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5268FF] dark:text-[#9DB0FF] animate-pulse">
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
          className="text-[11px] font-bold text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#5268FF] dark:hover:text-white uppercase tracking-widest transition-colors bg-[#EEF2FF] dark:bg-[#242D61] hover:bg-[#E0E7FF] dark:hover:bg-[#2E3978] px-6 py-2.5 rounded-full border border-[#DCE6FA] dark:border-[#3D4B94] cursor-pointer min-h-[36px]"
        >
          Cancel &amp; Edit Skills
        </button>
      )}
    </div>
  );
}
