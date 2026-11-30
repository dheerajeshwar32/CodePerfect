import { hasSkill } from './matcher.js';

export const TOTAL_INTERVIEW_ROUNDS = 3;

const DEFAULT_FOCUS_TRACKS = [
  {
    match: /(frontend|react|ui|ux|web)/i,
    tracks: [
      {
        focusLabel: 'Rendering & State Architecture',
        buildPrompt: (skill, jobTitle) =>
          `For a ${jobTitle} role using ${skill}, walk me through how you prevent unnecessary re-renders, keep UI latency snappy, and structure client state under heavy live updates.`,
      },
      {
        focusLabel: 'Accessibility & Resilient UX',
        buildPrompt: (skill, jobTitle) =>
          `Suppose a critical flow built with ${skill} fails intermittently on slow networks. How would you architect optimistic UI, keyboard accessibility, and recovery states for ${jobTitle}?`,
      },
      {
        focusLabel: 'Core Web Vitals & Delivery',
        buildPrompt: (skill, jobTitle) =>
          `How do you measure and enforce performance budgets (LCP, INP, bundle size) in production for a ${jobTitle} team shipping ${skill} features weekly?`,
      },
    ],
  },
  {
    match: /(ai|ml|machine learning|data|llm|research|pytorch)/i,
    tracks: [
      {
        focusLabel: 'Model Latency vs. Quality',
        buildPrompt: (skill, jobTitle) =>
          `In a ${jobTitle} setting with ${skill}, tell me about a time you had to trade off model accuracy, inference latency, or memory footprint—and how you evaluated the result.`,
      },
      {
        focusLabel: 'Evaluation & Data Drift',
        buildPrompt: (skill, jobTitle) =>
          `For a ${jobTitle} role, how do you design offline benchmarks and live monitoring for a ${skill} pipeline so silent quality regressions never reach users undetected?`,
      },
      {
        focusLabel: 'Serving Scale & Cost Control',
        buildPrompt: (skill, jobTitle) =>
          `Imagine request volume spikes 10x overnight on your ${skill} service. Walk through batching, quantization, caching, and fallback strategies for a ${jobTitle} stack.`,
      },
    ],
  },
  {
    match: /(devops|sre|cloud|platform|security|infrastructure|kubernetes)/i,
    tracks: [
      {
        focusLabel: 'Reliability & Blast Radius',
        buildPrompt: (skill, jobTitle) =>
          `Walk through how you design deployments, health checks, and rollback automation around ${skill} to limit blast radius in a ${jobTitle} environment.`,
      },
      {
        focusLabel: 'Observability & Incident Triage',
        buildPrompt: (skill, jobTitle) =>
          `In a ${jobTitle} incident at 2 AM, latency triples and error budgets burn fast on a ${skill}-backed service. How do you isolate root cause quickly using traces, metrics, and logs?`,
      },
      {
        focusLabel: 'Zero-Trust & Cost Governance',
        buildPrompt: (skill, jobTitle) =>
          `For a ${jobTitle} platform relying on ${skill}, how do you enforce least-privilege access while keeping multi-region cloud spend predictable?`,
      },
    ],
  },
];

const GENERAL_TRACKS = [
  {
    focusLabel: 'System Architecture & Tradeoffs',
    buildPrompt: (skill, jobTitle) =>
      `Thinking as a ${jobTitle}, tell me about a hard architectural decision involving ${skill}. What constraints forced your hand, what alternatives did you reject, and what broke first?`,
  },
  {
    focusLabel: 'Bottlenecks & Observability',
    buildPrompt: (skill, jobTitle) =>
      `Suppose your ${skill} component becomes a bottleneck under peak load for ${jobTitle}. How do you profile it, isolate the constraint, and verify the fix with real metrics?`,
  },
  {
    focusLabel: 'Production Quality & Ownership',
    buildPrompt: (skill, jobTitle) =>
      `As a ${jobTitle}, how do you structure tests, failure handling, and code reviews around ${skill} so new teammates can ship safely without causing regressions?`,
  },
];

function pickPrimarySkill(jobSkills = [], userSkills = []) {
  const cleanJobSkills = Array.isArray(jobSkills) ? jobSkills.filter(Boolean) : [];
  const cleanUserSkills = Array.isArray(userSkills) ? userSkills.filter(Boolean) : [];
  const userText = cleanUserSkills.join(', ');

  const shared = cleanJobSkills.find((skill) => hasSkill(skill, userText));
  return shared || cleanJobSkills[0] || cleanUserSkills[0] || 'distributed software architecture';
}

function getTracksForRole(jobTitle = '') {
  const matched = DEFAULT_FOCUS_TRACKS.find((entry) => entry.match.test(jobTitle));
  return matched ? matched.tracks : GENERAL_TRACKS;
}

export function buildOpeningQuestion({ jobTitle = 'Senior Software Engineer', jobSkills = [], userSkills = [] }) {
  const tracks = getTracksForRole(jobTitle);
  const primarySkill = pickPrimarySkill(jobSkills, userSkills);
  const opener = tracks[0];

  return {
    focusLabel: opener.focusLabel,
    question: opener.buildPrompt(primarySkill, jobTitle),
  };
}

const CONCEPT_PROBES = [
  {
    id: 'cache',
    pattern: /\b(cache|caching|redis|memcached|cdn|stale|ttl)\b/i,
    focusLabel: 'Cache Invalidation & Stampede',
    question: (term) =>
      `You brought up ${term}. How would you handle cache invalidation races, hot-key thundering herds, and fallback load on the backing store if cache hit rate drops suddenly?`,
    matchedNote: 'Included caching strategy',
  },
  {
    id: 'db',
    pattern: /\b(postgres|postgresql|sql|mysql|database|index|query|sharding|mongo|nosql|dynamo|transaction)\b/i,
    focusLabel: 'Data Model & Query Bottlenecks',
    question: (term) =>
      `Since your design depends on ${term}, what query patterns or lock contention break first as table rows grow 50x, and how would you migrate schemas with zero downtime?`,
    matchedNote: 'Grounded solution in data storage',
  },
  {
    id: 'async',
    pattern: /\b(queue|kafka|sqs|worker|async|webhook|event|pub\/sub|retry|stream)\b/i,
    focusLabel: 'Idempotency & Backpressure',
    question: (term) =>
      `When using ${term}, how do you guarantee idempotent processing across duplicate deliveries, poison messages, and downstream consumer slowdowns?`,
    matchedNote: 'Leveraged asynchronous decoupling',
  },
  {
    id: 'react_ui',
    pattern: /\b(react|next\.js|nextjs|memo|usememo|virtualiz|hydration|bundle|dom|state|redux|zustand)\b/i,
    focusLabel: 'Concurrency & Edge Rendering',
    question: (term) =>
      `Diving deeper into ${term}: how do you debug stale closures, race conditions across out-of-order network responses, and layout shifts on low-end mobile devices?`,
    matchedNote: 'Referenced frontend rendering mechanics',
  },
  {
    id: 'ml',
    pattern: /\b(model|llm|embedding|rag|vector|token|fine-?tun|quantiz|pytorch|gpu|cuda|transformer)\b/i,
    focusLabel: 'Evals, Hallucinations & Fallbacks',
    question: (term) =>
      `Zooming in on ${term}: how do you catch silent quality regressions or tail-latency spikes in production, and what deterministic guardrail catches bad model outputs?`,
    matchedNote: 'Applied ML/AI system primitives',
  },
  {
    id: 'infra',
    pattern: /\b(docker|kubernetes|k8s|aws|terraform|ci\/cd|canary|rollback|autoscale|load balancer)\b/i,
    focusLabel: 'Failover & Rollback Safety',
    question: (term) =>
      `Regarding ${term}: what happens if a bad config or dependency failure slips past staging—how fast can traffic drain, state stay intact, and recovery verify automatically?`,
    matchedNote: 'Addressed deployment & infrastructure controls',
  },
];

export function analyzeAnswerSignals(answerText = '', targetSkills = []) {
  const trimmed = String(answerText || '').trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const hasMetrics =
    /\b\d+(?:\.\d+)?\s*(?:%|ms|s|sec|seconds?|minutes?|hours?|hrs?|x|k|m|mb|gb|rps|qps|users?|requests?)\b/i.test(
      trimmed
    ) || /\b(?:p95|p99|sla|slo|latency|throughput|conversion)\b/i.test(trimmed);
  const hasTradeoffs =
    /\b(?:trade-?offs?|versus|vs\.?|instead|however|downsides?|costs?|because|drawbacks?|balance|choose|chose|alternatives?)\b/i.test(
      trimmed
    );
  const hasReliability =
    /\b(?:tests?|testing|tested|monitors?|monitoring|monitored|alerts?|alerting|metrics?|traces?|tracing|logs?|logging|fallbacks?|retr(?:y|ies|ied)|timeouts?|rollbacks?|edge cases?|errors?|observability|canary|health checks?)\b/i.test(
      trimmed
    );

  const matchedSkills = (Array.isArray(targetSkills) ? targetSkills : []).filter((skill) =>
    hasSkill(skill, trimmed)
  );

  const matchedConcepts = CONCEPT_PROBES.map((probe) => {
    const hit = trimmed.match(probe.pattern);
    return hit ? { ...probe, matchedTerm: hit[1] } : null;
  }).filter(Boolean);

  return {
    trimmed,
    wordCount,
    hasMetrics,
    hasTradeoffs,
    hasReliability,
    matchedSkills,
    matchedConcepts,
  };
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

export function buildSessionSummary(turns = []) {
  if (!Array.isArray(turns) || turns.length === 0) {
    return {
      overallScore: 0,
      readinessTier: 'Incomplete Session',
      rubric: { technicalDepth: 0, problemSolving: 0, communication: 0 },
      topStrength: 'Complete at least one round to generate interview telemetry.',
      growthArea: 'Share specific metrics, tradeoffs, and failure modes during answers.',
    };
  }

  const avg = (getter) =>
    clampScore(turns.reduce((sum, turn) => sum + getter(turn), 0) / turns.length);

  const technicalDepth = avg((t) => t.rubric?.technicalDepth ?? t.turnScore ?? 65);
  const problemSolving = avg((t) => t.rubric?.problemSolving ?? t.turnScore ?? 65);
  const communication = avg((t) => t.rubric?.communication ?? t.turnScore ?? 65);
  const overallScore = clampScore((technicalDepth * 0.4) + (problemSolving * 0.35) + (communication * 0.25));

  const readinessTier =
    overallScore >= 82
      ? 'Strong Hire Signal'
      : overallScore >= 68
      ? 'Competitive Contender'
      : overallScore >= 52
      ? 'Developing Foundation'
      : 'Needs Concrete Examples';

  const latestTurn = turns[turns.length - 1];
  const bestTurn = [...turns].sort((a, b) => (b.turnScore || 0) - (a.turnScore || 0))[0];

  return {
    overallScore,
    readinessTier,
    rubric: { technicalDepth, problemSolving, communication },
    topStrength: bestTurn?.strength || 'Demonstrated relevant domain familiarity.',
    growthArea: latestTurn?.gap || 'Anchor claims with numbers, tradeoffs, and failure handling.',
  };
}

export function evaluateInterviewTurnOffline({
  jobTitle = 'Senior Software Engineer',
  jobSkills = [],
  userSkills = [],
  round = 1,
  totalRounds = TOTAL_INTERVIEW_ROUNDS,
  history = [],
  candidateAnswer = '',
}) {
  const combinedTargetSkills = [...new Set([...(jobSkills || []), ...(userSkills || [])])];
  const signals = analyzeAnswerSignals(candidateAnswer, combinedTargetSkills);

  // Score calculation grounded in concrete answer evidence
  let depthScore = 32;
  depthScore += Math.min(24, Math.round(signals.wordCount * 0.45));
  depthScore += Math.min(20, signals.matchedSkills.length * 9 + signals.matchedConcepts.length * 8);
  if (signals.hasMetrics) depthScore += 12;
  if (signals.hasTradeoffs) depthScore += 8;

  let solvingScore = 34;
  solvingScore += Math.min(22, Math.round(signals.wordCount * 0.4));
  if (signals.hasTradeoffs) solvingScore += 18;
  if (signals.hasReliability) solvingScore += 16;
  if (signals.matchedConcepts.length > 0) solvingScore += 8;

  let commsScore = 36;
  if (signals.wordCount >= 18) commsScore += 22;
  else commsScore += Math.round(signals.wordCount * 1.1);
  if (signals.wordCount >= 40 && signals.wordCount <= 220) commsScore += 14;
  if (signals.hasMetrics) commsScore += 14;
  if (signals.hasTradeoffs) commsScore += 10;

  if (signals.wordCount < 6) {
    depthScore = Math.min(depthScore, 34);
    solvingScore = Math.min(solvingScore, 36);
    commsScore = Math.min(commsScore, 38);
  }

  const rubric = {
    technicalDepth: clampScore(depthScore),
    problemSolving: clampScore(solvingScore),
    communication: clampScore(commsScore),
  };
  const turnScore = clampScore(
    rubric.technicalDepth * 0.4 + rubric.problemSolving * 0.35 + rubric.communication * 0.25
  );

  // Build authentic, answer-aware coaching feedback
  let strength = 'Clear directional instinct for the problem.';
  if (signals.matchedConcepts.length > 0) {
    strength = `${signals.matchedConcepts[0].matchedNote} (${signals.matchedConcepts[0].matchedTerm}) and kept focus on the architecture.`;
  } else if (signals.hasMetrics) {
    strength = 'Backed technical reasoning with quantitative impact and measurable constraints.';
  } else if (signals.hasTradeoffs) {
    strength = 'Evaluated explicit engineering tradeoffs rather than jumping straight to one tool.';
  } else if (signals.matchedSkills.length > 0) {
    strength = `Connected answer cleanly to relevant stack skills (${signals.matchedSkills.slice(0, 2).join(', ')}).`;
  } else if (signals.wordCount < 10) {
    strength = 'Provided an initial direct response to kick off the discussion.';
  }

  let gap = 'Add production telemetry (latency, error budgets, or throughput deltas) to sharpen impact.';
  if (signals.wordCount < 12) {
    gap = 'Too brief to evaluate depth—walk through a concrete bottleneck, one rejected alternative, and the measured outcome.';
  } else if (!signals.hasMetrics) {
    gap = 'Missing quantitative baselines—quantify before/after latency, throughput, memory, or cost savings.';
  } else if (!signals.hasTradeoffs) {
    gap = 'Explain the downside of your chosen approach and why simpler alternatives fell short.';
  } else if (!signals.hasReliability) {
    gap = 'Cover failure modes, observability alerts, and safe rollback behavior under degraded dependencies.';
  }

  const isLastRound = round >= totalRounds;
  if (isLastRound) {
    return {
      turnScore,
      strength,
      gap,
      followUpFocus: 'Session Complete',
      nextQuestion: '',
      rubric,
      source: 'local',
    };
  }

  const usedFocuses = new Set(
    (Array.isArray(history) ? history : []).map((h) => String(h.focusLabel || '').toLowerCase())
  );

  // Pick next adaptive follow-up
  const unusedConcept = signals.matchedConcepts.find(
    (c) => !usedFocuses.has(c.focusLabel.toLowerCase())
  );

  let followUpFocus = '';
  let nextQuestion = '';

  if (signals.wordCount < 12) {
    const primary = pickPrimarySkill(jobSkills, userSkills);
    followUpFocus = 'Concrete Example Probe';
    nextQuestion = `Let's make that concrete: describe one specific change you implemented with ${primary}, what went wrong on the first try, and how you verified it worked.`;
  } else if (unusedConcept) {
    followUpFocus = unusedConcept.focusLabel;
    nextQuestion = unusedConcept.question(unusedConcept.matchedTerm);
  } else if (!signals.hasMetrics && !usedFocuses.has('observability & metrics')) {
    followUpFocus = 'Observability & Metrics';
    nextQuestion = `Before declaring victory on that ${jobTitle} change, what specific p95 metrics, SLO alerts, or canary checks would prove it actually improved production?`;
  } else if (!signals.hasReliability && !usedFocuses.has('failure modes & resilience')) {
    followUpFocus = 'Failure Modes & Resilience';
    nextQuestion = `Now stress-test your design: if downstream dependencies stall or traffic spikes 10x, how does your system degrade gracefully without cascading failures?`;
  } else {
    const missingSkill = (Array.isArray(jobSkills) ? jobSkills : []).find(
      (s) => !hasSkill(s, `${(userSkills || []).join(', ')} ${candidateAnswer}`)
    );
    const tracks = getTracksForRole(jobTitle);
    const fallbackTrack = tracks.find((t) => !usedFocuses.has(t.focusLabel.toLowerCase())) || tracks[round % tracks.length];
    followUpFocus = missingSkill ? `${missingSkill} Integration` : fallbackTrack.focusLabel;
    nextQuestion = missingSkill
      ? `To round out this ${jobTitle} design, how would you integrate ${missingSkill} cleanly here without increasing operational complexity for the team?`
      : fallbackTrack.buildPrompt(pickPrimarySkill(jobSkills, userSkills), jobTitle);
  }

  return {
    turnScore,
    strength,
    gap,
    followUpFocus,
    nextQuestion,
    rubric,
    source: 'local',
  };
}
