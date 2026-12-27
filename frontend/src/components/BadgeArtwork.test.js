import { describe, it, expect } from 'vitest'
import { BADGE_META, computeBadgeProgress } from './BadgeArtwork'

describe('BadgeArtwork metadata & 24 real achievement emblems', () => {
  it('defines all 24 real NexQode achievement IDs with valid rarity and positive targets', () => {
    const ids = Object.keys(BADGE_META).sort()
    expect(ids.length).toBe(24)
    expect(ids).toEqual([
      'ai_apprentice',
      'array_explorer',
      'century_coder',
      'comeback_coder',
      'debug_master',
      'dp_strategist',
      'first_quest',
      'graph_explorer',
      'interview_ready',
      'mistake_master',
      'multi_language_coder',
      'no_hint_needed',
      'on_a_roll',
      'perfect_submission',
      'problem_explorer',
      'problem_solver',
      'rising_coder',
      'speed_runner',
      'sql_explorer',
      'string_specialist',
      'tree_master',
      'week_warrior',
      'wisdom_seeker',
      'monthly_master',
    ].sort())

    for (const id of ids) {
      expect(['Common', 'Rare', 'Epic', 'Legendary']).toContain(BADGE_META[id].rarity)
      expect(BADGE_META[id].target).toBeGreaterThan(0)
    }
  })

  it('computes capped progress percentages without fabricating unlocks', () => {
    expect(computeBadgeProgress('problem_solver', { solved: 12 })).toEqual({
      current: 12,
      target: 50,
      pct: 24,
      rarity: 'Epic',
    })
    expect(computeBadgeProgress('week_warrior', { streak: 14 })).toEqual({
      current: 7,
      target: 7,
      pct: 100,
      rarity: 'Rare',
    })
    expect(computeBadgeProgress('comeback_coder', {})).toEqual({
      current: 0,
      target: 1,
      pct: 0,
      rarity: 'Rare',
    })
  })
})
