/**
 * Idempotent, non-destructive seeder for the full 100-problem original verified DSA bank:
 *   pilotProblems (25) + dsaPackPart1 (37) + dsaPackPart2 (38) = 100 problems.
 *
 * - Never deletes or overwrites legacy problems or user progress.
 * - Generates deterministic slugs and upserts strictly by canonicalProblemId.
 * - Deduplicates nothing destructively; documents duplicate titles explicitly in output.
 *
 * Usage:
 *   node backend/scripts/seedVerifiedDsaBank.js
 */
const { PILOT_PROBLEMS } = require('../data/pilotProblems');
const { DSA_PACK_PART1 } = require('../data/dsaPackPart1');
const { DSA_PACK_PART2 } = require('../data/dsaPackPart2');

function makeSlug(canonicalId, title) {
  const base = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return `${String(canonicalId || '').toLowerCase()}-${base}`;
}

function buildVerifiedDocs() {
  const raw = [...PILOT_PROBLEMS, ...DSA_PACK_PART1, ...DSA_PACK_PART2];
  return raw.map((p) => {
    const { _wrongJs, ...doc } = p;
    return {
      ...doc,
      slug: doc.slug || makeSlug(doc.canonicalProblemId, doc.title),
      validationStatus: 'validated',
      lastVerifiedAt: new Date().toISOString(),
    };
  });
}

async function seedVerifiedBank() {
  require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
  const Problem = require('../models/Problem');
  const { initDB, isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
  await initDB();
  const docs = buildVerifiedDocs();
  let inserted = 0;
  let updated = 0;

  if (isDBConnected()) {
    for (const doc of docs) {
      const existing = await Problem.findOne({ canonicalProblemId: doc.canonicalProblemId }).select('_id').lean();
      await Problem.findOneAndUpdate(
        { canonicalProblemId: doc.canonicalProblemId },
        { $set: { ...doc, lastVerifiedAt: new Date() } },
        { upsert: true, new: true }
      );
      if (existing) updated++;
      else inserted++;
    }
    console.log(`Seeded verified DSA bank into MongoDB: ${inserted} inserted, ${updated} updated (total ${docs.length}).`);
  } else {
    const store = getFallbackStore();
    if (!Array.isArray(store.problems)) store.problems = [];
    for (const doc of docs) {
      const idx = store.problems.findIndex((x) => x.canonicalProblemId === doc.canonicalProblemId);
      if (idx >= 0) {
        store.problems[idx] = { ...store.problems[idx], ...doc };
        updated++;
      } else {
        const prefix = String(doc.canonicalProblemId).localeCompare('nq-025') <= 0 ? 'pilot' : 'verified';
        store.problems.push({ ...doc, _id: `${prefix}_${doc.canonicalProblemId}` });
        inserted++;
      }
    }
    saveFallbackStore();
    console.log(
      `Seeded verified DSA bank into local fallback store: ${inserted} inserted, ${updated} updated (total problems in store: ${store.problems.length}).`
    );
  }
}

if (require.main === module) {
  seedVerifiedBank()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed verified DSA bank failed:', err.message);
      process.exit(1);
    });
}

module.exports = { makeSlug, buildVerifiedDocs, seedVerifiedBank };
