/**
 * Distributed Submission Lock & Stale Running Submission Reaper.
 *
 * - When MongoDB is connected: uses atomic findOneAndUpdate on a dedicated
 *   SubmissionLock collection with unique key, TTL auto-expiry, expiry takeover,
 *   and owner-token-verified release (safe across multiple backend instances).
 * - In development/test fallback mode: uses an in-process Map with identical
 *   TTL expiry and owner-token semantics.
 */
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { isDBConnected } = require('../db');

const submissionLockSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    ownerToken: { type: String, required: true },
    userId: { type: String, default: '' },
    problemId: { type: String, default: '' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

submissionLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SubmissionLock =
  mongoose.models.SubmissionLock || mongoose.model('SubmissionLock', submissionLockSchema);

const DEFAULT_LOCK_TTL_MS = Math.max(10000, parseInt(process.env.JUDGE_LOCK_TTL_MS, 10) || 120000);
const STALE_RUNNING_MS = Math.max(30000, parseInt(process.env.JUDGE_STALE_RUNNING_MS, 10) || 180000);

// In-process fallback store: key -> { ownerToken, userId, problemId, expiresAtMs }
const memoryLocks = new Map();

function makeLockKey(userId, problemId) {
  return `submit:${String(userId)}:${String(problemId)}`;
}

async function acquireLock(key, { userId = '', problemId = '', ttlMs = DEFAULT_LOCK_TTL_MS } = {}) {
  const ownerToken = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = new Date(now + ttlMs);

  if (isDBConnected()) {
    try {
      // Atomic upsert succeeds only if lock does not exist or has expired.
      const doc = await SubmissionLock.findOneAndUpdate(
        {
          key,
          $or: [{ expiresAt: { $lte: new Date(now) } }],
        },
        {
          $set: {
            ownerToken,
            userId: String(userId),
            problemId: String(problemId),
            expiresAt,
          },
        },
        { upsert: true, new: true }
      );
      if (doc && doc.ownerToken === ownerToken) {
        return { acquired: true, key, ownerToken, mode: 'mongodb', expiresAt };
      }
      return { acquired: false, key, ownerToken: null, mode: 'mongodb' };
    } catch (err) {
      // E11000 means another instance holds an unexpired lock for this key.
      if (err && err.code === 11000) {
        return { acquired: false, key, ownerToken: null, mode: 'mongodb' };
      }
      throw err;
    }
  }

  // Fallback / test mode with identical TTL & owner semantics
  const existing = memoryLocks.get(key);
  if (existing && existing.expiresAtMs > now) {
    return { acquired: false, key, ownerToken: null, mode: 'memory' };
  }
  memoryLocks.set(key, {
    ownerToken,
    userId: String(userId),
    problemId: String(problemId),
    expiresAtMs: now + ttlMs,
  });
  return { acquired: true, key, ownerToken, mode: 'memory', expiresAt };
}

async function releaseLock(key, ownerToken) {
  if (!key || !ownerToken) return false;
  if (isDBConnected()) {
    try {
      const res = await SubmissionLock.deleteOne({ key, ownerToken });
      return Boolean(res && res.deletedCount > 0);
    } catch (_) {
      return false;
    }
  }
  const existing = memoryLocks.get(key);
  if (existing && existing.ownerToken === ownerToken) {
    memoryLocks.delete(key);
    return true;
  }
  return false;
}

/**
 * Transitions abandoned 'Running' submissions older than maxAgeMs to
 * 'Internal Judge Error' so crashed workers never leave records stuck forever.
 */
async function reapStaleRunningSubmissions(maxAgeMs = STALE_RUNNING_MS) {
  const cutoffMs = Date.now() - Math.max(1000, maxAgeMs);
  const cutoff = new Date(cutoffMs);

  if (isDBConnected()) {
    const Submission = require('../models/Submission');
    const result = await Submission.updateMany(
      {
        status: 'Running',
        createdAt: { $lte: cutoff },
      },
      {
        $set: {
          status: 'Internal Judge Error',
          executedAt: new Date(),
        },
      }
    );
    return { reaped: result?.modifiedCount || 0, mode: 'mongodb' };
  }

  const { getFallbackStore, saveFallbackStore } = require('../db');
  const store = getFallbackStore();
  let reaped = 0;
  const nowIso = new Date().toISOString();
  for (const sub of store.submissions || []) {
    if (sub.status !== 'Running') continue;
    const ts = new Date(sub.executedAt || sub.createdAt || 0).getTime();
    if (Number.isFinite(ts) && ts <= cutoffMs) {
      sub.status = 'Internal Judge Error';
      sub.executedAt = nowIso;
      reaped++;
    }
  }
  if (reaped > 0) saveFallbackStore();
  return { reaped, mode: 'memory' };
}

function getLockStatus() {
  const now = Date.now();
  let activeMemoryLocks = 0;
  for (const [k, v] of memoryLocks.entries()) {
    if (v.expiresAtMs <= now) memoryLocks.delete(k);
    else activeMemoryLocks++;
  }
  return {
    mode: isDBConnected() ? 'mongodb' : 'memory',
    defaultTtlMs: DEFAULT_LOCK_TTL_MS,
    staleRunningMs: STALE_RUNNING_MS,
    activeMemoryLocks: isDBConnected() ? null : activeMemoryLocks,
  };
}

function _resetMemoryLocksForTests() {
  memoryLocks.clear();
}

module.exports = {
  SubmissionLock,
  makeLockKey,
  acquireLock,
  releaseLock,
  reapStaleRunningSubmissions,
  getLockStatus,
  DEFAULT_LOCK_TTL_MS,
  STALE_RUNNING_MS,
  _resetMemoryLocksForTests,
};
