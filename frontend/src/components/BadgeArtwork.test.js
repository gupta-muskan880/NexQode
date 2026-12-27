import { describe, it, expect } from 'vitest'
import { BADGE_META, computeBadgeProgress } from './BadgeArtwork'

describe('BadgeArtwork metadata & real progress calculation', () => {
  it('maps all 13 real backend badge IDs with valid rarity and positive targets', () => {
    const ids = Object.keys(BADGE_META).sort()
    expect(ids).toEqual([
      'bookmark_10',
      'easy_20',
      'easy_5',
      'first_solve',
      'hard_1',
      'hard_10',
      'medium_20',
      'medium_5',
      'streak_3',
      'streak_30',
      'streak_7',
      'total_100',
      'total_50',
    ])
    for (const id of ids) {
      expect(['Common', 'Rare', 'Epic', 'Legendary']).toContain(BADGE_META[id].rarity)
      expect(BADGE_META[id].target).toBeGreaterThan(0)
    }
  })

  it('computes honest capped progress percentages from real /user/stats values', () => {
    expect(computeBadgeProgress('total_50', { solved: 12 })).toEqual({
      current: 12,
      target: 50,
      pct: 24,
      rarity: 'Epic',
    })
    expect(computeBadgeProgress('streak_7', { streak: 14 })).toEqual({
      current: 7,
      target: 7,
      pct: 100,
      rarity: 'Rare',
    })
    expect(computeBadgeProgress('hard_1', {})).toEqual({
      current: 0,
      target: 1,
      pct: 0,
      rarity: 'Rare',
    })
  })
})
