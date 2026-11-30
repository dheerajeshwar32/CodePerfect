import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, Target, Rocket, Shield, Activity, ArrowUpRight, Cpu } from 'lucide-react';

export default function AICareerCoach({
  onClose,
  userProfile,
  jobMatches = [],
  verifiedCount = 1,
  isDarkMode = false,
  onInitiateTraining,
}) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 650);
    return () => clearTimeout(timer);
  }, []);

  const insights = useMemo(() => {
    const exp = Number(userProfile?.experienceYears) || 3;
    const skillCount = Array.isArray(userProfile?.skills) ? userProfile.skills.length : 3;
    const rawPercentile = 78 + Math.min(10, Math.round(exp * 1.4)) + Math.min(7, skillCount) + Math.min(3, verifiedCount);
    const percentile = Math.max(75, Math.min(98, rawPercentile));

    const recommendedSkill =
      jobMatches?.[0]?.skills?.find(
        (s) => !(userProfile?.skills || []).some((us) => us.toLowerCase() === s.toLowerCase())
      ) || 'Distributed Systems';

    const enterpriseMap = new Map();
    if (Array.isArray(jobMatches)) {
      jobMatches.forEach((job) => {
        if (job.company && !enterpriseMap.has(job.company)) {
          const pct =
            typeof job.matchScore === 'number'
              ? job.matchScore
              : Math.max(76, Math.min(98, Math.round((job.score || 0.82) * 100)));
          enterpriseMap.set(job.company, pct);
        }
      });
    }

    const palette = isDarkMode ? ['#FB7185', '#FBBF24', '#C084FC'] : ['#BE123C', '#D97706', '#7E22CE'];

    const fallbackCompanies = [
      { name: 'Apple', match: Math.min(97, percentile - 5), circleColor: palette[0] },
      { name: 'Google', match: Math.min(98, percentile - 2), circleColor: palette[1] },
      { name: 'Meta', match: Math.min(99, percentile + 1), circleColor: palette[2] },
    ];

    const dynamicCompanies =
      enterpriseMap.size >= 3
        ? Array.from(enterpriseMap.entries())
            .slice(0, 3)
            .map(([name, match], idx) => ({ name, match, circleColor: palette[idx] }))
        : fallbackCompanies;

    return { percentile, recommendedSkill, companies: dynamicCompanies };
  }, [userProfile, jobMatches, verifiedCount, isDarkMode]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col font-sans animate-in fade-in">
      {/* Live Analysis Back-Header in Main Content Flow */}
      <div className="max-w-5xl w-full mx-auto pt-2 pb-6 px-1 sm:px-0 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-[#FFFDFB] dark:bg-[#311E42] hover:bg-[#FFF0F4] dark:hover:bg-[#3D2652] transition-colors text-[#2B1729] dark:text-[#FDF8FA] border border-[#E8DCE3] dark:border-[#6B4680] shadow-xs cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#BE123C] dark:bg-[#FB7185] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#BE123C] dark:bg-[#FB7185]"></span>
          </span>
          <span className="font-mono text-xs font-bold text-[#BE123C] dark:text-[#FDA4AF] uppercase tracking-widest">
            Live Analysis
          </span>
          <span className="text-[#B291AA] dark:text-[#7A5E75]">/</span>
          <span className="text-sm font-semibold text-[#2B1729] dark:text-[#FDF8FA]">AI Career Coach</span>
        </div>
      </div>

      {loading ? (
        <div className="w-full max-w-5xl mx-auto flex flex-col items-center justify-center py-20 relative">
          <Cpu className="w-12 h-12 text-[#BE123C] dark:text-[#FB7185] animate-bounce mb-4" />
          <h2 className="font-display text-2xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-2">
            Analyzing Your Trajectory
          </h2>
          <p className="font-mono text-xs font-bold tracking-widest uppercase text-[#7A5E75] dark:text-[#B291AA] animate-pulse">
            Computing career pathways...
          </p>
        </div>
      ) : (
        <div className="w-full max-w-5xl mx-auto animate-fade-in-up">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Global Ranking Spotlight Card */}
            <article className="col-span-1 md:col-span-2 kyc-spotlight-banner text-white border border-[#FB7185]/35 rounded-3xl p-6 sm:p-8 shadow-[0_22px_50px_-14px_rgba(43,23,41,0.48)] relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#FB7185]/20 blur-3xl" aria-hidden="true" />
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/15 text-[#FDA4AF]">
                    <Target className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">Global Percentile</h2>
                    <p className="font-mono text-[11px] font-bold tracking-wider uppercase text-[#DFC9D8]">
                      Among 2.4M Verified Engineers
                    </p>
                  </div>
                </div>

                <div className="flex items-end gap-5 sm:gap-6 mb-8">
                  <div className="text-6xl sm:text-7xl font-extrabold tracking-tight kyc-score-display leading-none">
                    {insights.percentile}
                    <span className="font-mono text-2xl font-bold text-[#DFC9D8] ml-1">
                      th
                    </span>
                  </div>
                  <div className="pb-2">
                    <div className="flex items-center gap-1.5 bg-[#FBBF24]/15 text-[#FDE68A] border border-[#FBBF24]/30 px-3 py-1 rounded-full text-xs font-semibold">
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#FBBF24]" /> +2% this month
                    </div>
                  </div>
                </div>

                <div className="w-full bg-white/10 h-3.5 rounded-full overflow-hidden border border-white/15 relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#FDA4AF] via-[#FB7185] to-[#FBBF24] rounded-full shadow-[0_0_16px_rgba(251,113,133,0.5)] transition-[width] duration-700"
                    style={{ width: `${insights.percentile}%` }}
                  ></div>
                </div>
              </div>
            </article>

            {/* AI Recommendation Strategy */}
            <article className="col-span-1 kyc-card kyc-card-interactive border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#432E24] flex items-center justify-center border border-[#FDE68A] dark:border-[#7D5736] text-[#B45309] dark:text-[#FBBF24]">
                    <Rocket className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#2B1729] dark:text-[#FDF8FA]">AI Strategy</h2>
                </div>

                <p className="text-[#5E445A] dark:text-[#DFC9D8] text-sm leading-relaxed mb-6 font-normal">
                  To breach the <strong className="text-[#2B1729] dark:text-[#FDF8FA] font-semibold">99th percentile</strong> and unlock elite $300k+ enterprise roles, our coach recommends:
                </p>

                <ul className="space-y-4">
                  <li className="flex gap-3">
                    <Shield className="w-5 h-5 text-[#BE123C] dark:text-[#FDA4AF] shrink-0 mt-0.5" />
                    <span className="text-sm text-[#5E445A] dark:text-[#DFC9D8]">
                      Complete the <span className="text-[#2B1729] dark:text-[#FDF8FA] font-medium">{insights.recommendedSkill} Code Arena</span>.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <Activity className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
                    <span className="text-sm text-[#5E445A] dark:text-[#DFC9D8]">
                      Practice mock technical rounds in the Voice Interview studio.
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onInitiateTraining?.(insights.recommendedSkill)}
                className="w-full py-3.5 mt-6 kyc-cta-gradient hover:brightness-105 text-white font-semibold rounded-2xl shadow-[0_8px_22px_rgba(190,18,60,0.3)] transition-transform active:scale-[0.98] cursor-pointer text-sm min-h-[44px]"
              >
                Initiate Training
              </button>
            </article>

            {/* Enterprise Compatibility Matrix */}
            <article className="col-span-1 md:col-span-3 kyc-card border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-6">
                Enterprise Compatibility
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {insights.companies.map((company) => (
                  <div
                    key={company.name}
                    className="bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] rounded-2xl p-5 flex items-center justify-between hover:border-[#BE123C]/40 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <h3 className="font-display text-xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-0.5 truncate">
                        {company.name}
                      </h3>
                      <div className="font-mono text-[10px] font-bold tracking-wider uppercase text-[#7A5E75] dark:text-[#B291AA]">
                        Role Fit Index
                      </div>
                    </div>
                    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-[#E8DCE3] dark:text-[#4E3266]"
                          strokeWidth="3"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          strokeWidth="3"
                          strokeDasharray={`${company.match}, 100`}
                          stroke={company.circleColor}
                          strokeLinecap="round"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <span className="absolute font-mono text-xs font-bold text-[#2B1729] dark:text-[#FDF8FA] tabular-nums">
                        {company.match}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
