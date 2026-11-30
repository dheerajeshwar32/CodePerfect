/**
 * Calculates how closely two AI embeddings match.
 * Returns a score between -1 and 1 (1 is a perfect match).
 */
export function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const DELIM_START = `(?:^|[\\s,;/()\\[\\]{}"'•|:—-])`;
const DELIM_END = `(?=$|[\\s,;/()\\[\\]{}"'•|:!?.—-])`;

const SKILL_ALIASES = {
  'c++': ['c\\+\\+', 'cpp'],
  'c#': ['c#', 'csharp'],
  'tailwind css': ['tailwind css', 'tailwind', 'tailwindcss'],
  'node.js': ['node\\.js', 'nodejs', 'node'],
  'next.js': ['next\\.js', 'nextjs'],
  'react': ['react', 'react\\.js', 'reactjs'],
  'react.js': ['react\\.js', 'react', 'reactjs'],
  'vue.js': ['vue\\.js', 'vuejs', 'vue'],
  'typescript': ['typescript', 'ts'],
  'javascript': ['javascript', 'js'],
  'go': ['go', 'golang'],
  'kubernetes': ['kubernetes', 'k8s'],
  'postgresql': ['postgresql', 'postgres'],
  'ci/cd': ['ci/cd', 'ci-cd', 'cicd'],
  'ui/ux': ['ui/ux', 'ui', 'ux'],
  'rest apis': ['rest apis', 'rest api', 'restful api', 'restful apis'],
  'aws': ['aws', 'amazon web services'],
  'aws iam': ['aws iam', 'iam'],
  'gcp': ['gcp', 'google cloud', 'google cloud platform'],
  'spring boot': ['spring boot', 'springboot'],
  'design systems': ['design systems', 'design system'],
  'a/b testing': ['a/b testing', 'ab testing', 'split testing'],
  'machine learning': ['machine learning', 'ml'],
  'nlp': ['nlp', 'natural language processing'],
  'ai': ['ai', 'artificial intelligence'],
  'llms': ['llms', 'llm', 'large language models'],
};

/**
 * Checks whether a skill appears in user text using boundary rules
 * that preserve symbol-heavy skills like C++, CI/CD, UI/UX, and Next.js.
 */
export function hasSkill(skill, text) {
  if (!text || !skill) return false;
  const rawText = String(text).toLowerCase();
  const target = String(skill).trim().toLowerCase();
  if (!target) return false;

  const patterns = SKILL_ALIASES[target] || [escapeRegExp(target)];
  for (const pattern of patterns) {
    const regex = new RegExp(`${DELIM_START}${pattern}${DELIM_END}`, 'i');
    if (regex.test(rawText)) return true;
  }

  return false;
}

/**
 * Scores a job deterministically against user text when running offline
 * without the WASM embedding model.
 */
export function computeOfflineSimilarity(userSkillsText, job) {
  if (!userSkillsText || !job) return 0;
  const raw = userSkillsText.toLowerCase();
  const jobSkills = Array.isArray(job.skills) ? job.skills : [];
  if (jobSkills.length === 0) return 0;

  let matchedCount = 0;
  for (const skill of jobSkills) {
    if (hasSkill(skill, raw)) matchedCount++;
  }

  const skillRatio = matchedCount / jobSkills.length;
  const titleWords = (job.title || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w.length > 2 && !['senior', 'lead', 'staff', 'principal', 'engineer', 'developer'].includes(w));

  let titleHits = 0;
  for (const word of titleWords) {
    if (hasSkill(word, raw)) titleHits++;
  }
  const titleRatio = titleWords.length > 0 ? titleHits / titleWords.length : 0;

  return Math.min(0.98, skillRatio * 0.8 + titleRatio * 0.2);
}

/**
 * Extracts structured profile data locally from resume text or manual input.
 */
export function buildProfileFromText(rawText, catalogSkills = []) {
  const cleanText = (rawText || '').trim();
  const matchedCatalog = [];
  const seen = new Set();

  for (const skill of catalogSkills) {
    const key = skill.toLowerCase();
    if (!seen.has(key) && hasSkill(skill, cleanText)) {
      seen.add(key);
      matchedCatalog.push(skill);
    }
  }

  let parsedSkills = matchedCatalog;
  if (parsedSkills.length === 0 && cleanText.length > 0) {
    parsedSkills = cleanText
      .split(/[\n,;•|]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 36)
      .slice(0, 12);
  }

  const expMatch = cleanText.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/i);
  const experienceYears = expMatch ? Math.min(30, Math.max(1, parseInt(expMatch[1], 10))) : 3;

  const topPreview = parsedSkills.slice(0, 6).join(', ');
  const summary = topPreview
    ? `Locally analyzed profile featuring ${topPreview} with strong alignment across technical engineering tracks.`
    : 'Custom technical profile analyzed privately on your device.';

  return {
    skills: parsedSkills.length > 0 ? parsedSkills : ['Software Engineering'],
    experienceYears,
    summary,
  };
}

/**
 * Selects up to `limit` distinct roles, prioritizing unique skill profiles first
 * so seniority prefixes of the same role do not crowd out diverse matches.
 */
export function selectTopDiverseMatches(rankedJobs, limit = 9) {
  const seenTitles = new Set();
  const seenSkillSignatures = new Set();
  const distinctJobs = [];

  for (const job of rankedJobs) {
    const title = job?.title;
    if (!title || seenTitles.has(title)) continue;

    const signature = (Array.isArray(job.skills) ? job.skills : [])
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join('|');

    if (seenSkillSignatures.has(signature)) continue;

    seenTitles.add(title);
    seenSkillSignatures.add(signature);
    distinctJobs.push(job);
    if (distinctJobs.length >= limit) return distinctJobs;
  }

  for (const job of rankedJobs) {
    const title = job?.title;
    if (!title || seenTitles.has(title)) continue;
    seenTitles.add(title);
    distinctJobs.push(job);
    if (distinctJobs.length >= limit) break;
  }

  return distinctJobs;
}
