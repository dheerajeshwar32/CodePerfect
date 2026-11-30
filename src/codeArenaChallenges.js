const CHALLENGE_SUITES = [
  {
    id: 'rate-limit',
    match: /(distributed|backend|node|go|java|microservice|api|aws|cloud|kubernetes|docker|sre|devops|terraform)/i,
    title: 'Sliding Window Rate Limiter',
    prompt:
      'Implement solve(timestamps, windowMs, limit): given sorted request timestamps (ms), return an array of booleans indicating whether each request is allowed without exceeding `limit` accepted requests within the trailing `windowMs` (inclusive: ts - prev < windowMs counts inside window).',
    starterCode: `function solve(timestamps, windowMs, limit) {
  const accepted = [];
  return timestamps.map((ts) => {
    while (accepted.length > 0 && ts - accepted[0] >= windowMs) {
      accepted.shift();
    }
    if (accepted.length < limit) {
      accepted.push(ts);
      return true;
    }
    return false;
  });
}`,
    tests: [
      {
        label: 'Allows up to limit inside window',
        args: [[100, 200, 300, 400], 500, 3],
        expected: [true, true, true, false],
      },
      {
        label: 'Evicts expired requests after window slides',
        args: [[100, 200, 700], 500, 1],
        expected: [true, false, true],
      },
      {
        label: 'Handles empty traffic burst cleanly',
        args: [[], 1000, 2],
        expected: [],
      },
    ],
  },
  {
    id: 'ui-debounce',
    match: /(react|frontend|typescript|javascript|next\.js|css|html|ui|ux|design|figma|redux|webgl)/i,
    title: 'Normalize & Deduplicate Skill Tokens',
    prompt:
      'Implement solve(rawList): clean messy skill tags by trimming whitespace, ignoring empty strings, deduplicating case-insensitively (keeping first occurrence casing), and returning an array.',
    starterCode: `function solve(rawList) {
  const seen = new Set();
  const result = [];
  for (const item of rawList) {
    const clean = String(item || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}`,
    tests: [
      {
        label: 'Preserves first-seen casing and strips whitespace',
        args: [[' React ', 'TypeScript', 'react', '  ', 'Next.js']],
        expected: ['React', 'TypeScript', 'Next.js'],
      },
      {
        label: 'Handles duplicates across mixed case',
        args: [['CSS', 'css', 'UI/UX', 'ui/ux']],
        expected: ['CSS', 'UI/UX'],
      },
      {
        label: 'Returns empty array when all entries blank',
        args: [['', '   ']],
        expected: [],
      },
    ],
  },
  {
    id: 'ml-cosine',
    match: /(python|pytorch|tensorflow|llm|transformer|nlp|ai|ml|machine learning|data|sql|spark|cuda|vector)/i,
    title: 'Cosine Similarity Kernel',
    prompt:
      'Implement solve(vecA, vecB): compute the normalized cosine similarity rounded to 4 decimals (`Number((dot / (normA * normB)).toFixed(4))`). Return 0 if either vector has zero magnitude.',
    starterCode: `function solve(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return Number((dot / (Math.sqrt(normA) * Math.sqrt(normB))).toFixed(4));
}`,
    tests: [
      {
        label: 'Returns 1 for identical vectors',
        args: [[1, 2, 3], [1, 2, 3]],
        expected: 1,
      },
      {
        label: 'Returns 0 for orthogonal vectors',
        args: [[1, 0, 0], [0, 1, 0]],
        expected: 0,
      },
      {
        label: 'Safely handles zero-magnitude vector',
        args: [[0, 0], [3, 4]],
        expected: 0,
      },
    ],
  },
];

const FALLBACK_CHALLENGE = {
  id: 'semver-merge',
  title: 'Merge Overlapping Availability Intervals',
  prompt:
    'Implement solve(intervals): given [start, end] pairs in any order, sort and merge overlapping or touching intervals.',
  starterCode: `function solve(intervals) {
  if (!intervals.length) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [[sorted[0][0], sorted[0][1]]];
  for (let i = 1; i < sorted.length; i++) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}`,
  tests: [
    {
      label: 'Merges unsorted overlapping windows',
      args: [[[8, 10], [1, 3], [2, 6]]],
      expected: [[1, 6], [8, 10]],
    },
    {
      label: 'Combines touching boundaries cleanly',
      args: [[[1, 4], [4, 5]]],
      expected: [[1, 5]],
    },
    {
      label: 'Handles empty interval list',
      args: [[]],
      expected: [],
    },
  ],
};

export function getChallengeForSkill(skillName = '') {
  const found = CHALLENGE_SUITES.find((suite) => suite.match.test(String(skillName)));
  return found || FALLBACK_CHALLENGE;
}

export function deepEqualValues(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((val, idx) => deepEqualValues(val, b[idx]));
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => deepEqualValues(a[key], b[key]));
  }
  return false;
}

export function evaluateChallengeCodeDirect(sourceCode, tests = []) {
  try {
    const factory = new Function(
      `${sourceCode}\nreturn typeof solve === 'function' ? solve : null;`
    );
    const solveFn = factory();
    if (typeof solveFn !== 'function') {
      return {
        passed: false,
        error: 'Function `solve(...)` must be defined.',
        results: tests.map((t) => ({ label: t.label, passed: false, expected: t.expected, actual: undefined })),
      };
    }

    const results = tests.map((t) => {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(t.args));
        const actual = solveFn(...clonedArgs);
        return {
          label: t.label,
          passed: deepEqualValues(actual, t.expected),
          expected: t.expected,
          actual,
        };
      } catch (err) {
        return {
          label: t.label,
          passed: false,
          expected: t.expected,
          actual: err?.message || 'Runtime error',
        };
      }
    });

    return {
      passed: results.every((r) => r.passed),
      error: '',
      results,
    };
  } catch (err) {
    return {
      passed: false,
      error: err?.message || 'Syntax error in solution code.',
      results: [],
    };
  }
}

/**
 * Executes user code in an isolated Blob Web Worker with a strict timeout
 * so infinite loops or forbidden network calls cannot lock or escape the UI.
 */
export function runChallengeInSandbox(sourceCode, tests = [], timeoutMs = 1500) {
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
    return Promise.resolve(evaluateChallengeCodeDirect(sourceCode, tests));
  }

  return new Promise((resolve) => {
    const workerSource = `
      const deepEqualValues = ${deepEqualValues.toString()};
      self.onmessage = function(e) {
        const { code, tests } = e.data;
        try {
          const runFactory = new Function('fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts',
            '"use strict";\\n' + code + '\\nreturn typeof solve === "function" ? solve : null;'
          );
          const solveFn = runFactory(undefined, undefined, undefined, undefined);
          if (typeof solveFn !== 'function') {
            self.postMessage({ passed: false, error: 'Please define function solve(...).', results: [] });
            return;
          }
          const results = tests.map(function(t) {
            try {
              const args = JSON.parse(JSON.stringify(t.args));
              const actual = solveFn.apply(null, args);
              return { label: t.label, passed: deepEqualValues(actual, t.expected), expected: t.expected, actual: actual };
            } catch (err) {
              return { label: t.label, passed: false, expected: t.expected, actual: String(err && err.message || err) };
            }
          });
          self.postMessage({
            passed: results.length > 0 && results.every(function(r) { return r.passed; }),
            error: '',
            results: results
          });
        } catch (err) {
          self.postMessage({ passed: false, error: String(err && err.message || err), results: [] });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        passed: false,
        error: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        results: [],
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve(event.data);
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve({
        passed: false,
        error: err?.message || 'Sandbox execution failed.',
        results: [],
      });
    };

    worker.postMessage({ code: sourceCode, tests });
  });
}
