import { useState, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { hasSkill } from '../matcher.js';
import TopLayerDialog from './TopLayerDialog';
import { Sparkles, Check, Plus, X, Languages } from 'lucide-react';

function buildOfflineRoadmap(skill, jobTitle, language) {
  const templates = {
    Hindi: [
      {
        title: `${skill} की मूल बातें सीखें`,
        description: `${skill} के मुख्य सिद्धांत, सिंटैक्स और आधिकारिक डॉक्यूमेंटेशन का अभ्यास करें।`,
        duration: '1 सप्ताह',
      },
      {
        title: `${jobTitle} स्तर के पैटर्न`,
        description: `${jobTitle} भूमिकाओं में उपयोगी आर्किटेक्चर और बेस्ट प्रैक्टिस पर छोटे मॉड्यूल बनाएं।`,
        duration: '2 सप्ताह',
      },
      {
        title: `प्रोडक्शन पोर्टफोलियो प्रोजेक्ट`,
        description: `अपनी ${skill} दक्षता साबित करने के लिए एक लाइव प्रोजेक्ट तैयार करें और GitHub पर साझा करें।`,
        duration: '3 सप्ताह',
      },
    ],
    Telugu: [
      {
        title: `${skill} ప్రాథమిక అంశాలు నేర్చుకోండి`,
        description: `${skill} యొక్క ప్రధాన కాన్సెప్ట్‌లు, సింటాక్స్ మరియు ఆచరణాత్మక ఉదాహరణలను సాధన చేయండి.`,
        duration: '1 వారం',
      },
      {
        title: `${jobTitle} అధునాతన నైపుణ్యాలు`,
        description: `${jobTitle} ఉద్యోగాలకు అవసరమైన డిజైన్ ప్యాటర్న్‌లు మరియు బెస్ట్ ప్రాక్టీసులను లోతుగా నేర్చుకోండి.`,
        duration: '2 వారాలు',
      },
      {
        title: `రియల్-వరల్డ్ ప్రాజెక్ట్ నిర్మించండి`,
        description: `మీ ${skill} నైపుణ్యాన్ని చూపే పూర్తి పోర్ట్‌ఫోలియో ప్రాజెక్ట్‌ను రూపొందించి ప్రదర్శించండి.`,
        duration: '3 వారాలు',
      },
    ],
    Tamil: [
      {
        title: `${skill} அடிப்படைகளை கற்கவும்`,
        description: `${skill} இன் முக்கிய கருத்துக்கள், தொடரியல் மற்றும் நடைமுறை உதாரணங்களைப் பயிற்சி செய்யுங்கள்.`,
        duration: '1 வாரம்',
      },
      {
        title: `${jobTitle} மேம்பட்ட நுட்பங்கள்`,
        description: `${jobTitle} பணிகளுக்குப் பொருந்தும் வடிவமைப்பு முறைகள் மற்றும் சிறந்த நடைமுறைகளை ஆராயுங்கள்.`,
        duration: '2 வாரங்கள்',
      },
      {
        title: `நேரடி போர்ட்ஃபோலியோ திட்டம்`,
        description: `உங்கள் ${skill} திறமையை நிரூபிக்கும் முழுமையான திட்டத்தை உருவாக்கிப் பகிரவும்.`,
        duration: '3 வாரங்கள்',
      },
    ],
  };

  if (templates[language]) return templates[language];

  return [
    {
      title: `Master ${skill} Fundamentals`,
      description: `Review core primitives, mental models, and hands-on patterns in ${skill}.`,
      duration: '1 Week',
    },
    {
      title: `Applied ${skill} for ${jobTitle}`,
      description: `Solve real production problems and system edge cases typical for ${jobTitle} roles.`,
      duration: '2 Weeks',
    },
    {
      title: `Ship a Proof-of-Work Project`,
      description: `Build, test, and document a deployable project showcasing your ${skill} mastery.`,
      duration: '3 Weeks',
    },
  ];
}

function MatchRing({ score, isTop }) {
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-13 h-13 flex items-center justify-center shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="4"
          className={isTop ? 'stroke-white/20' : 'stroke-[#E2E8F8] dark:stroke-[#2C3770]'}
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          stroke={isTop ? '#38BDF8' : '#5268FF'}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span
        className={`absolute text-xs font-extrabold tracking-tight ${
          isTop ? 'text-white' : 'chromatic-accent'
        }`}
      >
        {score}%
      </span>
    </div>
  );
}

export default function JobResults({ matches = [], userSkills = '', onStartOver }) {
  const [roadmap, setRoadmap] = useState(null);
  const roadmapRequestRef = useRef(0);
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const handleLanguageChange = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  const getTranslatedTitle = (title) => {
    return t(`jobs.${title}`, { defaultValue: title });
  };

  const generateRoadmap = async (skill, jobTitle) => {
    const requestId = ++roadmapRequestRef.current;
    setRoadmap({ skill, steps: null, offlineFallback: false, loading: true });

    try {
      const response = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skill, jobTitle, language }),
      });

      if (response.ok) {
        const data = await response.json();
        if (roadmapRequestRef.current !== requestId) return;
        if (data && Array.isArray(data.steps) && data.steps.length > 0) {
          setRoadmap({ skill, steps: data.steps, offlineFallback: false, loading: false });
          return;
        }
      }
    } catch {
      // Offline or serverless endpoint unavailable -> localized on-device fallback
    }

    if (roadmapRequestRef.current !== requestId) return;
    const fallbackSteps = buildOfflineRoadmap(skill, jobTitle, language);
    setRoadmap({ skill, steps: fallbackSteps, offlineFallback: true, loading: false });
  };

  const closeRoadmap = () => {
    roadmapRequestRef.current += 1;
    setRoadmap(null);
  };

  const sortedJobs = useMemo(() => {
    const scored = [...matches]
      .map((job) => {
        const jobSkills = Array.isArray(job.skills) ? job.skills : [];
        const matchedSkills = jobSkills.filter((s) => hasSkill(s, userSkills));
        const matchPercentage =
          jobSkills.length > 0 ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 0;
        const semanticPct = Math.max(0, Math.min(100, (job.score || 0) * 100));
        const finalMatchScore = Math.max(
          0,
          Math.min(100, Math.round(semanticPct * 0.4 + matchPercentage * 0.6))
        );

        return { ...job, matchPercentage, finalMatchScore };
      })
      .sort((a, b) => b.finalMatchScore - a.finalMatchScore);

    const seen = new Set();
    const unique = [];
    for (const job of scored) {
      if (!seen.has(job.title)) {
        seen.add(job.title);
        unique.push(job);
      }
    }
    return unique;
  }, [matches, userSkills]);

  return (
    <div className="relative min-h-[calc(100vh-80px)] w-full overflow-visible font-sans py-4 sm:py-8 animate-fade-in-up">
      <div className="relative max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 sm:mb-12 gap-6 border-b border-[#DCE6FA] dark:border-[#2C3770] pb-8 sm:pb-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center justify-center px-4 py-1.5 mb-5 rounded-full bg-[#EEF2FF] dark:bg-[#242D61] border border-[#C7D4FF] dark:border-[#3D4B94] text-[#5268FF] dark:text-[#9DB0FF]">
              <Sparkles className="w-3.5 h-3.5 mr-2" />
              <span className="text-[10px] font-bold tracking-widest uppercase">
                On-Device Vector Analysis Complete
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#2D325A] dark:text-[#F0F4FF] tracking-tight mb-3">
              {t('title')}
            </h1>
            <p className="text-[#4F5783] dark:text-[#B3C0EB] font-normal text-base sm:text-lg leading-relaxed">
              {t('subtitle')}
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full sm:w-auto min-w-[220px]">
            <label
              htmlFor="jobLanguageSelect"
              className="flex items-center gap-1.5 text-[10px] font-bold text-[#5A628A] dark:text-[#B3C0EB] uppercase tracking-widest ml-1"
            >
              <Languages className="w-3.5 h-3.5 text-[#5268FF] dark:text-[#9DB0FF]" />
              <span>{t('language')}</span>
            </label>
            <div className="relative">
              <select
                id="jobLanguageSelect"
                value={language}
                onChange={handleLanguageChange}
                className="appearance-none w-full bg-white dark:bg-[#1B224B] border border-[#DCE6FA] dark:border-[#334185] text-[#2D325A] dark:text-[#F0F4FF] py-3 pl-5 pr-10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5268FF]/40 font-semibold text-base md:text-sm cursor-pointer shadow-xs"
              >
                <option value="English" className="bg-white dark:bg-[#1B224B] text-[#2D325A] dark:text-[#F0F4FF]">
                  English
                </option>
                <option value="Telugu" className="bg-white dark:bg-[#1B224B] text-[#2D325A] dark:text-[#F0F4FF]">
                  తెలుగు (Telugu)
                </option>
                <option value="Tamil" className="bg-white dark:bg-[#1B224B] text-[#2D325A] dark:text-[#F0F4FF]">
                  தமிழ் (Tamil)
                </option>
                <option value="Hindi" className="bg-white dark:bg-[#1B224B] text-[#2D325A] dark:text-[#F0F4FF]">
                  हिंदी (Hindi)
                </option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-[#5A628A] dark:text-[#B3C0EB]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {sortedJobs.length === 0 ? (
          <div className="kyc-card rounded-3xl border border-[#DCE6FA] dark:border-[#2C3770] p-10 text-center max-w-xl mx-auto my-8">
            <h2 className="text-2xl font-bold text-[#2D325A] dark:text-[#F0F4FF] mb-2">No Matches Calculated Yet</h2>
            <p className="text-[#4F5783] dark:text-[#B3C0EB] text-sm mb-6">
              Upload your resume or enter your technical skills to generate personalized career role matches.
            </p>
            <button
              type="button"
              onClick={onStartOver}
              className="px-8 py-3 kyc-cta-gradient text-white font-semibold rounded-2xl text-sm transition-transform active:scale-95 cursor-pointer"
            >
              Add Your Skills
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedJobs.map((job, index) => {
              const isTop = index === 0;
              return (
                <article
                  key={`${job.title}-${index}`}
                  className={`rounded-3xl p-7 sm:p-8 flex flex-col transition-all duration-300 ${
                    isTop
                      ? 'kyc-velvet-banner text-white border border-[#5268FF]/50 shadow-[0_22px_50px_-12px_rgba(45,50,90,0.45)] kyc-card-interactive'
                      : 'kyc-card kyc-card-interactive border border-[#DCE6FA] dark:border-[#2C3770]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 mb-6">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full mb-3 ${
                          isTop
                            ? 'bg-white/15 text-[#9DB0FF] border border-white/20'
                            : 'bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border border-[#C7D4FF] dark:border-[#3D4B94]'
                        }`}
                      >
                        {isTop && <Sparkles className="w-3 h-3 text-[#38BDF8]" />}
                        {isTop ? `Top Role Match` : t('match')}
                      </span>
                      <h2
                        className={`text-xl sm:text-2xl font-bold leading-tight break-words ${
                          isTop ? 'text-white' : 'text-[#2D325A] dark:text-[#F0F4FF]'
                        }`}
                      >
                        {getTranslatedTitle(job.title)}
                      </h2>
                    </div>
                    <MatchRing score={job.finalMatchScore} isTop={isTop} />
                  </div>

                  {job.company && (
                    <div
                      className={`flex flex-col gap-3 mb-6 w-full border-t pt-4 ${
                        isTop ? 'border-white/15' : 'border-[#E6ECFC] dark:border-[#2C3770]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span
                          className={`font-semibold flex items-center gap-1.5 min-w-0 truncate ${
                            isTop ? 'text-white' : 'text-[#2D325A] dark:text-[#F0F4FF]'
                          }`}
                        >
                          <svg
                            className={`w-4 h-4 shrink-0 ${isTop ? 'text-[#9DB0FF]' : 'text-[#5A628A] dark:text-[#B3C0EB]'}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                          </svg>
                          <span className="truncate">{job.company}</span>
                        </span>
                        <span
                          className={`font-medium text-xs flex items-center gap-1 shrink-0 ${
                            isTop ? 'text-[#D5E0FF]' : 'text-[#5A628A] dark:text-[#B3C0EB]'
                          }`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                          </svg>
                          {job.location}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-md border ${
                            isTop
                              ? 'bg-white/10 border-white/15 text-[#E2E8FF]'
                              : 'bg-[#F4F7FF] dark:bg-[#141A3B] border-[#DCE6FA] dark:border-[#2C3770] text-[#4F5783] dark:text-[#B3C0EB]'
                          }`}
                        >
                          {job.level}
                        </span>
                        <span
                          className={`font-bold text-sm px-2.5 py-1 rounded-md border ${
                            isTop
                              ? 'bg-emerald-400/15 text-emerald-200 border-emerald-400/30'
                              : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                          }`}
                        >
                          {job.salary}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-2 gap-4 flex-wrap">
                      <span
                        className={`font-bold text-[10px] uppercase tracking-widest ${
                          isTop ? 'text-[#C7D4FF]' : 'text-[#5A628A] dark:text-[#B3C0EB]'
                        }`}
                      >
                        {t('reqs')}
                      </span>
                      <span className={`font-bold text-sm ${isTop ? 'text-white' : 'text-[#2D325A] dark:text-[#F0F4FF]'}`}>
                        {job.matchPercentage}%
                      </span>
                    </div>
                    <div
                      className={`w-full rounded-full h-1.5 overflow-hidden ${
                        isTop ? 'bg-white/15' : 'bg-[#EEF2FF] dark:bg-[#141A3B]'
                      }`}
                    >
                      <div
                        className="bg-gradient-to-r from-[#5268FF] to-[#38BDF8] h-full rounded-full transition-[width] duration-1000 ease-out"
                        style={{ width: `${job.matchPercentage}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {job.skills.map((skill, i) => {
                      const found = hasSkill(skill, userSkills);
                      if (found) {
                        return (
                          <span
                            key={i}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-full border flex items-center gap-1.5 min-h-[32px] ${
                              isTop
                                ? 'bg-white/15 text-white border-white/25'
                                : 'bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] border-[#C7D4FF] dark:border-[#3D4B94]'
                            }`}
                          >
                            <Check className={`w-3.5 h-3.5 ${isTop ? 'text-[#38BDF8]' : 'text-[#5268FF] dark:text-[#9DB0FF]'}`} />
                            {skill}
                          </span>
                        );
                      }
                      return (
                        <button
                          type="button"
                          key={i}
                          onClick={() => generateRoadmap(skill, job.title)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 min-h-[32px] ${
                            isTop
                              ? 'bg-[#1D234A]/80 text-[#D5E0FF] border-white/15 hover:bg-white/20 hover:text-white'
                              : 'bg-[#F4F7FF] dark:bg-[#141A3B] text-[#4F5783] dark:text-[#B3C0EB] border-[#DCE6FA] dark:border-[#2C3770] hover:bg-[#EEF2FF] dark:hover:bg-[#242D61] hover:text-[#5268FF] dark:hover:text-[#9DB0FF] hover:border-[#C7D4FF] dark:hover:border-[#3D4B94]'
                          }`}
                          title="Click to unlock personalized learning roadmap"
                        >
                          <Plus className="w-3.5 h-3.5 opacity-80" />
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-12 sm:mt-16 text-center">
          <button
            type="button"
            onClick={onStartOver}
            className="px-10 py-3.5 bg-white dark:bg-[#1B224B] text-[#2D325A] dark:text-[#F0F4FF] border border-[#DCE6FA] dark:border-[#334185] font-bold text-xs rounded-full hover:bg-[#EEF2FF] dark:hover:bg-[#242D61] hover:border-[#5268FF]/40 transition-colors duration-300 active:scale-95 uppercase tracking-widest cursor-pointer shadow-xs min-h-[44px]"
          >
            {t('button')}
          </button>
        </div>

        <TopLayerDialog
          open={Boolean(roadmap)}
          onClose={closeRoadmap}
          labelledBy="roadmapModalTitle"
          className="w-full max-w-xl"
        >
          {roadmap && (
            <div className="bg-white dark:bg-[#1B224B] rounded-3xl border border-[#DCE6FA] dark:border-[#334185] shadow-2xl w-full p-6 sm:p-10 relative">
              <button
                type="button"
                onClick={closeRoadmap}
                autoFocus
                aria-label="Close roadmap modal"
                className="absolute top-5 right-5 text-[#5A628A] dark:text-[#B3C0EB] hover:text-[#2D325A] dark:hover:text-white transition-colors bg-[#EEF2FF] dark:bg-[#242D61] p-2 rounded-full hover:bg-[#E0E7FF] dark:hover:bg-[#2E3978] active:scale-95 cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6 pr-10">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-block px-3 py-1 bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] text-[10px] font-bold uppercase tracking-widest rounded-md border border-[#C7D4FF] dark:border-[#3D4B94]">
                    AI Coach
                  </span>
                  {roadmap.offlineFallback && (
                    <span className="inline-block px-2.5 py-1 bg-[#F4F7FF] dark:bg-[#141A3B] text-[#4F5783] dark:text-[#B3C0EB] text-[10px] font-semibold uppercase tracking-wider rounded-md border border-[#DCE6FA] dark:border-[#2C3770]">
                      Offline Roadmap
                    </span>
                  )}
                </div>
                <h1 id="roadmapModalTitle" className="text-2xl sm:text-3xl font-bold text-[#2D325A] dark:text-[#F0F4FF] leading-tight">
                  Mastering {roadmap.skill}
                </h1>
              </div>

              {roadmap.loading ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <div className="w-10 h-10 border-2 border-[#DCE6FA] dark:border-[#2C3770] border-t-[#5268FF] rounded-full animate-spin mb-4"></div>
                  <p className="text-[#5A628A] dark:text-[#B3C0EB] text-xs font-semibold tracking-wider uppercase animate-pulse">
                    Generating personalized roadmap...
                  </p>
                </div>
              ) : (
                roadmap.steps && (
                  <div className="mt-2 flex flex-col gap-3 max-h-[55vh] overflow-y-auto pr-1 custom-scrollbar">
                    {roadmap.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="flex gap-4 items-start p-4 sm:p-5 rounded-2xl bg-[#F4F7FF] dark:bg-[#141A3B] border border-[#DCE6FA] dark:border-[#2C3770] transition-colors duration-300"
                      >
                        <div className="shrink-0 w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-[#242D61] text-[#5268FF] dark:text-[#9DB0FF] text-xs font-bold flex items-center justify-center border border-[#C7D4FF] dark:border-[#3D4B94]">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <h2 className="font-bold text-[#2D325A] dark:text-[#F0F4FF] text-sm">{step.title}</h2>
                            {step.duration && (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white dark:bg-[#1B224B] text-[#4F5783] dark:text-[#B3C0EB] border border-[#DCE6FA] dark:border-[#2C3770]">
                                {step.duration}
                              </span>
                            )}
                          </div>
                          <p className="text-[#4F5783] dark:text-[#B3C0EB] text-xs leading-relaxed font-normal">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </TopLayerDialog>
      </div>
    </div>
  );
}
