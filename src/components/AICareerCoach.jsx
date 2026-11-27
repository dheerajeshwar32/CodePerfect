import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, Target, Rocket, Shield, Activity, ArrowUpRight, Cpu } from 'lucide-react';

export default function AICareerCoach({
  onClose,
  userProfile,
  jobMatches = [],
  verifiedCount = 1,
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
          const pct = Math.max(76, Math.min(98, Math.round((job.score || 0.82) * 100)));
          enterpriseMap.set(job.company, pct);
        }
      });
    }

    const fallbackCompanies = [
      { name: 'Apple', match: Math.min(97, percentile - 5), circleColor: '#5268FF' },
      { name: 'Google', match: Math.min(98, percentile - 2), circleColor: '#10B981' },
      { name: 'Meta', match: Math.min(99, percentile + 1), circleColor: '#0EA5E9' },
    ];

    const palette = ['#5268FF', '#10B981', '#0EA5E9'];
    const dynamicCompanies =
      enterpriseMap.size >= 3
        ? Array.from(enterpriseMap.entries())
            .slice(0, 3)
            .map(([name, match], idx) => ({ name, match, circleColor: palette[idx] }))
        : fallbackCompanies;

    return { percentile, recommendedSkill, companies: dynamicCompanies };
  }, [userProfile, jobMatches, verifiedCount]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col font-sans animate-in fade-in">
      {/* Live Analysis Back-Header in Main Content Flow */}
      <div className="max-w-5xl w-full mx-auto pt-2 pb-6 px-1 sm:px-0 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white dark:bg-[#242D61] hover:bg-[#EEF2FF] dark:hover:bg-[#2E3978] transition-colors text-[#2D325A] dark:text-[#F0F4FF] border border-[#DCE6FA] dark:border-[#3D4B94] shadow-xs cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
            Live Analysis
          </span>
          <span className="text-[#8A99CF] dark:text-[#5A628A]">/</span>
          <span className="text-sm font-semibold text-[#2D325A] dark:text-[#F0F4FF]">AI Career Coach</span>
        </div>
      </div>

      {loading ? (
        <div className="w-full max-w-5xl mx-auto flex flex-col items-center justify-center py-20 relative">
          <Cpu className="w-12 h-12 text-[#5268FF] animate-bounce mb-4" />
          <h2 className="text-2xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-2">Analyzing Your Trajectory</h2>
          <p className="text-xs font-bold tracking-widest uppercase text-[#5A628A] dark:text-[#B3C0EB] animate-pulse">
            Computing career pathways...
          </p>
        </div>
      ) : (
        <div className="w-full max-w-5xl mx-auto animate-fade-in-up">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Global Ranking Card */}
            <article className="col-span-1 md:col-span-2 kyc-velvet-banner text-white border border-[#5268FF]/40 rounded-3xl p-6 sm:p-8 shadow-[0_22px_50px_-14px_rgba(45,50,90,0.45)] relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#5268FF]/25 blur-3xl" aria-hidden="true" />
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/15 text-[#9DB0FF]">
                    <Target className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Global Percentile</h2>
                    <p className="text-[11px] font-bold tracking-wider uppercase text-[#B3C0EB]">
                      Among 2.4M Verified Engineers
                    </p>
                  </div>
                </div>

                <div className="flex items-end gap-5 sm:gap-6 mb-8">
                  <div className="text-6xl sm:text-7xl font-extrabold tracking-tight chromatic-accent leading-none">
                    {insights.percentile}
                    <span className="text-2xl font-bold text-[#C7D4FF] ml-1" style={{ textShadow: 'none' }}>
                      th
                    </span>
                  </div>
                  <div className="pb-2">
                    <div className="flex items-center gap-1.5 bg-emerald-400/15 text-emerald-200 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-semibold">
                      <ArrowUpRight className="w-3.5 h-3.5" /> +2% this month
                    </div>
                  </div>
                </div>

                <div className="w-full bg-white/10 h-3.5 rounded-full overflow-hidden border border-white/15 relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#5268FF] to-[#38BDF8] rounded-full shadow-[0_0_16px_rgba(56,189,248,0.6)] transition-[width] duration-700"
                    style={{ width: `${insights.percentile}%` }}
                  ></div>
                </div>
              </div>
            </article>

            {/* AI Recommendation Strategy */}
            <article className="col-span-1 kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#5268FF]/10 flex items-center justify-center border border-[#5268FF]/25 text-[#5268FF] dark:text-[#9DB0FF]">
                    <Rocket className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-[#2D325A] dark:text-[#F0F4FF]">AI Strategy</h2>
                </div>

                <p className="text-[#4F5783] dark:text-[#B3C0EB] text-sm leading-relaxed mb-6 font-normal">
                  To breach the <strong className="text-[#2D325A] dark:text-[#F0F4FF] font-semibold">99th percentile</strong> and unlock elite $300k+ enterprise roles, our coach recommends:
                </p>

                <ul className="space-y-4">
                  <li className="flex gap-3">
                    <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-[#4F5783] dark:text-[#B3C0EB]">
                      Complete the <span className="text-[#2D325A] dark:text-[#F0F4FF] font-medium">{insights.recommendedSkill} Code Arena</span>.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <Activity className="w-5 h-5 text-[#5268FF] dark:text-[#9DB0FF] shrink-0 mt-0.5" />
                    <span className="text-sm text-[#4F5783] dark:text-[#B3C0EB]">
                      Practice mock technical rounds in the Voice Interview studio.
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onInitiateTraining?.(insights.recommendedSkill)}
                className="w-full py-3.5 mt-6 kyc-cta-gradient hover:brightness-105 text-white font-semibold rounded-2xl shadow-[0_8px_22px_rgba(82,104,255,0.34)] transition-transform active:scale-[0.98] cursor-pointer text-sm min-h-[44px]"
              >
                Initiate Training
              </button>
            </article>

            {/* Enterprise Compatibility Matrix */}
            <article className="col-span-1 md:col-span-3 kyc-card border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-6">Enterprise Compatibility</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {insights.companies.map((company) => (
                  <div
                    key={company.name}
                    className="bg-[#F4F7FF] dark:bg-[#141A3B] border border-[#DCE6FA] dark:border-[#2C3770] rounded-2xl p-5 flex items-center justify-between hover:border-[#5268FF]/40 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <h3 className="text-xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-0.5 truncate">
                        {company.name}
                      </h3>
                      <div className="text-[10px] font-bold tracking-wider uppercase text-[#5A628A] dark:text-[#8A99CF]">
                        Role Fit Index
                      </div>
                    </div>
                    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-[#DCE6FA] dark:text-[#2C3770]"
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
                      <span className="absolute text-xs font-bold text-[#2D325A] dark:text-[#F0F4FF]">{company.match}%</span>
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
