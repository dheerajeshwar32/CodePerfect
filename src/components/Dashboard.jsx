import React, { useMemo, useState, lazy, Suspense } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { Briefcase, TrendingUp, Award, Zap, Code, Star, Mic, CheckCircle2, X, Sparkles } from 'lucide-react';
import { hasSkill } from '../matcher.js';
import TopLayerDialog from './TopLayerDialog';

const CodeArena = lazy(() => import('./CodeArena'));
const VoiceInterview = lazy(() => import('./VoiceInterview'));
const AICareerCoach = lazy(() => import('./AICareerCoach'));

const DEFAULT_PROFILE = {
  summary: 'Experienced professional seeking high-impact opportunities in software engineering.',
  experienceYears: 3,
  skills: ['React', 'JavaScript', 'Problem Solving'],
};

export default function Dashboard({ userProfile, jobMatches = [], onBack, user, isDarkMode = false }) {
  const [testingSkill, setTestingSkill] = useState(null);
  const [viewingSkill, setViewingSkill] = useState(null);
  const [verifiedSkills, setVerifiedSkills] = useState(['React Developer']);
  const [showVoiceInterview, setShowVoiceInterview] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);

  const profile = userProfile || DEFAULT_PROFILE;
  const hasMatches = Array.isArray(jobMatches) && jobMatches.length > 0;
  const userName = user ? user.displayName || user.email?.split('@')[0] || 'Authenticated User' : 'Guest User';

  const topJob = hasMatches ? jobMatches[0] : null;
  const topMatchPct = useMemo(() => {
    if (!topJob) return 92;
    const raw = Math.round((topJob.score || 0.86) * 100);
    return Math.max(75, Math.min(99, raw));
  }, [topJob]);

  // Generate salary trajectory based on matched jobs or defaults
  const salaryData = useMemo(() => {
    let baseSalary = 95000;
    if (hasMatches) {
      const salaries = jobMatches
        .map((j) => {
          const match = j.salary?.match(/\$(\d+)[kK]/);
          return match ? parseInt(match[1], 10) * 1000 : null;
        })
        .filter(Boolean);
      if (salaries.length > 0) {
        baseSalary = Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length);
      }
    }

    return [
      { year: '2024', expected: Math.round(baseSalary * 0.9) },
      { year: '2025', expected: baseSalary },
      { year: '2026', expected: Math.round(baseSalary * 1.15) },
      { year: '2027', expected: Math.round(baseSalary * 1.35) },
      { year: '2028', expected: Math.round(baseSalary * 1.6) },
    ];
  }, [jobMatches, hasMatches]);

  // Synchronized skill dimensions driving BOTH progress bars and the radar chart
  const skillData = useMemo(() => {
    const skillsList = Array.isArray(profile.skills) ? profile.skills : [];
    const skillsBlob = skillsList.join(', ');
    const yrs = Math.min(15, Math.max(1, Number(profile.experienceYears) || 3));
    const verifiedBonus = Math.min(18, (verifiedSkills.length - 1) * 6);

    const frontendKeywords = ['React', 'TypeScript', 'JavaScript', 'CSS', 'Tailwind CSS', 'Next.js', 'UI/UX', 'HTML'];
    const backendKeywords = ['Python', 'Node.js', 'Go', 'Java', 'C++', 'SQL', 'PostgreSQL', 'GraphQL'];
    const systemsKeywords = ['Docker', 'Kubernetes', 'AWS', 'Distributed Systems', 'CI/CD', 'Terraform', 'Linux'];

    const countHits = (keys) => keys.filter((k) => hasSkill(k, skillsBlob)).length;
    const feHits = countHits(frontendKeywords);
    const beHits = countHits(backendKeywords);
    const sysHits = countHits(systemsKeywords);

    const clamp = (val) => Math.max(25, Math.min(100, Math.round(val)));

    return [
      {
        subject: 'Frontend',
        A: clamp(50 + feHits * 11 + (verifiedSkills.some((s) => /react|frontend/i.test(s)) ? 12 : 0)),
        fullMark: 100,
        barColor: 'bg-[#5268FF]',
      },
      {
        subject: 'Backend',
        A: clamp(40 + beHits * 12 + yrs * 3),
        fullMark: 100,
        barColor: 'bg-[#10B981]',
      },
      {
        subject: 'System Design',
        A: clamp(35 + sysHits * 12 + yrs * 5 + verifiedBonus),
        fullMark: 100,
        barColor: 'bg-[#6366F1]',
      },
      {
        subject: 'Soft Skills',
        A: clamp(72 + Math.min(20, yrs * 3)),
        fullMark: 100,
        barColor: 'bg-[#0EA5E9]',
      },
      {
        subject: 'Leadership',
        A: clamp(38 + yrs * 7 + verifiedBonus),
        fullMark: 100,
        barColor: 'bg-[#3B82F6]',
      },
    ];
  }, [profile, verifiedSkills]);

  const handleTestComplete = () => {
    if (testingSkill) {
      setVerifiedSkills((prev) => (prev.includes(testingSkill) ? prev : [...prev, testingSkill]));
      setTestingSkill(null);
    }
  };

  if (showAICoach) {
    return (
      <div className="flex-grow w-full max-w-5xl mx-auto flex flex-col pt-2 sm:pt-4 relative animate-in fade-in">
        <Suspense
          fallback={
            <div className="flex-grow flex flex-col items-center justify-center p-12">
              <div className="w-10 h-10 border-2 border-[#DCE6FA] dark:border-[#2C3770] border-t-[#5268FF] rounded-full animate-spin mb-4"></div>
              <span className="text-xs font-semibold text-[#5A628A] dark:text-[#B3C0EB] tracking-widest uppercase">
                Loading AI Coach...
              </span>
            </div>
          }
        >
          <AICareerCoach
            onClose={() => setShowAICoach(false)}
            userProfile={profile}
            jobMatches={jobMatches}
            verifiedCount={verifiedSkills.length}
            onInitiateTraining={(skillName) => {
              setShowAICoach(false);
              setTestingSkill(skillName);
            }}
          />
        </Suspense>
      </div>
    );
  }

  const primaryBars = [skillData[0], skillData[2], skillData[4]];

  return (
    <div className="flex-grow w-full max-w-7xl mx-auto flex flex-col pt-2 sm:pt-6 relative animate-fade-in-up">
      <Suspense fallback={null}>
        <CodeArena
          open={Boolean(testingSkill)}
          jobTitle={testingSkill || ''}
          skillsToProve={testingSkill || ''}
          userName={userName}
          onClose={() => setTestingSkill(null)}
          onComplete={handleTestComplete}
        />
      </Suspense>

      <Suspense fallback={null}>
        <VoiceInterview
          open={showVoiceInterview}
          jobTitle={topJob?.title || 'Senior Software Engineer'}
          onClose={() => setShowVoiceInterview(false)}
        />
      </Suspense>

      <TopLayerDialog
        open={Boolean(viewingSkill)}
        onClose={() => setViewingSkill(null)}
        labelledBy="verifiedSkillModalTitle"
        className="w-full max-w-md"
      >
        {viewingSkill && (
          <div className="bg-white dark:bg-[#1B224B] border border-[#DCE6FA] dark:border-[#334185] rounded-3xl w-full p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setViewingSkill(null)}
              autoFocus
              aria-label="Close certificate preview"
              className="absolute top-5 right-5 p-2 rounded-full bg-[#EEF2FF] dark:bg-[#242D61] text-[#5A628A] dark:text-[#B3C0EB] hover:text-[#2D325A] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-5">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Verified Arena Proof
            </span>
            <h1 id="verifiedSkillModalTitle" className="text-2xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mt-1 mb-3">
              {viewingSkill}
            </h1>
            <p className="text-sm text-[#4F5783] dark:text-[#B3C0EB] leading-relaxed mb-6">
              Validated for <strong className="text-[#2D325A] dark:text-[#F0F4FF]">{userName}</strong> in the Live Code Arena sandbox. Ready to include on your matched applications.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const s = viewingSkill;
                  setViewingSkill(null);
                  setTestingSkill(s);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#E0E7FF] dark:hover:bg-[#2E3978] transition-colors"
              >
                Retake Challenge
              </button>
              <button
                type="button"
                onClick={() => setViewingSkill(null)}
                className="py-2.5 px-5 rounded-xl bg-[#F4F7FF] dark:bg-[#141A3B] text-[#2D325A] dark:text-[#F0F4FF] border border-[#DCE6FA] dark:border-[#2C3770] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#EEF2FF] dark:hover:bg-[#242D61] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </TopLayerDialog>

      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-5">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="group flex items-center gap-2 text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#5268FF] transition-colors mb-2.5 text-xs font-semibold uppercase tracking-widest cursor-pointer"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
            </svg>
            {hasMatches ? 'Back to Matches' : 'Back to Skill Input'}
          </button>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#2D325A] dark:text-[#F0F4FF] tracking-tight">
            Spatial Dashboard
          </h1>
        </div>

        {/* Feature Buttons */}
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowAICoach(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white dark:bg-[#1B224B] hover:bg-[#EEF2FF] dark:hover:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94] font-semibold px-5 py-3 rounded-2xl transition-all shadow-xs cursor-pointer min-h-[44px]"
          >
            <Star className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm whitespace-nowrap">AI Career Coach</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if ('speechSynthesis' in window) {
                const unlockAudio = new SpeechSynthesisUtterance('');
                window.speechSynthesis.speak(unlockAudio);
              }
              setShowVoiceInterview(true);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 kyc-cta-gradient hover:brightness-105 text-white font-semibold px-5 py-3 rounded-2xl shadow-[0_8px_22px_rgba(82,104,255,0.34)] transition-transform active:scale-[0.98] cursor-pointer min-h-[44px]"
          >
            <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm whitespace-nowrap">Voice Interview</span>
          </button>
        </div>
      </div>

      {/* Velvety Dusk Navy Executive Telemetry Banner */}
      <section className="kyc-velvet-banner rounded-3xl p-6 sm:p-8 mb-6 border border-[#5268FF]/40 shadow-[0_20px_50px_-14px_rgba(45,50,90,0.45)] text-white relative overflow-hidden isolate">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#5268FF]/25 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-widest text-[#C7D4FF] mb-3">
              <Sparkles className="w-3 h-3 text-[#38BDF8]" />
              <span>Executive Career Intelligence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1.5">
              {topJob ? `Best Fit: ${topJob.title}` : `Welcome back, ${userName}`}
            </h2>
            <p className="text-sm text-[#D5E0FF] max-w-xl leading-relaxed">
              {topJob
                ? `${topJob.company} • ${topJob.location} — ${topJob.salary}`
                : 'Run a resume scan or quick-try stack to populate live enterprise salary and match benchmarks.'}
            </p>
          </div>
          <div className="flex items-center md:justify-end gap-6">
            <div className="text-left md:text-right">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#B3C0EB]">
                Role Match Score
              </span>
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight chromatic-accent">
                {topMatchPct}%
              </span>
            </div>
            <div className="h-12 w-px bg-white/15 hidden sm:block" />
            <div className="text-left md:text-right">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#B3C0EB]">
                Arena Proofs
              </span>
              <span className="text-3xl sm:text-4xl font-extrabold text-white">
                {verifiedSkills.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Profile Card */}
        <article className="lg:col-span-1 kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-7 sm:p-8 h-full">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] dark:bg-[#242D61] flex items-center justify-center text-[#5268FF] dark:text-[#9DB0FF] mb-6 border border-[#C7D4FF] dark:border-[#3D4B94]">
            <Star className="w-6 h-6" />
          </div>

          <h2 className="text-2xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-2">Profile Overview</h2>
          <p className="text-[#4F5783] dark:text-[#B3C0EB] leading-relaxed font-normal mb-6 text-sm sm:text-base">
            {profile.summary || 'Your parsed resume summary appears here after local skill verification.'}
          </p>

          <div className="space-y-4 border-t border-[#E6ECFC] dark:border-[#2C3770] pt-6">
            <div>
              <span className="block text-[10px] uppercase tracking-widest text-[#5A628A] dark:text-[#8A99CF] font-bold mb-1">
                Experience Level
              </span>
              <span className="text-[#2D325A] dark:text-[#F0F4FF] font-semibold">
                {profile.experienceYears ? `${profile.experienceYears}+ Years` : 'Mid-Senior Level'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-widest text-[#5A628A] dark:text-[#8A99CF] font-bold mb-1">
                Top Skills Extracted
              </span>
              <div className="flex flex-wrap gap-2 mt-2 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
                {profile.skills &&
                  profile.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="text-xs font-medium bg-[#F4F7FF] dark:bg-[#141A3B] text-[#2D325A] dark:text-[#F0F4FF] border border-[#DCE6FA] dark:border-[#2C3770] px-2.5 py-1 rounded-lg"
                    >
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </article>

        {/* Skill Matrix Radar */}
        <article className="lg:col-span-2 kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-7 sm:p-8 h-full flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
          <div className="flex-1 w-full relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold text-[#2D325A] dark:text-[#F0F4FF]">Spatial Skill Matrix</h2>
              <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-widest uppercase bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94]">
                Live Data
              </span>
            </div>
            <p className="text-[#4F5783] dark:text-[#B3C0EB] text-sm font-normal mb-8 max-w-sm">
              Dimensional breakdown synchronized with your active profile and verified skills.
            </p>

            <div className="space-y-4">
              {primaryBars.map((dim) => (
                <div key={dim.subject} className="flex items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm font-semibold text-[#4F5783] dark:text-[#B3C0EB] uppercase tracking-wider">
                    {dim.subject}
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 sm:w-44 h-2 bg-[#EEF2FF] dark:bg-[#141A3B] rounded-full overflow-hidden border border-[#DCE6FA] dark:border-[#2C3770]">
                      <div
                        className={`h-full ${dim.barColor} rounded-full transition-[width] duration-700`}
                        style={{ width: `${dim.A}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-[#2D325A] dark:text-[#F0F4FF] w-9 text-right">
                      {dim.A}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full md:w-[340px] h-[280px] relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={skillData}>
                <PolarGrid stroke={isDarkMode ? 'rgba(157,176,255,0.22)' : 'rgba(82,104,255,0.18)'} />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: isDarkMode ? '#D5E0FF' : '#4F5783', fontSize: 11, fontWeight: 500 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Skills" dataKey="A" stroke="#5268FF" fill="#5268FF" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Salary Trajectory Area Chart */}
        <article className="kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-7 sm:p-8 relative w-full">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-1">Salary Trajectory</h2>
              <p className="text-xs text-[#5A628A] dark:text-[#8A99CF] uppercase tracking-widest font-bold">
                Based on Matched Market Demand
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salaryData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <defs>
                  <linearGradient id="kycSalaryFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDarkMode ? 'rgba(157,176,255,0.12)' : 'rgba(45,50,90,0.08)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="year"
                  stroke={isDarkMode ? '#B3C0EB' : '#5A628A'}
                  tick={{ fill: isDarkMode ? '#B3C0EB' : '#5A628A', fontSize: 12 }}
                  dy={10}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDarkMode ? '#B3C0EB' : '#5A628A'}
                  tick={{ fill: isDarkMode ? '#B3C0EB' : '#5A628A', fontSize: 12 }}
                  tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: isDarkMode ? '#1B224B' : '#FFFFFF',
                    borderColor: isDarkMode ? '#3D4B94' : '#DCE6FA',
                    borderRadius: '12px',
                    boxShadow: isDarkMode ? '0 10px 25px rgba(18,23,53,0.6)' : '0 10px 25px rgba(45,50,90,0.12)',
                  }}
                  labelStyle={{
                    color: isDarkMode ? '#B3C0EB' : '#5A628A',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                  itemStyle={{
                    color: isDarkMode ? '#F0F4FF' : '#2D325A',
                    fontWeight: 'bold',
                  }}
                  formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Projected Comp']}
                />
                <Area
                  type="monotone"
                  dataKey="expected"
                  stroke="#10B981"
                  strokeWidth={3.5}
                  fill="url(#kycSalaryFill)"
                  dot={{ r: 5, fill: '#10B981', stroke: isDarkMode ? '#1B224B' : '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 7 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Proof of Work Matrix */}
        <article className="kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770] rounded-3xl p-7 sm:p-8 relative overflow-hidden h-full w-full">
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div>
              <h2 className="text-xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-1">Proof of Work Matrix</h2>
              <p className="text-xs text-[#5A628A] dark:text-[#8A99CF] uppercase tracking-widest font-bold">
                Verified Skills
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#EEF2FF] dark:bg-[#242D61] flex items-center justify-center text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94]">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-4 relative z-10">
            {verifiedSkills.map((skill, i) => (
              <div
                key={`v-${i}`}
                className="bg-[#F4F7FF] dark:bg-[#141A3B] border border-[#DCE6FA] dark:border-[#2C3770] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#5268FF]/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-[#EEF2FF] dark:bg-[#242D61] border border-[#C7D4FF] dark:border-[#3D4B94] flex items-center justify-center text-[#5268FF] dark:text-[#9DB0FF]">
                    <Code className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#2D325A] dark:text-[#F0F4FF] text-base sm:text-lg truncate">
                      {skill}
                    </h3>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest mt-0.5 flex items-center gap-1">
                      <Zap className="w-3 h-3 shrink-0" /> Verified via Arena
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingSkill(skill)}
                  className="shrink-0 text-[#4F5783] dark:text-[#B3C0EB] hover:text-[#2D325A] dark:hover:text-white px-3.5 py-2 rounded-lg bg-white dark:bg-[#242D61] border border-[#DCE6FA] dark:border-[#3D4B94] transition-colors text-xs font-bold uppercase tracking-widest cursor-pointer min-h-[36px]"
                >
                  View
                </button>
              </div>
            ))}

            {profile.skills &&
              profile.skills
                .filter((s) => !verifiedSkills.includes(s))
                .slice(0, 3)
                .map((skill, i) => (
                  <div
                    key={`uv-${i}`}
                    className="bg-[#F4F7FF]/75 dark:bg-[#141A3B]/75 border border-[#DCE6FA]/90 dark:border-[#2C3770] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#5268FF]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 shrink-0 rounded-xl bg-[#EEF2FF] dark:bg-[#1E2654] border border-[#DCE6FA] dark:border-[#2C3770] flex items-center justify-center text-[#5A628A] dark:text-[#8A99CF]">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#2D325A] dark:text-[#F0F4FF] text-base sm:text-lg truncate">
                          {skill}
                        </h3>
                        <p className="text-xs text-[#5A628A] dark:text-[#8A99CF] font-bold uppercase tracking-widest mt-0.5">
                          Unverified
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTestingSkill(skill)}
                      className="shrink-0 text-[#5268FF] dark:text-[#9DB0FF] hover:text-white px-4 py-2 rounded-lg bg-[#EEF2FF] dark:bg-[#242D61] hover:bg-[#5268FF] dark:hover:bg-[#5268FF] border border-[#C7D4FF] dark:border-[#3D4B94] transition-colors text-xs font-bold uppercase tracking-widest cursor-pointer min-h-[36px]"
                    >
                      Take Test
                    </button>
                  </div>
                ))}
          </div>
        </article>
      </div>
    </div>
  );
}
