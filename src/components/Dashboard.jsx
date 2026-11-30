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

export default function Dashboard({
  userProfile,
  jobMatches = [],
  verifiedSkills: propVerifiedSkills,
  onSkillVerified,
  onBack,
  user,
  isDarkMode = false,
}) {
  const [testingSkill, setTestingSkill] = useState(null);
  const [viewingSkill, setViewingSkill] = useState(null);
  const [localVerifiedSkills, setLocalVerifiedSkills] = useState([]);
  const [showVoiceInterview, setShowVoiceInterview] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);

  const verifiedSkills = Array.isArray(propVerifiedSkills) ? propVerifiedSkills : localVerifiedSkills;

  const profile = userProfile || DEFAULT_PROFILE;
  const hasMatches = Array.isArray(jobMatches) && jobMatches.length > 0;
  const userName = user ? user.displayName || user.email?.split('@')[0] || 'Authenticated User' : 'Guest User';

  const topJob = hasMatches ? jobMatches[0] : null;
  const topMatchPct = useMemo(() => {
    if (!topJob) return 92;
    if (typeof topJob.matchScore === 'number') return topJob.matchScore;
    const raw = Math.round((topJob.score || 0.86) * 100);
    return Math.max(75, Math.min(99, raw));
  }, [topJob]);

  // Generate salary trajectory based on matched job range midpoints & current year
  const salaryData = useMemo(() => {
    let baseSalary = 140000;
    if (hasMatches) {
      const salaries = jobMatches
        .map((j) => {
          const matches = [...String(j.salary || '').matchAll(/\$(\d+)[kK]/g)].map(
            (m) => parseInt(m[1], 10) * 1000
          );
          if (matches.length === 0) return null;
          return Math.round(matches.reduce((a, b) => a + b, 0) / matches.length);
        })
        .filter(Boolean);
      if (salaries.length > 0) {
        baseSalary = Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length);
      }
    }

    const currentYear = new Date().getFullYear();
    return [
      { year: String(currentYear - 1), expected: Math.round(baseSalary * 0.9) },
      { year: String(currentYear), expected: baseSalary },
      { year: String(currentYear + 1), expected: Math.round(baseSalary * 1.15) },
      { year: String(currentYear + 2), expected: Math.round(baseSalary * 1.32) },
      { year: String(currentYear + 3), expected: Math.round(baseSalary * 1.52) },
    ];
  }, [jobMatches, hasMatches]);

  // Synchronized skill dimensions driving BOTH progress bars and the radar chart
  const skillData = useMemo(() => {
    const skillsList = Array.isArray(profile.skills) ? profile.skills : [];
    const skillsBlob = skillsList.join(', ');
    const yrs = Math.min(15, Math.max(1, Number(profile.experienceYears) || 3));
    const verifiedBonus = Math.min(20, verifiedSkills.length * 6);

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
        A: clamp(32 + feHits * 13 + (verifiedSkills.some((s) => /react|frontend|typescript|css|ui/i.test(s)) ? 10 : 0)),
        fullMark: 100,
        barColor: 'bg-[#BE123C] dark:bg-[#FB7185]',
      },
      {
        subject: 'Backend',
        A: clamp(34 + beHits * 12 + yrs * 3),
        fullMark: 100,
        barColor: 'bg-[#D97706] dark:bg-[#FBBF24]',
      },
      {
        subject: 'System Design',
        A: clamp(35 + sysHits * 12 + yrs * 5 + verifiedBonus),
        fullMark: 100,
        barColor: 'bg-[#9333EA] dark:bg-[#C084FC]',
      },
      {
        subject: 'Soft Skills',
        A: clamp(68 + Math.min(22, yrs * 3)),
        fullMark: 100,
        barColor: 'bg-[#0284C7] dark:bg-[#38BDF8]',
      },
      {
        subject: 'Leadership',
        A: clamp(38 + yrs * 7 + verifiedBonus),
        fullMark: 100,
        barColor: 'bg-[#EA580C] dark:bg-[#FB923C]',
      },
    ];
  }, [profile, verifiedSkills]);

  const handleTestComplete = () => {
    if (testingSkill) {
      if (onSkillVerified) {
        onSkillVerified(testingSkill);
      } else {
        setLocalVerifiedSkills((prev) => (prev.includes(testingSkill) ? prev : [...prev, testingSkill]));
      }
      setTestingSkill(null);
    }
  };

  if (showAICoach) {
    return (
      <div className="flex-grow w-full max-w-5xl mx-auto flex flex-col pt-2 sm:pt-4 relative animate-in fade-in">
        <Suspense
          fallback={
            <div className="flex-grow flex flex-col items-center justify-center p-12">
              <div className="w-10 h-10 border-2 border-[#E8DCE3] dark:border-[#4E3266] border-t-[#BE123C] dark:border-t-[#FB7185] rounded-full animate-spin mb-4"></div>
              <span className="font-mono text-xs font-semibold text-[#7A5E75] dark:text-[#B291AA] tracking-widest uppercase">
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
            isDarkMode={isDarkMode}
            onInitiateTraining={(skillName) => {
              setShowAICoach(false);
              setTestingSkill(skillName);
            }}
          />
        </Suspense>
      </div>
    );
  }

  const primaryBars = skillData;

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
          jobSkills={topJob?.skills || []}
          userSkills={profile.skills || []}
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
          <div className="bg-[#FFFDFB] dark:bg-[#311E42] border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl w-full p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setViewingSkill(null)}
              autoFocus
              aria-label="Close certificate preview"
              className="absolute top-5 right-5 p-2 rounded-full bg-[#F5EFF2] dark:bg-[#3D2652] text-[#7A5E75] dark:text-[#B291AA] hover:text-[#2B1729] dark:hover:text-[#FDF8FA] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0F4] dark:bg-[#49223B] border border-[#F5C6D4] dark:border-[#7B3E5E] flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] mb-5">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#B45309] dark:text-[#FBBF24]">
              Verified Arena Proof
            </span>
            <h1 id="verifiedSkillModalTitle" className="font-display text-2xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mt-1 mb-3">
              {viewingSkill}
            </h1>
            <p className="text-sm text-[#5E445A] dark:text-[#DFC9D8] leading-relaxed mb-6">
              Validated for <strong className="text-[#2B1729] dark:text-[#FDF8FA]">{userName}</strong> in the Live Code Arena sandbox. Ready to include on your matched applications.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const s = viewingSkill;
                  setViewingSkill(null);
                  setTestingSkill(s);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#FFE4EC] dark:hover:bg-[#5E2C4C] transition-colors"
              >
                Retake Challenge
              </button>
              <button
                type="button"
                onClick={() => setViewingSkill(null)}
                className="py-2.5 px-5 rounded-xl bg-[#F5EFF2] dark:bg-[#261734] text-[#2B1729] dark:text-[#FDF8FA] border border-[#E8DCE3] dark:border-[#4E3266] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-[#FFF0F4] dark:hover:bg-[#3D2652] transition-colors"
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
            className="group flex items-center gap-2 font-mono text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] transition-colors mb-2.5 text-xs font-semibold uppercase tracking-widest cursor-pointer"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
            </svg>
            {hasMatches ? 'Back to Matches' : 'Back to Skill Input'}
          </button>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#2B1729] dark:text-[#FDF8FA] tracking-tight">
            Career Telemetry
          </h1>
        </div>

        {/* Feature Buttons */}
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setShowAICoach(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#FFFDFB] dark:bg-[#311E42] hover:bg-[#FFF0F4] dark:hover:bg-[#3D2652] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E] font-semibold px-5 py-3 rounded-2xl transition-all shadow-xs cursor-pointer min-h-[44px]"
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
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 kyc-cta-gradient hover:brightness-105 text-white font-semibold px-5 py-3 rounded-2xl shadow-[0_8px_22px_rgba(190,18,60,0.3)] transition-transform active:scale-[0.98] cursor-pointer min-h-[44px]"
          >
            <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm whitespace-nowrap">Voice Interview</span>
          </button>
        </div>
      </div>

      {/* Royal Velvet Aubergine Spotlight Banner */}
      <section className="kyc-spotlight-banner rounded-3xl p-6 sm:p-8 mb-6 border border-[#FB7185]/35 shadow-[0_22px_50px_-14px_rgba(43,23,41,0.48)] text-white relative overflow-hidden isolate">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FB7185]/20 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FDA4AF] mb-3">
              <Sparkles className="w-3 h-3 text-[#FBBF24]" />
              <span>Executive Career Intelligence</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1.5">
              {topJob ? `Best Fit: ${topJob.title}` : `Welcome back, ${userName}`}
            </h2>
            <p className="text-sm text-[#DFC9D8] max-w-xl leading-relaxed">
              {topJob
                ? `${topJob.company} • ${topJob.location} — ${topJob.salary}`
                : 'Run a resume scan or quick-try stack to populate live enterprise salary and match benchmarks.'}
            </p>
          </div>
          <div className="flex items-center md:justify-end gap-6">
            <div className="text-left md:text-right">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#B291AA]">
                Role Match Score
              </span>
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight kyc-score-display">
                {topMatchPct}%
              </span>
            </div>
            <div className="h-12 w-px bg-white/15 hidden sm:block" />
            <div className="text-left md:text-right">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#B291AA]">
                Arena Proofs
              </span>
              <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                {verifiedSkills.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Profile Card */}
        <article className="lg:col-span-1 kyc-card kyc-card-interactive border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-7 sm:p-8 h-full">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF0F4] dark:bg-[#49223B] flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] mb-6 border border-[#F5C6D4] dark:border-[#7B3E5E]">
            <Star className="w-6 h-6" />
          </div>

          <h2 className="font-display text-2xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-2">Profile Overview</h2>
          <p className="text-[#5E445A] dark:text-[#DFC9D8] leading-relaxed font-normal mb-6 text-sm sm:text-base">
            {profile.summary || 'Your parsed resume summary appears here after local skill verification.'}
          </p>

          <div className="space-y-4 border-t border-[#E8DCE3] dark:border-[#4E3266] pt-6">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#7A5E75] dark:text-[#B291AA] font-bold mb-1">
                Experience Level
              </span>
              <span className="text-[#2B1729] dark:text-[#FDF8FA] font-semibold">
                {profile.experienceYears ? `${profile.experienceYears}+ Years` : 'Mid-Senior Level'}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#7A5E75] dark:text-[#B291AA] font-bold mb-1">
                Top Skills Extracted
              </span>
              <div className="flex flex-wrap gap-2 mt-2 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
                {profile.skills &&
                  profile.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="text-xs font-medium bg-[#F5EFF2] dark:bg-[#261734] text-[#2B1729] dark:text-[#FDF8FA] border border-[#E8DCE3] dark:border-[#4E3266] px-2.5 py-1 rounded-lg"
                    >
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </article>

        {/* Skill Matrix Radar */}
        <article className="lg:col-span-2 kyc-card kyc-card-interactive border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-7 sm:p-8 h-full flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
          <div className="flex-1 w-full relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="font-display text-2xl font-bold text-[#2B1729] dark:text-[#FDF8FA]">Skill Competency Matrix</h2>
              <span className="font-mono px-2 py-0.5 rounded text-[9px] font-bold tracking-widest uppercase bg-[#FFF0F4] dark:bg-[#49223B] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E]">
                Live Data
              </span>
            </div>
            <p className="text-[#5E445A] dark:text-[#DFC9D8] text-sm font-normal mb-8 max-w-sm">
              Dimensional breakdown synchronized with your active profile and verified skills.
            </p>

            <div className="space-y-4">
              {primaryBars.map((dim) => (
                <div key={dim.subject} className="flex items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm font-semibold text-[#5E445A] dark:text-[#DFC9D8] uppercase tracking-wider">
                    {dim.subject}
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 sm:w-44 h-2 bg-[#F5EFF2] dark:bg-[#261734] rounded-full overflow-hidden border border-[#E8DCE3] dark:border-[#4E3266]">
                      <div
                        className={`h-full ${dim.barColor} rounded-full transition-[width] duration-700`}
                        style={{ width: `${dim.A}%` }}
                      ></div>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#2B1729] dark:text-[#FDF8FA] w-9 text-right tabular-nums">
                      {dim.A}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full md:w-[340px] h-[280px] relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="62%" data={skillData}>
                <PolarGrid stroke={isDarkMode ? 'rgba(253,164,175,0.22)' : 'rgba(190,18,60,0.18)'} />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: isDarkMode ? '#DFC9D8' : '#5E445A', fontSize: 11, fontWeight: 600 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="Skills"
                  dataKey="A"
                  stroke={isDarkMode ? '#FB7185' : '#BE123C'}
                  fill={isDarkMode ? '#FB7185' : '#E11D48'}
                  fillOpacity={0.28}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Salary Trajectory Area Chart */}
        <article className="kyc-card kyc-card-interactive border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-7 sm:p-8 relative w-full">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-1">Salary Trajectory</h2>
              <p className="font-mono text-xs text-[#7A5E75] dark:text-[#B291AA] uppercase tracking-widest font-bold">
                Based on Matched Market Demand
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#FEF3C7] dark:bg-[#432E24] flex items-center justify-center text-[#B45309] dark:text-[#FBBF24] border border-[#FDE68A] dark:border-[#7D5736]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salaryData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <defs>
                  <linearGradient id="kycSalaryFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isDarkMode ? '#FBBF24' : '#D97706'} stopOpacity={0.34} />
                    <stop offset="100%" stopColor={isDarkMode ? '#FB7185' : '#BE123C'} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDarkMode ? 'rgba(253,164,175,0.14)' : 'rgba(43,23,41,0.09)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="year"
                  stroke={isDarkMode ? '#DFC9D8' : '#7A5E75'}
                  tick={{ fill: isDarkMode ? '#DFC9D8' : '#7A5E75', fontSize: 12 }}
                  dy={10}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDarkMode ? '#DFC9D8' : '#7A5E75'}
                  tick={{ fill: isDarkMode ? '#DFC9D8' : '#7A5E75', fontSize: 12 }}
                  tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: isDarkMode ? '#311E42' : '#FFFDFB',
                    borderColor: isDarkMode ? '#7A4E8A' : '#E8DCE3',
                    borderRadius: '12px',
                    boxShadow: isDarkMode ? '0 10px 25px rgba(20,11,28,0.65)' : '0 10px 25px rgba(43,23,41,0.12)',
                  }}
                  labelStyle={{
                    color: isDarkMode ? '#DFC9D8' : '#7A5E75',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                  itemStyle={{
                    color: isDarkMode ? '#FDF8FA' : '#2B1729',
                    fontWeight: 'bold',
                  }}
                  formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Projected Comp']}
                />
                <Area
                  type="monotone"
                  dataKey="expected"
                  stroke={isDarkMode ? '#FBBF24' : '#D97706'}
                  strokeWidth={3.5}
                  fill="url(#kycSalaryFill)"
                  dot={{
                    r: 5,
                    fill: isDarkMode ? '#FBBF24' : '#D97706',
                    stroke: isDarkMode ? '#311E42' : '#FFFDFB',
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 7 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Proof of Work Matrix */}
        <article className="kyc-card kyc-card-interactive border border-[#E8DCE3] dark:border-[#4E3266] rounded-3xl p-7 sm:p-8 relative overflow-hidden h-full w-full">
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2B1729] dark:text-[#FDF8FA] mb-1">Proof of Work Matrix</h2>
              <p className="font-mono text-xs text-[#7A5E75] dark:text-[#B291AA] uppercase tracking-widest font-bold">
                Verified Skills
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#FFF0F4] dark:bg-[#49223B] flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] border border-[#F5C6D4] dark:border-[#7B3E5E]">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-4 relative z-10">
            {verifiedSkills.length === 0 && (
              <p className="text-xs font-medium text-[#5E445A] dark:text-[#DFC9D8] bg-[#F5EFF2] dark:bg-[#261734] border border-dashed border-[#E8DCE3] dark:border-[#4E3266] rounded-2xl px-4 py-3">
                Pass a sandboxed Code Arena challenge below to unlock verified proof badges on your profile.
              </p>
            )}
            {verifiedSkills.map((skill, i) => (
              <div
                key={`v-${i}`}
                className="bg-[#F5EFF2] dark:bg-[#261734] border border-[#E8DCE3] dark:border-[#4E3266] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#BE123C]/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-[#FFF0F4] dark:bg-[#49223B] border border-[#F5C6D4] dark:border-[#7B3E5E] flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF]">
                    <Code className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#2B1729] dark:text-[#FDF8FA] text-base sm:text-lg truncate">
                      {skill}
                    </h3>
                    <p className="font-mono text-xs text-[#B45309] dark:text-[#FBBF24] font-bold uppercase tracking-widest mt-0.5 flex items-center gap-1">
                      <Zap className="w-3 h-3 shrink-0" /> Verified via Arena
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingSkill(skill)}
                  className="shrink-0 font-mono text-[#5E445A] dark:text-[#DFC9D8] hover:text-[#2B1729] dark:hover:text-[#FDF8FA] px-3.5 py-2 rounded-lg bg-[#FFFDFB] dark:bg-[#3D2652] border border-[#E8DCE3] dark:border-[#6B4680] transition-colors text-xs font-bold uppercase tracking-widest cursor-pointer min-h-[36px]"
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
                    className="bg-[#F5EFF2]/75 dark:bg-[#261734]/75 border border-[#E8DCE3] dark:border-[#4E3266] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#BE123C]/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 shrink-0 rounded-xl bg-[#FFFDFB] dark:bg-[#1E1228] border border-[#E8DCE3] dark:border-[#4E3266] flex items-center justify-center text-[#7A5E75] dark:text-[#B291AA]">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#2B1729] dark:text-[#FDF8FA] text-base sm:text-lg truncate">
                          {skill}
                        </h3>
                        <p className="font-mono text-xs text-[#7A5E75] dark:text-[#B291AA] font-bold uppercase tracking-widest mt-0.5">
                          Unverified
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTestingSkill(skill)}
                      className="shrink-0 font-mono text-[#BE123C] dark:text-[#FDA4AF] hover:text-white px-4 py-2 rounded-lg bg-[#FFF0F4] dark:bg-[#49223B] hover:bg-[#BE123C] dark:hover:bg-[#BE123C] border border-[#F5C6D4] dark:border-[#7B3E5E] transition-colors text-xs font-bold uppercase tracking-widest cursor-pointer min-h-[36px]"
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
