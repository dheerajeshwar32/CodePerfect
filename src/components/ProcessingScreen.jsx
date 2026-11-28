import { Cpu, Layers, Sparkles } from 'lucide-react';

const STAGES = [
  { icon: Cpu, label: 'Tokenizing Skills Profile' },
  { icon: Layers, label: 'Projecting 384-D Vector Embedding' },
  { icon: Sparkles, label: 'Scoring 174 Engineering Roles' },
];

export default function ProcessingScreen({ onCancel }) {
  return (
    <div className="kyc-card max-w-2xl w-full mx-auto mt-10 sm:mt-16 p-8 sm:p-12 rounded-3xl border border-[#E8DCE3] dark:border-[#4E3266] text-center flex flex-col items-center relative overflow-hidden animate-fade-in-up">
      {/* Orbital Pulse */}
      <div className="relative w-20 h-20 flex items-center justify-center mb-8">
        <div className="absolute inset-0 rounded-full border-2 border-[#F5C6D4] dark:border-[#7B3E5E] border-t-[#BE123C] dark:border-t-[#FB7185] animate-spin"></div>
        <div className="w-12 h-12 rounded-2xl kyc-cta-gradient flex items-center justify-center text-white shadow-[0_8px_24px_rgba(190,18,60,0.34)]">
          <Cpu className="w-6 h-6" />
        </div>
      </div>

      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1729] dark:text-[#FDF8FA] mb-3 tracking-tight">
        Analyzing Profile Vectors
      </h2>
      <p className="text-[#5E445A] dark:text-[#DFC9D8] text-base mb-8 leading-relaxed font-normal max-w-[46ch]">
        Matching your capabilities privately on-device with cosine similarity across our career matrix.
      </p>

      <div className="w-full max-w-md space-y-2.5 mb-8 text-left">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.label}
              className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266]"
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-[#BE123C] dark:text-[#FDA4AF] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-[#2B1729] dark:text-[#FDF8FA]">
                  {stage.label}
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#BE123C] dark:text-[#FDA4AF] animate-pulse">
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
          className="font-mono text-[11px] font-bold text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] uppercase tracking-widest transition-colors bg-[#F5EFF2] dark:bg-[#3D2652] hover:bg-[#FFF0F4] dark:hover:bg-[#49223B] px-6 py-2.5 rounded-full border border-[#E8DCE3] dark:border-[#6B4680] cursor-pointer min-h-[36px]"
        >
          Cancel &amp; Edit Skills
        </button>
      )}
    </div>
  );
}
