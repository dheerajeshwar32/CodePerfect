export default function ProcessingScreen({ onCancel }) {
  return (
    <div className="max-w-2xl w-full mx-auto mt-12 sm:mt-20 p-8 sm:p-12 bg-white dark:bg-[#1B224B] rounded-3xl border border-[#DCE6FA] dark:border-[#2C3770] shadow-[0_10px_30px_-10px_rgba(45,50,90,0.08)] dark:shadow-[0_10px_40px_-10px_rgba(18,23,53,0.6)] text-center flex flex-col items-center relative overflow-hidden animate-fade-in-up">
      <div className="relative z-10 w-14 h-14 border-2 border-[#DCE6FA] dark:border-[#2C3770] border-t-[#5268FF] rounded-full animate-spin mb-8"></div>

      <h2 className="relative z-10 text-2xl sm:text-3xl font-extrabold text-[#2D325A] dark:text-[#F0F4FF] mb-3 tracking-tight">
        Analyzing Profile
      </h2>
      <p className="relative z-10 text-[#4F5783] dark:text-[#B3C0EB] text-base mb-8 leading-relaxed font-normal max-w-md">
        Matching your skills privately on-device to identify your strongest career opportunities...
      </p>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="relative z-10 text-[11px] font-bold text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#5268FF] dark:hover:text-white uppercase tracking-widest transition-colors bg-[#EEF2FF] dark:bg-[#242D61] hover:bg-[#E0E7FF] dark:hover:bg-[#2E3978] px-6 py-2.5 rounded-full border border-[#DCE6FA] dark:border-[#3D4B94] cursor-pointer min-h-[36px]"
        >
          Cancel &amp; Edit Skills
        </button>
      )}
    </div>
  );
}
