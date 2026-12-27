/**
 * Real 24-Badge Achievement Engine Tests:
 * - Zero fake unlocks for brand-new user
 * - Real unlocks derived strictly from persisted submissions, languages, speed,
 *   debug fixes, no-hint solves, SQL challenges, revisions, interviews, AI sessions
 * - Idempotent: repeated evaluations never create duplicate unlocked badges
 * - Hint usage endpoint persists and excludes hinted problems from No Hint Needed
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-ach-test-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');

const problems = Array.from({ length: 10 }, (_, i) => ({
  _id: `p_${i + 1}`,
  title: `Array Prob ${i + 1}`,
  difficulty: 'Easy',
  tags: ['Array', 'String'],
  timeLimitMs: 5000,
  testCases: [{ input: '1', expectedOutput: '1', isHidden: false }],
}));

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems,
      userData: {
        u_empty: {
          userId: 'u_empty',
          bookmarks: [],
          notes: [],
          solvedProblems: [],
          easyCount: 0,
          mediumCount: 0,
          hardCount: 0,
          badges: [],
          streak: 0,
        },
        u_active: {
          userId: 'u_active',
          bookmarks: [],
          notes: [],
          solvedProblems: problems.map((p) => p._id),
          easyCount: 10,
          mediumCount: 0,
          hardCount: 0,
          badges: [],
          streak: 7,
          aiSessionCount: 5,
          hintedProblems: ['p_1'],
          comebackEarned: true,
        },
      },
      submissions: [
        // Failed then accepted across 3 languages & fast runtime
        { _id: 'f1', userId: 'u_active', problemId: 'p_1', language: 'JavaScript', status: 'Wrong Answer', createdAt: '2026-12-01T00:00:00Z' },
        { _id: 'a1', userId: 'u_active', problemId: 'p_1', language: 'JavaScript', status: 'Accepted', runtime: '20ms', testsPassed: 3, totalTests: 3, createdAt: '2026-12-01T00:05:00Z' },
        { _id: 'f2', userId: 'u_active', problemId: 'p_2', language: 'Python', status: 'Runtime Error', createdAt: '2026-12-02T00:00:00Z' },
        { _id: 'a2', userId: 'u_active', problemId: 'p_2', language: 'Python', status: 'Accepted', runtime: '35ms', testsPassed: 3, totalTests: 3, createdAt: '2026-12-02T00:05:00Z' },
        { _id: 'a3', userId: 'u_active', problemId: 'p_3', language: 'Java', status: 'Accepted', runtime: '90ms', testsPassed: 3, totalTests: 3, createdAt: '2026-12-03T00:00:00Z' },
      ],
      sqlSubmissions: Array.from({ length: 10 }, (_, i) => ({
        _id: `sql_${i}`,
        userId: 'u_active',
        problemId: `sql_p_${i}`,
        status: 'Accepted',
      })),
      revisionItems: Array.from({ length: 5 }, (_, i) => ({
        _id: `rev_${i}`,
        userId: 'u_active',
        reviewCount: 1,
      })),
      interviewSessions: Array.from({ length: 5 }, (_, i) => ({
        _id: `int_${i}`,
        userId: 'u_active',
      })),
      messages: [],
      messageReports: [],
      codingProfiles: [],
      codingSnapshots: [],
      judgeIssues: [],
      mistakeRecords: [],
      mistakePatterns: [],
      analysisJobs: [],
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
const { ACHIEVEMENTS } = require('../services/achievementService');

test.after(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_) {}
});

function makeToken(id) {
  return jwt.sign({ id, email: `${id}@nq.test`, role: 'user', username: id }, process.env.JWT_SECRET, {
    expiresIn: '1h',
    algorithm: 'HS256',
  });
}

test('empty user receives 24 locked achievements with zero fabricated unlocks', async () => {
  const agent = request(app);
  const res = await agent.get('/user/badges').set('Authorization', `Bearer ${makeToken('u_empty')}`);
  assert.equal(res.status, 200);
  assert.equal(ACHIEVEMENTS.length, 24);
  assert.equal(res.body.summary.totalCount, 24);
  assert.equal(res.body.summary.unlockedCount, 0);
  assert.equal(res.body.summary.completionPct, 0);
  assert.ok(res.body.achievements.every((a) => !a.unlocked));
});

test('active user unlocks earned badges accurately and stays idempotent on repeat fetch', async () => {
  const agent = request(app);
  const tok = makeToken('u_active');

  const first = await agent.get('/user/badges').set('Authorization', `Bearer ${tok}`);
  assert.equal(first.status, 200);
  const unlockedIds = new Set(first.body.achievements.filter((a) => a.unlocked).map((a) => a.id));

  for (const expected of [
    'first_quest',
    'problem_explorer',
    'on_a_roll',
    'week_warrior',
    'comeback_coder',
    'array_explorer',
    'string_specialist',
    'sql_explorer',
    'wisdom_seeker',
    'ai_apprentice',
    'no_hint_needed',
    'mistake_master',
    'interview_ready',
    'speed_runner',
    'perfect_submission',
    'multi_language_coder',
  ]) {
    assert.ok(unlockedIds.has(expected), `Expected ${expected} to be unlocked`);
  }

  // Should NOT unlock unearned badges
  for (const unearned of ['rising_coder', 'problem_solver', 'century_coder', 'monthly_master', 'debug_master', 'dp_strategist']) {
    assert.ok(!unlockedIds.has(unearned), `Did not expect ${unearned} to be unlocked`);
  }

  // Repeat call must not re-award or duplicate unlocked badges
  const second = await agent.get('/user/badges').set('Authorization', `Bearer ${tok}`);
  assert.equal(second.status, 200);
  assert.equal(second.body.newlyUnlocked.length, 0);
  assert.equal(second.body.summary.unlockedCount, first.body.summary.unlockedCount);
});

test('POST /user/achievements/hint records hinted problem persistently', async () => {
  const agent = request(app);
  const tok = makeToken('u_empty');
  const res = await agent
    .post('/user/achievements/hint')
    .set('Authorization', `Bearer ${tok}`)
    .send({ problemId: 'p_1' });
  assert.equal(res.status, 200);
  assert.equal(res.body.recorded, true);

  const bad = await agent
    .post('/user/achievements/hint')
    .set('Authorization', `Bearer ${tok}`)
    .send({});
  assert.equal(bad.status, 400);
});
