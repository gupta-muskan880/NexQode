/**
 * NexQode Achievement Evaluation Service (24 Real Achievements).
 *
 * - Derives every metric strictly from persisted database records (zero fabrication).
 * - Preserves existing user badges and avoids awarding duplicates.
 * - Persists unlock timestamps cleanly in UserData.badges.
 */
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserData = require('../models/UserData');
const { SQLSubmission, InterviewSession } = require('../models/PlatformModels');
const { RevisionItem } = require('../models/Learning');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { JUDGED_STATUSES } = require('../utils/judging');
const { createEmptyUserData } = require('../utils/badges');
const { isValidObjectId } = require('../utils/sanitize');

const ACHIEVEMENTS = Object.freeze([
  // Getting Started
  { id: 'first_quest',      name: 'First Quest',       category: 'Getting Started',   rarity: 'Common',    metric: 'solved',            target: 1,   description: 'Solve your first problem.' },
  { id: 'problem_explorer', name: 'Problem Explorer',  category: 'Getting Started',   rarity: 'Common',    metric: 'solved',            target: 10,  description: 'Solve 10 problems.' },
  { id: 'rising_coder',     name: 'Rising Coder',      category: 'Getting Started',   rarity: 'Rare',      metric: 'solved',            target: 25,  description: 'Solve 25 problems.' },
  { id: 'problem_solver',   name: 'Problem Solver',    category: 'Getting Started',   rarity: 'Epic',      metric: 'solved',            target: 50,  description: 'Solve 50 problems.' },
  { id: 'century_coder',    name: 'Century Coder',     category: 'Getting Started',   rarity: 'Legendary', metric: 'solved',            target: 100, description: 'Solve 100 problems.' },

  // Consistency
  { id: 'on_a_roll',        name: 'On a Roll',         category: 'Consistency',       rarity: 'Common',    metric: 'streak',            target: 3,   description: 'Maintain a 3-day solving streak.' },
  { id: 'week_warrior',     name: 'Week Warrior',      category: 'Consistency',       rarity: 'Rare',      metric: 'streak',            target: 7,   description: 'Maintain a 7-day solving streak.' },
  { id: 'monthly_master',   name: 'Monthly Master',    category: 'Consistency',       rarity: 'Legendary', metric: 'streak',            target: 30,  description: 'Maintain a 30-day solving streak.' },
  { id: 'comeback_coder',   name: 'Comeback Coder',    category: 'Consistency',       rarity: 'Rare',      metric: 'comeback',          target: 1,   description: 'Return after a 3+ day break and solve a problem.' },

  // DSA Specialization
  { id: 'array_explorer',   name: 'Array Explorer',    category: 'DSA Specialization', rarity: 'Common',   metric: 'topic_array',       target: 10,  description: 'Solve 10 array problems.' },
  { id: 'string_specialist',name: 'String Specialist', category: 'DSA Specialization', rarity: 'Common',   metric: 'topic_string',      target: 10,  description: 'Solve 10 string problems.' },
  { id: 'graph_explorer',   name: 'Graph Explorer',    category: 'DSA Specialization', rarity: 'Rare',     metric: 'topic_graph',       target: 10,  description: 'Solve 10 graph problems.' },
  { id: 'dp_strategist',    name: 'DP Strategist',     category: 'DSA Specialization', rarity: 'Epic',     metric: 'topic_dp',          target: 10,  description: 'Solve 10 dynamic programming problems.' },
  { id: 'tree_master',      name: 'Tree Master',       category: 'DSA Specialization', rarity: 'Epic',     metric: 'topic_tree',        target: 10,  description: 'Solve 10 tree problems.' },
  { id: 'sql_explorer',     name: 'SQL Explorer',      category: 'DSA Specialization', rarity: 'Rare',     metric: 'sql_solved',        target: 10,  description: 'Complete 10 SQL challenges.' },

  // AI & Learning
  { id: 'wisdom_seeker',    name: 'Wisdom Seeker',     category: 'AI & Learning',     rarity: 'Common',    metric: 'ai_sessions',       target: 1,   description: 'Use the AI assistant for the first time.' },
  { id: 'ai_apprentice',    name: 'AI Apprentice',     category: 'AI & Learning',     rarity: 'Rare',      metric: 'ai_sessions',       target: 5,   description: 'Complete 5 AI-assisted learning sessions.' },
  { id: 'no_hint_needed',   name: 'No Hint Needed',    category: 'AI & Learning',     rarity: 'Rare',      metric: 'no_hint_solved',    target: 5,   description: 'Solve 5 problems without using hints.' },
  { id: 'mistake_master',   name: 'Mistake Master',    category: 'AI & Learning',     rarity: 'Epic',      metric: 'revisions_done',    target: 5,   description: 'Successfully revise 5 problems from Mistake Memory.' },
  { id: 'interview_ready',  name: 'Interview Ready',   category: 'AI & Learning',     rarity: 'Epic',      metric: 'interviews_done',   target: 5,   description: 'Complete 5 mock interviews.' },

  // Coding Performance
  { id: 'debug_master',       name: 'Debug Master',       category: 'Coding Performance', rarity: 'Rare',  metric: 'debugged_problems', target: 5,  description: 'Successfully fix 5 failed submissions.' },
  { id: 'speed_runner',       name: 'Speed Runner',       category: 'Coding Performance', rarity: 'Rare',  metric: 'speed_solves',      target: 1,  description: 'Solve a problem within its defined time target.' },
  { id: 'perfect_submission', name: 'Perfect Submission', category: 'Coding Performance', rarity: 'Common',metric: 'perfect_solves',    target: 1,  description: 'Pass all available public and hidden test cases.' },
  { id: 'multi_language_coder', name: 'Multi-Language Coder', category: 'Coding Performance', rarity: 'Epic', metric: 'languages_used', target: 3, description: 'Solve problems in 3 different programming languages.' },
]);

const LEGACY_TO_NEW = Object.freeze({
  first_solve: 'first_quest',
  streak_3: 'on_a_roll',
  streak_7: 'week_warrior',
  streak_30: 'monthly_master',
  total_50: 'problem_solver',
  total_100: 'century_coder',
});

function parseRuntimeMs(val) {
  if (typeof val !== 'string') return null;
  const m = val.trim().match(/^(\d+(?:\.\d+)?)\s*(ms|s)$/i);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n < 0) return null;
  return m[2].toLowerCase() === 's' ? n * 1000 : n;
}

function matchTopicTag(tags, regex) {
  return Array.isArray(tags) && tags.some((t) => regex.test(String(t || '')));
}

async function gatherMetricsForUser(userId) {
  const uid = String(userId);
  let userData = null;
  let allSubs = [];
  let solvedProblemsDocs = [];
  let problemTimeMap = new Map();
  let sqlSolvedSet = new Set();
  let revisionsDone = 0;
  let interviewsDone = 0;

  if (isDBConnected()) {
    userData = await UserData.findOne({ userId: uid });
    if (!userData) userData = new UserData({ userId: uid });
    const solvedIds = (userData.solvedProblems || []).map((id) => String(id));
    const validSolvedIds = solvedIds.filter((id) => isValidObjectId(id));

    const [subs, probs, sqlSubs, revCount, intCount] = await Promise.all([
      Submission.find({ userId: uid }).select('problemId status language runtime testsPassed totalTests createdAt').sort({ createdAt: 1 }).lean(),
      validSolvedIds.length ? Problem.find({ _id: { $in: validSolvedIds } }).select('_id tags timeLimitMs').lean() : [],
      SQLSubmission.find({ userId: uid, status: 'Accepted' }).select('problemId').lean(),
      RevisionItem.countDocuments({ userId: uid, reviewCount: { $gte: 1 } }),
      InterviewSession.countDocuments({ userId: uid }),
    ]);
    allSubs = subs;
    solvedProblemsDocs = probs;
    problemTimeMap = new Map(probs.map((p) => [String(p._id), Number(p.timeLimitMs) || 5000]));
    sqlSolvedSet = new Set(sqlSubs.map((s) => String(s.problemId)));
    revisionsDone = revCount;
    interviewsDone = intCount;
  } else {
    const store = getFallbackStore();
    if (!store.userData) store.userData = {};
    if (!store.userData[uid]) store.userData[uid] = createEmptyUserData(uid);
    userData = store.userData[uid];
    const solvedIds = new Set((userData.solvedProblems || []).map((id) => String(id)));
    const allProbs = store.problems || [];
    solvedProblemsDocs = allProbs.filter((p) => solvedIds.has(String(p._id)));
    problemTimeMap = new Map(allProbs.map((p) => [String(p._id), Number(p.timeLimitMs) || 5000]));
    allSubs = (store.submissions || [])
      .filter((s) => String(s.userId) === uid)
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    sqlSolvedSet = new Set(
      (store.sqlSubmissions || [])
        .filter((s) => String(s.userId) === uid && s.status === 'Accepted')
        .map((s) => String(s.problemId))
    );
    revisionsDone = (store.revisionItems || []).filter(
      (r) => String(r.userId) === uid && (Number(r.reviewCount) || 0) >= 1
    ).length;
    interviewsDone = (store.interviewSessions || []).filter((i) => String(i.userId) === uid).length;
  }

  const solvedIds = (userData.solvedProblems || []).map((id) => String(id));
  const hintedSet = new Set((userData.hintedProblems || []).map((id) => String(id)));
  const acceptedSubs = allSubs.filter((s) => s.status === 'Accepted');
  const failedBefore = new Set();
  const debuggedSet = new Set();
  const acceptedLangs = new Set();
  let perfectSolves = 0;
  let speedSolves = 0;

  for (const s of allSubs) {
    const pid = String(s.problemId?._id || s.problemId || '');
    if (s.status !== 'Accepted' && JUDGED_STATUSES.includes(s.status)) {
      if (pid) failedBefore.add(pid);
    } else if (s.status === 'Accepted') {
      if (pid && failedBefore.has(pid)) debuggedSet.add(pid);
      if (s.language) acceptedLangs.add(String(s.language).trim().toLowerCase());
      if (Number(s.totalTests) > 0 && Number(s.testsPassed) === Number(s.totalTests)) {
        perfectSolves += 1;
      }
      const rtMs = parseRuntimeMs(s.runtime);
      const limitMs = problemTimeMap.get(pid) || 5000;
      if (rtMs !== null && rtMs <= limitMs) {
        speedSolves += 1;
      }
    }
  }

  const noHintSolved = solvedIds.filter((id) => !hintedSet.has(id)).length;

  const metrics = {
    solved: solvedIds.length,
    streak: Number(userData.streak) || 0,
    comeback: userData.comebackEarned ? 1 : 0,
    topic_array: solvedProblemsDocs.filter((p) => matchTopicTag(p.tags, /\barray/i)).length,
    topic_string: solvedProblemsDocs.filter((p) => matchTopicTag(p.tags, /\bstring/i)).length,
    topic_graph: solvedProblemsDocs.filter((p) => matchTopicTag(p.tags, /\bgraph|bfs|dfs|union/i)).length,
    topic_dp: solvedProblemsDocs.filter((p) => matchTopicTag(p.tags, /\bdynamic|\bdp\b/i)).length,
    topic_tree: solvedProblemsDocs.filter((p) => matchTopicTag(p.tags, /\btree|\bbst\b/i)).length,
    sql_solved: sqlSolvedSet.size,
    ai_sessions: Number(userData.aiSessionCount) || 0,
    no_hint_solved: noHintSolved,
    revisions_done: revisionsDone,
    interviews_done: interviewsDone,
    debugged_problems: debuggedSet.size,
    speed_solves: speedSolves,
    perfect_solves: perfectSolves,
    languages_used: acceptedLangs.size,
  };

  return { userData, metrics, acceptedSubsCount: acceptedSubs.length };
}

/**
 * Evaluate all 24 real achievements, persist any newly unlocked badges with
 * timestamps (never duplicating existing unlocks), and return full progress.
 */
async function evaluateAndPersistAchievements(userId) {
  const { userData, metrics } = await gatherMetricsForUser(userId);
  if (!Array.isArray(userData.badges)) userData.badges = [];

  const earnedMap = new Map();
  for (const b of userData.badges) {
    if (!b?.id) continue;
    earnedMap.set(b.id, b);
    const mapped = LEGACY_TO_NEW[b.id];
    if (mapped && !earnedMap.has(mapped)) earnedMap.set(mapped, b);
  }

  const newlyUnlocked = [];
  const now = new Date();
  const nowIso = now.toISOString();
  let dirty = false;

  const achievements = ACHIEVEMENTS.map((def) => {
    const rawCurrent = Number(metrics[def.metric]) || 0;
    const current = Math.min(def.target, rawCurrent);
    const pct = def.target > 0 ? Math.round((current / def.target) * 100) : 0;
    const existing = earnedMap.get(def.id);
    const shouldUnlock = rawCurrent >= def.target;

    if (!existing && shouldUnlock) {
      const record = {
        id: def.id,
        name: def.name,
        category: def.category,
        rarity: def.rarity,
        description: def.description,
        icon: '',
        earnedAt: isDBConnected() ? now : nowIso,
      };
      userData.badges.push(record);
      earnedMap.set(def.id, record);
      newlyUnlocked.push({ ...record, earnedAt: nowIso });
      dirty = true;
    }

    const finalEarned = earnedMap.get(def.id);
    return {
      ...def,
      unlocked: Boolean(finalEarned),
      earnedAt: finalEarned?.earnedAt ? new Date(finalEarned.earnedAt).toISOString() : null,
      current,
      rawCurrent,
      progressPct: finalEarned ? 100 : pct,
    };
  });

  if (dirty) {
    if (isDBConnected() && typeof userData.save === 'function') {
      await userData.save();
    } else {
      saveFallbackStore();
    }
  }

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;
  const completionPct = totalCount ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const categories = [...new Set(ACHIEVEMENTS.map((a) => a.category))];

  return {
    achievements,
    newlyUnlocked,
    summary: {
      unlockedCount,
      totalCount,
      completionPct,
      categories,
    },
    // Backward-compatible keys expected by older frontend consumers
    badges: achievements.filter((a) => a.unlocked),
    allBadges: achievements,
  };
}

async function incrementAiSessionCount(userId) {
  const uid = String(userId || '');
  if (!uid) return;
  try {
    if (isDBConnected()) {
      await UserData.findOneAndUpdate(
        { userId: uid },
        { $inc: { aiSessionCount: 1 } },
        { upsert: true }
      );
      return;
    }
    const store = getFallbackStore();
    if (!store.userData) store.userData = {};
    if (!store.userData[uid]) store.userData[uid] = createEmptyUserData(uid);
    store.userData[uid].aiSessionCount = (Number(store.userData[uid].aiSessionCount) || 0) + 1;
    saveFallbackStore();
  } catch (_) {}
}

async function recordProblemHintUsed(userId, problemId) {
  const uid = String(userId || '');
  const pid = String(problemId || '').trim();
  if (!uid || !pid) return;
  if (isDBConnected()) {
    await UserData.findOneAndUpdate(
      { userId: uid },
      { $addToSet: { hintedProblems: pid } },
      { upsert: true }
    );
    return;
  }
  const store = getFallbackStore();
  if (!store.userData) store.userData = {};
  if (!store.userData[uid]) store.userData[uid] = createEmptyUserData(uid);
  if (!Array.isArray(store.userData[uid].hintedProblems)) store.userData[uid].hintedProblems = [];
  if (!store.userData[uid].hintedProblems.includes(pid)) {
    store.userData[uid].hintedProblems.push(pid);
    saveFallbackStore();
  }
}

module.exports = {
  ACHIEVEMENTS,
  evaluateAndPersistAchievements,
  incrementAiSessionCount,
  recordProblemHintUsed,
};
