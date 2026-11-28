import { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { Sun, Moon, Compass, LogOut } from 'lucide-react';
import Login from './components/Login';
import KycLogo from './components/KycLogo';
import { cosineSimilarity, computeOfflineSimilarity, hasSkill, buildProfileFromText } from './matcher.js';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { jobsData } from '../api/jobsData.js';

const ProfileInput = lazy(() => import('./components/ProfileInput'));
const ProcessingScreen = lazy(() => import('./components/ProcessingScreen'));
const JobResults = lazy(() => import('./components/JobResults'));
const Dashboard = lazy(() => import('./components/Dashboard'));

// Initialize worker outside to avoid recreation on re-renders (React StrictMode issue)
const workerInstance = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
workerInstance.postMessage({ type: 'INIT' });

function App() {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isAuthLoaded, setIsAuthLoaded] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kyc_theme');
      if (saved) return saved === 'dark';
    }
    return false; // Default to Light Mode
  });

  const [currentScreen, setCurrentScreen] = useState('input');
  const [dashboardResetKey, setDashboardResetKey] = useState(0);
  const [jobMatches, setJobMatches] = useState([]);
  const [engineStatus, setEngineStatus] = useState('loading'); // 'loading' | 'ready' | 'offline'
  const [userSkillsText, setUserSkillsText] = useState('');
  const [vectorizedJobsData] = useState(() => {
    try {
      return Array.isArray(jobsData) ? jobsData : jobsData.jobs || Object.values(jobsData) || [];
    } catch {
      return [];
    }
  });
  const [userProfile, setUserProfile] = useState(null);

  const aiWorker = useRef(workerInstance);
  const pendingSkillsRef = useRef('');

  const catalogSkills = useMemo(() => {
    const set = new Set();
    vectorizedJobsData.forEach((job) => {
      if (Array.isArray(job.skills)) {
        job.skills.forEach((s) => set.add(s));
      }
    });
    return Array.from(set);
  }, [vectorizedJobsData]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
      root.style.colorScheme = 'dark';
      localStorage.setItem('kyc_theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
      localStorage.setItem('kyc_theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoaded(true);
    });
    return () => unsubscribe();
  }, []);

  const computeAndShowMatches = useCallback(
    (embeddingOrNull, skillsText) => {
      if (!vectorizedJobsData || vectorizedJobsData.length === 0) {
        setJobMatches([]);
        setCurrentScreen('results');
        return;
      }

      const rankedJobs = vectorizedJobsData.map((job) => {
        let semanticScore = 0;
        if (embeddingOrNull && job.embedding && job.embedding.length === embeddingOrNull.length) {
          semanticScore = cosineSimilarity(embeddingOrNull, job.embedding);
        } else {
          semanticScore = computeOfflineSimilarity(skillsText, job);
        }

        const jobSkills = Array.isArray(job.skills) ? job.skills : [];
        const matchedCount = jobSkills.filter((s) => hasSkill(s, skillsText)).length;
        const skillPct = jobSkills.length > 0 ? matchedCount / jobSkills.length : 0;
        const combinedRank = Math.max(0, semanticScore) * 0.4 + skillPct * 0.6;

        return { ...job, score: semanticScore, _combinedRank: combinedRank };
      });

      rankedJobs.sort((a, b) => b._combinedRank - a._combinedRank);

      const seenTitles = new Set();
      const distinctJobs = [];
      for (const job of rankedJobs) {
        if (!seenTitles.has(job.title)) {
          seenTitles.add(job.title);
          const { _combinedRank, ...cleanJob } = job;
          distinctJobs.push(cleanJob);
          if (distinctJobs.length >= 9) break;
        }
      }

      setJobMatches(distinctJobs);
      setCurrentScreen('results');
    },
    [vectorizedJobsData]
  );

  useEffect(() => {
    const handleMessage = (event) => {
      const { status, embedding, text, error } = event.data;

      if (status === 'READY') {
        setEngineStatus('ready');
      }

      if (status === 'INIT_ERROR') {
        console.warn('Edge AI model unavailable; enabling offline local matcher:', error);
        setEngineStatus('offline');
      }

      if (status === 'SUCCESS' && embedding) {
        computeAndShowMatches(embedding, text || pendingSkillsRef.current);
      }

      if (status === 'FALLBACK_EMBED') {
        computeAndShowMatches(null, text || pendingSkillsRef.current);
      }

      if (status === 'ERROR') {
        console.warn('Worker embedding error, falling back cleanly:', error);
        computeAndShowMatches(null, pendingSkillsRef.current);
      }
    };

    const worker = aiWorker.current;
    worker.addEventListener('message', handleMessage);
    return () => worker.removeEventListener('message', handleMessage);
  }, [computeAndShowMatches]);

  const isEngineReady = engineStatus !== 'loading';

  const handleStartMatching = (userSkills, profileData = null) => {
    if (!isEngineReady) return;

    const resolvedProfile = profileData || buildProfileFromText(userSkills, catalogSkills);
    pendingSkillsRef.current = userSkills;
    setUserSkillsText(userSkills);
    setUserProfile(resolvedProfile);
    setCurrentScreen('processing');

    if (engineStatus === 'offline') {
      setTimeout(() => {
        computeAndShowMatches(null, userSkills);
      }, 450);
    } else {
      aiWorker.current.postMessage({
        type: 'EMBED',
        text: userSkills,
      });
    }
  };

  const resetSessionState = () => {
    setJobMatches([]);
    setUserSkillsText('');
    setUserProfile(null);
    setCurrentScreen('input');
    setDashboardResetKey(0);
  };

  const handleSignOut = () => {
    if (user) {
      signOut(auth)
        .then(() => {
          setUser(null);
          resetSessionState();
        })
        .catch((error) => console.error('Sign out error', error));
    } else if (isGuest) {
      setIsGuest(false);
      resetSessionState();
    }
  };

  const handleOpenDashboard = () => {
    if (currentScreen === 'dashboard') {
      setDashboardResetKey((k) => k + 1);
    } else {
      setCurrentScreen('dashboard');
    }
  };

  if (!isAuthLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] dark:bg-[#12312D] text-[#123934] dark:text-[#F1FAF7]">
        Loading...
      </div>
    );
  }

  const isLandingView = !(user || isGuest);
  const statusLabel =
    engineStatus === 'ready' ? 'ENGINE READY' : engineStatus === 'offline' ? 'OFFLINE READY' : 'INITIALIZING';

  return (
    <div
      className={`min-h-screen flex flex-col relative overflow-x-hidden w-full max-w-[100vw] box-border transition-colors duration-300 ${
        isDarkMode ? 'dark bg-[#12312D] text-[#F1FAF7]' : 'bg-[#F7F5F0] text-[#123934]'
      } ${isLandingView ? '' : 'pb-24 md:pb-10'}`}
    >
      {/* Top Navbar */}
      <header
        className={`sticky top-0 z-40 w-full min-h-16 px-4 sm:px-8 flex items-center justify-between gap-2 transition-colors duration-300 ${
          isLandingView
            ? 'bg-transparent border-b border-transparent'
            : 'bg-[#FFFEFA]/85 dark:bg-[#153732]/85 backdrop-blur-2xl border-b border-[#E3DFD3] dark:border-[#2A5E56] shadow-[0_4px_24px_-8px_rgba(18,57,52,0.08)] dark:shadow-[0_4px_24px_-8px_rgba(14,38,35,0.45)]'
        }`}
      >
        {/* Authentic Multi-Color KYC Logo */}
        <button
          type="button"
          disabled={isLandingView}
          onClick={() => !isLandingView && setCurrentScreen(jobMatches.length > 0 ? 'results' : 'input')}
          className={`flex items-center gap-2 select-none shrink-0 bg-transparent border-none p-0 ${
            isLandingView ? 'cursor-default' : 'cursor-pointer'
          }`}
          aria-label="KYC Home"
        >
          <KycLogo className="h-6 sm:h-8 w-auto" idPrefix="nav" />
        </button>

        {/* Navigation Tabs (Authenticated or Guest) */}
        {!isLandingView && (
          <nav
            className="hidden md:flex items-center gap-1.5 mr-auto ml-8 bg-[#F0EDE4] dark:bg-[#173D38] p-1 rounded-full border border-[#E3DFD3] dark:border-[#2A5E56]"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => setCurrentScreen(jobMatches.length > 0 ? 'results' : 'input')}
              aria-current={currentScreen !== 'dashboard' ? 'page' : undefined}
              className={`text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all cursor-pointer ${
                currentScreen !== 'dashboard'
                  ? 'bg-white dark:bg-[#20524A] text-[#0F766E] dark:text-[#5EEAD4] shadow-xs border border-[#BCE3DC] dark:border-[#35776D]'
                  : 'text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#123934] dark:hover:text-[#F1FAF7]'
              }`}
            >
              Match
            </button>
            <button
              type="button"
              onClick={handleOpenDashboard}
              aria-current={currentScreen === 'dashboard' ? 'page' : undefined}
              className={`text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all flex items-center gap-2 cursor-pointer ${
                currentScreen === 'dashboard'
                  ? 'bg-white dark:bg-[#20524A] text-[#0F766E] dark:text-[#5EEAD4] shadow-xs border border-[#BCE3DC] dark:border-[#35776D]'
                  : 'text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#123934] dark:hover:text-[#F1FAF7]'
              }`}
            >
              Dashboard
              {userProfile && <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>}
            </button>
          </nav>
        )}

        {/* Header Right Actions */}
        <div className="flex items-center gap-2.5 sm:gap-4 ml-auto shrink-0">
          {!isLandingView && (
            <div className="hidden sm:flex items-center gap-3 pr-4 border-r border-[#E3DFD3] dark:border-[#2A5E56]">
              <img
                src={user?.photoURL || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'}
                alt="Profile avatar"
                className="w-8 h-8 rounded-full border border-[#E3DFD3] dark:border-[#35776D]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#123934] dark:text-[#F1FAF7] leading-tight max-w-[120px] truncate">
                  {user ? user.displayName || user.email?.split('@')[0] || 'Authenticated User' : 'Guest Mode'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[10px] text-[#3B5B56] dark:text-[#86BEB4] hover:text-[#0F766E] dark:hover:text-[#5EEAD4] text-left transition-colors font-semibold tracking-wide uppercase mt-0.5 cursor-pointer"
                >
                  {user ? 'Sign Out' : 'Exit Guest'}
                </button>
              </div>
            </div>
          )}

          {/* Engine Status Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2 bg-[#FFFEFA]/95 dark:bg-[#183A35] border border-[#E3DFD3] dark:border-[#2A5E56] px-2.5 sm:px-3.5 py-1.5 rounded-full shadow-xs">
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  engineStatus === 'ready'
                    ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                    : engineStatus === 'offline'
                    ? 'bg-[#D97706]'
                    : 'bg-amber-500'
                }`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  engineStatus === 'ready'
                    ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                    : engineStatus === 'offline'
                    ? 'bg-[#D97706]'
                    : 'bg-amber-500'
                }`}
              ></span>
            </span>
            <span className="font-mono text-[9px] sm:text-[10px] font-semibold text-[#123934] dark:text-[#E2F5F0] tracking-wider uppercase whitespace-nowrap">
              {statusLabel}
            </span>
          </div>

          {/* Sleek Pill Switch Theme Toggle */}
          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="relative w-12 h-6.5 rounded-full bg-[#ECE8DD] dark:bg-[#1D4640] border border-[#D4CFC0] dark:border-[#35776D] p-0.5 flex items-center cursor-pointer transition-colors focus:outline-none shrink-0"
            aria-label="Toggle color theme"
            aria-pressed={isDarkMode}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <span
              className={`w-5.5 h-5.5 rounded-full shadow-sm flex items-center justify-center transform transition-transform duration-300 ${
                isDarkMode ? 'translate-x-0 bg-[#F1FAF7]' : 'translate-x-5.5 bg-[#123934]'
              }`}
              style={{ transitionTimingFunction: 'var(--spring-easing)' }}
            >
              {isDarkMode ? (
                <Moon className="w-3 h-3 text-[#123934]" />
              ) : (
                <Sun className="w-3 h-3 text-amber-300" />
              )}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Tab Dock (Authenticated or Guest) */}
      {!isLandingView && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 inset-x-0 z-40 flex md:hidden items-center justify-around bg-[#FFFEFA]/95 dark:bg-[#153732]/95 backdrop-blur-2xl border-t border-[#E3DFD3] dark:border-[#2A5E56] pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5 px-2"
        >
          <button
            type="button"
            onClick={() => setCurrentScreen(jobMatches.length > 0 ? 'results' : 'input')}
            aria-current={currentScreen !== 'dashboard' ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl min-h-[36px] cursor-pointer ${
              currentScreen !== 'dashboard' ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#3B5B56] dark:text-[#B6DCD4]'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Match</span>
          </button>
          <button
            type="button"
            onClick={handleOpenDashboard}
            aria-current={currentScreen === 'dashboard' ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl min-h-[36px] cursor-pointer ${
              currentScreen === 'dashboard' ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#3B5B56] dark:text-[#B6DCD4]'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
            <span className="text-[10px] font-semibold">Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl min-h-[36px] text-[#3B5B56] dark:text-[#B6DCD4] cursor-pointer"
          >
            {isDarkMode ? <Sun className="w-5 h-5 text-amber-300" /> : <Moon className="w-5 h-5 text-[#123934]" />}
            <span className="text-[10px] font-semibold">Theme</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl min-h-[36px] text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#C2410C] dark:hover:text-amber-300 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-[10px] font-semibold">{user ? 'Sign Out' : 'Exit'}</span>
          </button>
        </nav>
      )}

      {/* Main View Area */}
      <main
        className={`flex-grow flex flex-col relative w-full ${
          isLandingView ? 'h-full justify-center' : 'h-full p-4 sm:p-8'
        }`}
      >
        {isLandingView ? (
          <Login onSignIn={setUser} onGuest={() => setIsGuest(true)} />
        ) : (
          <Suspense
            fallback={
              <div className="flex-grow flex flex-col items-center justify-center p-12">
                <div className="w-10 h-10 border-2 border-[#E3DFD3] dark:border-[#2A5E56] border-t-[#0F766E] dark:border-t-[#2DD4BF] rounded-full animate-spin mb-4"></div>
                <span className="font-mono text-xs font-semibold text-[#3B5B56] dark:text-[#B6DCD4] tracking-widest uppercase">
                  Loading View...
                </span>
              </div>
            }
          >
            {currentScreen === 'input' && (
              <ProfileInput
                onNext={handleStartMatching}
                isModelReady={isEngineReady}
                catalogSkills={catalogSkills}
              />
            )}

            {currentScreen === 'processing' && (
              <ProcessingScreen onCancel={() => setCurrentScreen('input')} />
            )}

            {currentScreen === 'results' && (
              <JobResults
                matches={jobMatches}
                userSkills={userSkillsText}
                onStartOver={() => setCurrentScreen('input')}
              />
            )}

            {currentScreen === 'dashboard' && (
              <Dashboard
                key={dashboardResetKey}
                user={user}
                userProfile={userProfile}
                jobMatches={jobMatches}
                isDarkMode={isDarkMode}
                onBack={() => setCurrentScreen(jobMatches.length > 0 ? 'results' : 'input')}
              />
            )}
          </Suspense>
        )}
      </main>
    </div>
  );
}

export default App;
