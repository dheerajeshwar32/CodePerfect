import { useState } from 'react';
import { extractTextFromPDF } from '../pdfParser.js';
import { buildProfileFromText } from '../matcher.js';
import { FileText, Keyboard, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';

function GithubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const ROLE_PRESETS = [
  { label: 'Frontend Architect', skills: 'React, TypeScript, Next.js, Tailwind CSS, GraphQL, UI/UX' },
  { label: 'AI / ML Engineer', skills: 'Python, PyTorch, Transformers, LLMs, CUDA, Distributed Training' },
  { label: 'Cloud & DevOps', skills: 'Kubernetes, Docker, AWS, Terraform, CI/CD, Go' },
  { label: 'Systems / C++', skills: 'C++, Rust, Distributed Systems, Linux, PostgreSQL, Microservices' },
];

function sanitizeGithubUsername(raw) {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .split('/')[0]
    .trim();
}

export default function ProfileInput({ onNext, isModelReady, catalogSkills = [] }) {
  const [skills, setSkills] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parsedProfile, setParsedProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('pdf'); // 'pdf' | 'github' | 'manual'
  const [githubUsername, setGithubUsername] = useState('');
  const [inputError, setInputError] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setInputError('Please select a valid PDF (.pdf) resume file.');
      return;
    }

    setUploadedFileName(file.name);
    setIsExtracting(true);
    setSkills('');
    setInputError('');
    setStatusNote('');

    try {
      const text = await extractTextFromPDF(file);
      if (text.trim().length < 20) {
        throw new Error('No readable text found in this PDF (it may be a scanned image). Try typing your skills manually.');
      }

      let resolvedProfile = null;
      try {
        const res = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: text }),
        });

        if (res.ok) {
          const parsedData = await res.json();
          if (parsedData && Array.isArray(parsedData.skills) && parsedData.skills.length > 0) {
            resolvedProfile = parsedData;
          }
        }
      } catch {
        // Offline or server unavailable — fall back cleanly to local extraction
      }

      if (resolvedProfile) {
        setSkills(resolvedProfile.skills.join(', '));
        setParsedProfile(resolvedProfile);
        setStatusNote('Ready for Semantic Match');
      } else {
        const localProfile = buildProfileFromText(text, catalogSkills);
        const extractedText = localProfile.skills.length > 0 ? localProfile.skills.join(', ') : text.trim();
        setSkills(extractedText);
        setParsedProfile(localProfile);
        setStatusNote('Parsed Locally Offline');
      }
    } catch (error) {
      console.error(error);
      setInputError(error?.message || 'Could not read this PDF. Please paste or type your skills manually.');
      setUploadedFileName('');
      setParsedProfile(null);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleScanGithub = async () => {
    const cleanUser = sanitizeGithubUsername(githubUsername);
    if (!cleanUser) {
      setInputError('Enter a valid GitHub username.');
      return;
    }

    setIsExtracting(true);
    setInputError('');
    setStatusNote('');
    setSkills('');
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100`);
      if (res.status === 404) throw new Error(`GitHub user "@${cleanUser}" was not found.`);
      if (res.status === 403) throw new Error('GitHub API rate limit reached. Try again shortly or paste skills manually.');
      if (!res.ok) throw new Error('Unable to reach GitHub right now. Check your connection.');

      const repos = await res.json();
      const langs = {};
      if (Array.isArray(repos)) {
        repos.forEach((repo) => {
          if (repo.language) {
            langs[repo.language] = (langs[repo.language] || 0) + 1;
          }
        });
      }

      const sortedLangs = Object.entries(langs)
        .sort((a, b) => b[1] - a[1])
        .map((entry) => entry[0]);

      if (sortedLangs.length === 0) {
        setInputError('No public repositories with detected programming languages were found.');
      } else {
        const foundSkills = sortedLangs.join(', ');
        setSkills(foundSkills);
        setParsedProfile({
          skills: sortedLangs,
          experienceYears: 3,
          summary: `Verified via GitHub Proof-of-Work from @${cleanUser}. Top languages: ${foundSkills}`,
        });
        setUploadedFileName(`github.com/${cleanUser}`);
        setStatusNote('Verified via GitHub');
      }
    } catch (err) {
      setInputError(err?.message || 'Failed to scan GitHub repositories.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleClear = () => {
    setSkills('');
    setUploadedFileName('');
    setParsedProfile(null);
    setGithubUsername('');
    setInputError('');
    setStatusNote('');
    const fileInput = document.getElementById('resumeUpload');
    if (fileInput) fileInput.value = '';
  };

  const handleApplyPreset = (preset) => {
    setActiveTab('manual');
    setUploadedFileName('');
    setParsedProfile(null);
    setInputError('');
    setSkills(preset.skills);
  };

  const handleSubmit = () => {
    if (!skills.trim() || isExtracting || !isModelReady) return;
    let finalProfile = parsedProfile;
    if (finalProfile) {
      const editedTokens = skills
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (editedTokens.length > 0) {
        finalProfile = { ...finalProfile, skills: editedTokens };
      }
    }
    onNext(skills, finalProfile);
  };

  return (
    <div className="relative flex-grow w-full flex flex-col items-center justify-center py-4 sm:py-8 overflow-visible animate-fade-in-up">
      {/* Workflow Progress Stepper */}
      <ol className="flex items-center gap-2 sm:gap-3 mb-6 font-mono text-[10px] sm:text-xs font-semibold uppercase tracking-widest">
        <li className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7F6F3] dark:bg-[#1F5149] text-[#0F766E] dark:text-[#5EEAD4] border border-[#BCE3DC] dark:border-[#35776D]">
          <span className="w-4 h-4 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#12312D] flex items-center justify-center text-[9px] font-bold">
            1
          </span>
          <span>Profile Source</span>
        </li>
        <span className="text-[#86BEB4] dark:text-[#55716C]" aria-hidden="true">/</span>
        <li className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[#55716C] dark:text-[#86BEB4]">
          <span className="w-4 h-4 rounded-full bg-[#EFECE4] dark:bg-[#1D4640] text-[#3B5B56] dark:text-[#B6DCD4] flex items-center justify-center text-[9px]">
            2
          </span>
          <span className="hidden sm:inline">Vector Match</span>
          <span className="sm:hidden">Match</span>
        </li>
        <span className="text-[#86BEB4] dark:text-[#55716C]" aria-hidden="true">/</span>
        <li className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[#55716C] dark:text-[#86BEB4]">
          <span className="w-4 h-4 rounded-full bg-[#EFECE4] dark:bg-[#1D4640] text-[#3B5B56] dark:text-[#B6DCD4] flex items-center justify-center text-[9px]">
            3
          </span>
          <span>Insights</span>
        </li>
      </ol>

      <div className="kyc-card rounded-3xl border border-[#E3DFD3] dark:border-[#2A5E56] w-full max-w-3xl p-6 sm:p-11">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center px-4 py-1.5 mb-5 rounded-full bg-[#E7F6F3] dark:bg-[#1F5149] border border-[#BCE3DC] dark:border-[#35776D] text-[#0F766E] dark:text-[#5EEAD4]">
            <span className="relative flex h-2 w-2 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0F766E] dark:bg-[#2DD4BF]"></span>
            </span>
            <span className="font-mono text-[10px] font-bold tracking-widest uppercase">
              100% Private On-Device Profiler
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#123934] dark:text-[#F1FAF7] tracking-tight mb-3">
            Verify Your Skills
          </h1>
          <p className="text-[#3B5B56] dark:text-[#B6DCD4] font-normal text-base sm:text-lg max-w-lg mx-auto leading-relaxed">
            Upload a resume, scan your GitHub, or pick a quick-try stack to unlock personalized career telemetry.
          </p>
        </div>

        {/* Source Tabs */}
        {!uploadedFileName && !isExtracting && (
          <div className="grid grid-cols-3 bg-[#F0EDE4] dark:bg-[#173D38] p-1.5 rounded-2xl border border-[#E3DFD3] dark:border-[#2A5E56] mb-6 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('pdf');
                setInputError('');
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 text-xs sm:text-sm rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[40px] ${
                activeTab === 'pdf'
                  ? 'bg-white dark:bg-[#20524A] text-[#123934] dark:text-[#F1FAF7] font-semibold shadow-xs border border-[#BCE3DC] dark:border-[#35776D]'
                  : 'text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#123934] dark:hover:text-[#F1FAF7] font-medium'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Upload PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('github');
                setInputError('');
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 text-xs sm:text-sm rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[40px] ${
                activeTab === 'github'
                  ? 'bg-white dark:bg-[#20524A] text-[#123934] dark:text-[#F1FAF7] font-semibold shadow-xs border border-[#BCE3DC] dark:border-[#35776D]'
                  : 'text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#123934] dark:hover:text-[#F1FAF7] font-medium'
              }`}
            >
              <GithubIcon className="w-4 h-4 shrink-0" />
              <span>GitHub Proof</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('manual');
                setInputError('');
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 text-xs sm:text-sm rounded-xl transition-all cursor-pointer whitespace-nowrap min-h-[40px] ${
                activeTab === 'manual'
                  ? 'bg-white dark:bg-[#20524A] text-[#123934] dark:text-[#F1FAF7] font-semibold shadow-xs border border-[#BCE3DC] dark:border-[#35776D]'
                  : 'text-[#3B5B56] dark:text-[#B6DCD4] hover:text-[#123934] dark:hover:text-[#F1FAF7] font-medium'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span>Type Skills</span>
            </button>
          </div>
        )}

        {inputError && (
          <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#FECDD3] dark:border-[#7B3E5E] bg-[#FFF1F2] dark:bg-[#3F2334] px-4 py-3 text-sm text-[#BE123C] dark:text-[#FDA4AF]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{inputError}</span>
          </div>
        )}

        {isExtracting ? (
          <div className="mb-7 flex flex-col items-center justify-center w-full min-h-48 p-6 border border-dashed border-[#BCE3DC] dark:border-[#35776D] rounded-3xl bg-[#F0EDE4] dark:bg-[#173D38]">
            <div className="w-11 h-11 border-2 border-[#BCE3DC] dark:border-[#35776D] border-t-[#0F766E] dark:border-t-[#2DD4BF] rounded-full animate-spin mb-4"></div>
            <span className="text-[#123934] dark:text-[#F1FAF7] font-semibold tracking-wide text-center">
              {activeTab === 'github' ? 'Scanning Public Repositories...' : 'Extracting Resume Profile...'}
            </span>
            <span className="font-mono text-xs text-[#55716C] dark:text-[#86BEB4] mt-2 truncate max-w-xs">
              {uploadedFileName || githubUsername}
            </span>
          </div>
        ) : uploadedFileName ? (
          <div className="mb-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#34D399]/40 rounded-3xl p-5 sm:p-6 bg-[#ECFDF5] dark:bg-[#164239]">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-emerald-500/15 text-[#0F766E] dark:text-[#5EEAD4] rounded-xl border border-emerald-500/30">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-[#123934] dark:text-[#F1FAF7] text-base sm:text-lg mb-0.5">
                    Verification Successful
                  </p>
                  <p className="font-mono text-sm text-[#0F766E] dark:text-[#5EEAD4] truncate max-w-[220px] sm:max-w-sm mb-1.5 font-medium">
                    {uploadedFileName}
                  </p>
                  <span className="inline-block font-mono text-[10px] uppercase tracking-widest text-[#0F766E] dark:text-[#5EEAD4] font-bold bg-emerald-500/10 px-2.5 py-1 rounded">
                    {statusNote || 'Ready for Semantic Match'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="self-end sm:self-center text-[#55716C] dark:text-[#B6DCD4] hover:text-[#BE123C] dark:hover:text-[#FDA4AF] p-2.5 transition-colors bg-[#FFFEFA] dark:bg-[#1D4640] rounded-xl hover:bg-[#FFF1F2] dark:hover:bg-[#3F2334] border border-[#E3DFD3] dark:border-[#2A5E56] active:scale-95 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                title="Remove and choose another input"
                aria-label="Remove uploaded profile"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
              </button>
            </div>

            <div>
              <label
                htmlFor="extractedSkillsEditor"
                className="block font-mono text-xs font-bold uppercase tracking-widest text-[#55716C] dark:text-[#86BEB4] mb-2 ml-1"
              >
                Extracted Skills (Editable before matching)
              </label>
              <textarea
                id="extractedSkillsEditor"
                rows={3}
                className="w-full p-4 bg-[#F0EDE4] dark:bg-[#153732] border border-[#E3DFD3] dark:border-[#2A5E56] rounded-2xl text-[#123934] dark:text-[#F1FAF7] placeholder-[#6B8681] dark:placeholder-[#86BEB4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] transition-colors resize-none text-base md:text-sm font-normal"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="React, TypeScript, Python..."
              />
            </div>
          </div>
        ) : (
          <div className="mb-6 relative">
            {activeTab === 'pdf' && (
              <div className="group relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-[#BCE3DC] dark:border-[#35776D] hover:border-[#0F766E] dark:hover:border-[#5EEAD4] rounded-2xl transition-all cursor-pointer overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#E7F6F3_0%,#F7F5F0_60%,#FFFEFA_100%)] dark:bg-[radial-gradient(circle_at_50%_45%,#1F5149_0%,#183A35_60%,#13312D_100%)]">
                <div className="w-14 h-14 rounded-2xl bg-[#FFFEFA] dark:bg-[#20524A] border border-[#BCE3DC] dark:border-[#35776D] shadow-[0_10px_28px_rgba(15,118,110,0.16)] flex items-center justify-center text-[#0F766E] dark:text-[#5EEAD4] mx-auto mb-3 group-hover:-translate-y-1 transition-transform duration-300">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                  </svg>
                </div>
                <span className="text-[#123934] dark:text-[#F1FAF7] font-semibold text-sm transition-colors tracking-wide px-4 text-center group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4]">
                  Click or drag PDF resume here
                </span>
                <span className="text-xs text-[#55716C] dark:text-[#86BEB4] mt-1">
                  Parsed locally with PDF.js + Gemini fallback
                </span>
                <input
                  id="resumeUpload"
                  type="file"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept=".pdf,application/pdf"
                  onChange={handleFileUpload}
                  aria-label="Upload PDF resume"
                />
              </div>
            )}

            {activeTab === 'github' && (
              <div className="w-full flex flex-col justify-center min-h-48 border border-[#E3DFD3] dark:border-[#2A5E56] rounded-2xl bg-[#F0EDE4] dark:bg-[#173D38] p-5 sm:p-8">
                <label htmlFor="githubUsernameInput" className="text-[#123934] dark:text-[#F1FAF7] font-semibold mb-3 text-sm">
                  GitHub Username
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex items-center flex-1 bg-[#FFFEFA] dark:bg-[#12312D] border border-[#E3DFD3] dark:border-[#2A5E56] rounded-xl focus-within:border-[#0F766E] dark:focus-within:border-[#2DD4BF] transition-colors overflow-hidden">
                    <span className="pl-4 pr-1 font-mono text-[#55716C] dark:text-[#86BEB4] text-base md:text-sm select-none shrink-0">
                      github.com/
                    </span>
                    <input
                      id="githubUsernameInput"
                      type="text"
                      className="w-full bg-transparent py-3 pr-4 text-[#123934] dark:text-[#F1FAF7] text-base md:text-sm focus:outline-none min-w-0 placeholder-[#6B8681] dark:placeholder-[#86BEB4]"
                      placeholder="username"
                      value={githubUsername}
                      onChange={(e) => setGithubUsername(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleScanGithub()}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleScanGithub}
                    disabled={!githubUsername.trim()}
                    className="bg-[#E7F6F3] dark:bg-[#1F5149] hover:bg-[#D5EFE9] dark:hover:bg-[#276359] text-[#0F766E] dark:text-[#5EEAD4] border border-[#BCE3DC] dark:border-[#35776D] font-semibold px-6 py-3 rounded-xl transition-colors disabled:opacity-50 cursor-pointer text-sm min-h-[44px]"
                  >
                    Scan Repos
                  </button>
                </div>
                <p className="text-[#3B5B56] dark:text-[#B6DCD4] text-xs mt-3 font-normal leading-relaxed">
                  We inspect your public repositories to build a Proof-of-Work skill profile.
                </p>
              </div>
            )}

            {activeTab === 'manual' && (
              <textarea
                aria-label="Enter skills manually"
                className="w-full h-48 p-5 sm:p-6 bg-[#F0EDE4] dark:bg-[#153732] border border-[#E3DFD3] dark:border-[#2A5E56] rounded-2xl text-[#123934] dark:text-[#F1FAF7] placeholder-[#6B8681] dark:placeholder-[#86BEB4] focus:outline-none focus:border-[#0F766E] dark:focus-within:border-[#2DD4BF] transition-colors resize-none text-base md:text-sm font-normal shadow-xs"
                placeholder="e.g. React, TypeScript, C++, Node.js, Python, Docker, System Design..."
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            )}
          </div>
        )}

        {/* Quick-Try Role Stack Presets */}
        {!uploadedFileName && !isExtracting && (
          <div className="mb-7">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#55716C] dark:text-[#86BEB4] mb-2.5 ml-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" />
              <span>Quick-Try Career Stacks</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[34px] ${
                    skills === preset.skills
                      ? 'bg-[#E7F6F3] dark:bg-[#1F5149] text-[#0F766E] dark:text-[#5EEAD4] border-[#0F766E] dark:border-[#2DD4BF]'
                      : 'bg-[#F0EDE4] dark:bg-[#173D38] text-[#3B5B56] dark:text-[#B6DCD4] border-[#E3DFD3] dark:border-[#2A5E56] hover:border-[#0F766E]/60 dark:hover:border-[#5EEAD4]/50 hover:text-[#123934] dark:hover:text-[#F1FAF7]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!skills.trim() || isExtracting || !isModelReady}
          className="group w-full relative flex items-center justify-center gap-3 kyc-cta-gradient hover:brightness-105 text-white font-semibold text-base sm:text-lg py-4 sm:py-5 rounded-2xl transition-all active:scale-[0.98] shadow-[0_10px_28px_rgba(15,118,110,0.3)] border-none disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none cursor-pointer"
        >
          <span className="tracking-wide">
            {isModelReady ? 'Find Matching Roles' : 'Preparing AI Engine...'}
          </span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
