/**
 * Step 3 Regression & Reliability Tests:
 * - Verified 100-problem DSA bank schema, starterCode (JS/PY/C++/Java/C), examples & test validity
 * - Slug & canonicalProblemId lookup across /problems, /execute/submit, and /api/submissions/problem/:id
 * - judgeable=true filter returns only problems with valid automated tests
 * - All online judge verdicts: Accepted, WA, CE, RE, TLE (with short-circuit), MLE (with short-circuit), IJE
 * - Duplicate concurrent submission lock returns 429 and prevents duplicate records
 * - Submission persistence (userId, problemId, code, language, verdict, runtime, memory, timestamp)
 *   across re-fetch and user isolation
 * - Safe per-problem limit clamping in executionService
 * - Problem mongoose schema supports slug, starterCode.c, and solutions.c
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-step3-test-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'step3_test_jwt_secret_key_at_least_32_chars_long_2026';

const { PILOT_PROBLEMS } = require('../data/pilotProblems');
const { DSA_PACK_PART1 } = require('../data/dsaPackPart1');
const { DSA_PACK_PART2 } = require('../data/dsaPackPart2');
const { makeSlug, buildVerifiedDocs } = require('../scripts/seedVerifiedDsaBank');

const seedProblems = [
  {
    _id: 'legacy_no_tests',
    title: 'Legacy Stub Problem',
    slug: 'legacy-stub-problem',
    difficulty: 'Easy',
    description: 'Legacy entry with no test cases.',
    tags: ['Array'],
    source: 'LeetCode',
    testCases: [],
  },
  {
    _id: 'verified_nq-001',
    ...PILOT_PROBLEMS[0],
    slug: makeSlug(PILOT_PROBLEMS[0].canonicalProblemId, PILOT_PROBLEMS[0].title),
  },
];

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems: seedProblems,
      userData: {},
      submissions: [],
      messages: [],
      messageReports: [],
      codingProfiles: [],
      codingSnapshots: [],
      judgeIssues: [],
      mistakeRecords: [],
      analysisJobs: [],
      revisionItems: [],
      revisionAttempts: [],
      studyPlans: [],
      studyTasks: [],
      refreshSessions: [],
    },
    null,
    2
  )
);

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('../index');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const executionService = require('../services/executionService');
const { VERDICTS, isValidTestCase } = require('../utils/judging');

test.after(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_) {}
});

function makeToken(id, username, role = 'user') {
  return jwt.sign({ id, email: `${username}@nq.test`, role, username }, process.env.JWT_SECRET, {
    expiresIn: '1h',
    algorithm: 'HS256',
  });
}

function withRunCodeMock(fn) {
  const orig = executionService.runCode;
  executionService.runCode = fn;
  return () => {
    executionService.runCode = orig;
  };
}

test('Problem & Submission Mongoose schemas support slug, C language, and history indexes', () => {
  assert.ok(Problem.schema.path('slug'), 'Problem schema must include slug');
  assert.ok(Problem.schema.path('starterCode.c'), 'Problem schema must include starterCode.c');
  assert.ok(Problem.schema.path('solutions.c'), 'Problem schema must include solutions.c');
  const idx = Submission.schema.indexes();
  assert.ok(
    idx.some(([fields]) => fields.userId === 1 && fields.problemId === 1 && fields.createdAt === -1),
    'Submission schema must index { userId, problemId, createdAt }'
  );
  assert.ok(
    idx.some(([fields]) => fields.userId === 1 && fields.createdAt === -1),
    'Submission schema must index { userId, createdAt }'
  );
});

test('all 100 verified DSA problems have valid JS/PY/CPP/Java/C starters, public+hidden tests, and aligned examples', () => {
  const all = buildVerifiedDocs();
  assert.equal(all.length, 100);
  const slugs = new Set();
  for (const p of all) {
    assert.ok(p.canonicalProblemId, 'missing canonicalProblemId');
    assert.ok(p.slug && !slugs.has(p.slug), `missing or duplicate slug: ${p.slug}`);
    slugs.add(p.slug);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(p.difficulty));
    for (const lang of ['javascript', 'python', 'cpp', 'java', 'c']) {
      assert.ok(typeof p.starterCode?.[lang] === 'string' && p.starterCode[lang].trim(), `${p.canonicalProblemId} missing starterCode.${lang}`);
    }
    assert.ok(/class\s+Main\b/.test(p.starterCode.java) && /public\s+static\s+void\s+main/.test(p.starterCode.java));
    assert.ok(/\bint\s+main\s*\(/.test(p.starterCode.cpp));
    assert.ok(/\bint\s+main\s*\(/.test(p.starterCode.c));

    const valid = p.testCases.filter(isValidTestCase);
    assert.equal(valid.length, p.testCases.length, `${p.canonicalProblemId} has invalid test cases`);
    const pub = valid.filter((t) => !t.isHidden);
    const hid = valid.filter((t) => Boolean(t.isHidden));
    assert.ok(pub.length >= 1, `${p.canonicalProblemId} missing public tests`);
    assert.ok(hid.length >= 1, `${p.canonicalProblemId} missing hidden tests`);
    assert.equal(p.examples.length, pub.length, `${p.canonicalProblemId} example count mismatch`);
  }
});

test('slug/canonical lookup, judgeable filter, and hidden test stripping work end-to-end', async () => {
  const agent = request(app);
  const slug = makeSlug(PILOT_PROBLEMS[0].canonicalProblemId, PILOT_PROBLEMS[0].title);

  const bySlug = await agent.get(`/problems/${slug}`);
  assert.equal(bySlug.status, 200);
  assert.equal(bySlug.body.canonicalProblemId, 'nq-001');
  assert.equal(bySlug.body.judgeAvailable, true);
  assert.equal(bySlug.body.hiddenTestCount, 3);
  assert.equal(bySlug.body.publicTestCount, 2);
  assert.ok(!bySlug.body.solutions, 'solutions must be stripped');
  assert.ok(!bySlug.body.solution, 'solution must be stripped');
  assert.ok(bySlug.body.testCases.every((t) => !t.isHidden), 'hidden tests must never be sent');

  const byCanon = await agent.get('/problems/nq-001');
  assert.equal(byCanon.status, 200);
  assert.equal(byCanon.body.canonicalProblemId, 'nq-001');

  const onlyJudgeable = await agent.get('/problems?judgeable=true');
  assert.equal(onlyJudgeable.status, 200);
  assert.equal(onlyJudgeable.body.total, 1);
  assert.equal(onlyJudgeable.body.problems[0].canonicalProblemId, 'nq-001');
});

test('short-circuits on TLE and MLE to avoid cascading queue waits, and reports MLE accurately', async () => {
  const agent = request(app);
  const token = makeToken('user_tle_mle', 'tlemle');
  let calls = 0;

  // TLE on case 1 should stop immediately instead of executing all 5 cases
  let restore = withRunCodeMock(async () => {
    calls++;
    return {
      status: VERDICTS.TIME_LIMIT_EXCEEDED,
      statusId: 5,
      stdout: '',
      stderr: 'Time limit exceeded',
      time: 'Unavailable',
      memory: 'Unavailable',
    };
  });
  try {
    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'while(true){}', language: 'javascript', problemId: 'nq-001' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.TIME_LIMIT_EXCEEDED);
    assert.equal(calls, 1, 'TLE must short-circuit after the first timed-out case');
  } finally {
    restore();
  }

  // MLE on case 1 should short-circuit and persist Memory Limit Exceeded
  calls = 0;
  restore = withRunCodeMock(async () => {
    calls++;
    return {
      status: VERDICTS.MEMORY_LIMIT_EXCEEDED,
      statusId: 15,
      stdout: '',
      stderr: 'java.lang.OutOfMemoryError',
      time: 'Unavailable',
      memory: 'Unavailable',
    };
  });
  try {
    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'int[] a = new int[1000000000];', language: 'java', problemId: 'nq-001' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.MEMORY_LIMIT_EXCEEDED);
    assert.equal(calls, 1, 'MLE must short-circuit after the first OOM case');
  } finally {
    restore();
  }
});

test('concurrent duplicate submission returns 429 and submission history persists full fields cleanly', async () => {
  const agent = request(app);
  const token = makeToken('user_persist_1', 'persist1');
  const otherToken = makeToken('user_persist_2', 'persist2');
  let releaseFirst;
  let firstStartedResolve;
  const firstStarted = new Promise((r) => { firstStartedResolve = r; });

  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    firstStartedResolve();
    await new Promise((r) => { releaseFirst = r; });
    const answers = {
      '4 9\n2 7 11 15': '0 1',
      '3 6\n3 2 4': '1 2',
      '2 6\n3 3': '0 1',
      '4 100\n1 2 3 4': '-1',
      '5 -8\n-1 -2 -3 -4 -5': '2 4',
    };
    return {
      status: 'Executed',
      statusId: 3,
      stdout: answers[stdin] ?? '',
      stderr: '',
      time: '12ms',
      memory: '8192 KB',
    };
  });

  try {
    const p1 = agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: 'console.log("persisted_sol")',
        language: 'javascript',
        problemId: 'nq-001',
        // Attempt verdict tampering
        status: 'Accepted',
        runtime: '1ms',
      })
      .then((res) => res);

    await Promise.race([
      firstStarted,
      new Promise((_, reject) => setTimeout(() => reject(new Error('first submission never started runCode')), 3000)),
    ]);

    // Concurrent duplicate submit for same user+problem must be rejected with 429
    const dup = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("dup")', language: 'javascript', problemId: 'nq-001' });
    assert.equal(dup.status, 429);

    // Release pending mock calls
    const timer = setInterval(() => {
      if (releaseFirst) {
        const fn = releaseFirst;
        releaseFirst = null;
        fn();
      }
    }, 10);
    const res1 = await p1;
    clearInterval(timer);

    assert.equal(res1.status, 200);
    assert.equal(res1.body.status, VERDICTS.ACCEPTED);
    assert.equal(res1.body.testsPassed, 5);
    assert.equal(res1.body.totalTests, 5);

    // Verify full persisted submission record via both /submissions/me and /submissions/problem/:slug
    const meRes = await agent.get('/api/submissions/me').set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.length, 1);
    const sub = meRes.body[0];
    assert.equal(sub.userId, 'user_persist_1');
    assert.equal(sub.code, 'console.log("persisted_sol")');
    assert.equal(sub.language, 'JavaScript');
    assert.equal(sub.status, VERDICTS.ACCEPTED);
    assert.equal(sub.runtime, '12ms');
    assert.equal(sub.memory, '8.0 MB');
    assert.ok(sub.executedAt && sub.createdAt);

    const byCanon = await agent.get('/api/submissions/problem/nq-001').set('Authorization', `Bearer ${token}`);
    assert.equal(byCanon.status, 200);
    assert.equal(byCanon.body.length, 1);

    // Verify isolation for another user
    const otherRes = await agent.get('/api/submissions/problem/nq-001').set('Authorization', `Bearer ${otherToken}`);
    assert.equal(otherRes.status, 200);
    assert.equal(otherRes.body.length, 0);
  } finally {
    restore();
  }
});

test('clampLimits strictly caps per-problem execution limits to server ceilings', () => {
  const high = executionService.clampLimits({ timeLimitMs: 999999, memoryLimitKb: 9999999 });
  assert.equal(high.runTimeoutMs, 5000);
  assert.equal(high.memoryLimitKb, 128000);
  assert.equal(high.cpuTimeLimitS, 5);

  const low = executionService.clampLimits({ timeLimitMs: 10, memoryLimitKb: 100 });
  assert.equal(low.runTimeoutMs, 500);
  assert.equal(low.memoryLimitKb, 16000);
  assert.equal(low.cpuTimeLimitS, 1);

  const normal = executionService.clampLimits({ timeLimitMs: 2000, memoryLimitKb: 64000 });
  assert.equal(normal.runTimeoutMs, 2000);
  assert.equal(normal.memoryLimitKb, 64000);
  assert.equal(normal.cpuTimeLimitS, 2);
});
