import { describe, expect, it } from 'vitest'
import { syncFromKeys, WARM_UP_CLICKS } from '../src/audio/delayCheck'

// Ten clicks 600 ms apart
const heard = Array.from({ length: 10 }, (_, k) => 1000 + k * 600)

describe('delay check', () => {
  it('takes the middle lateness of the keys, after the first clicks, rounded to 10 ms', () => {
    const keys = heard.map((click, k) => click + (k < WARM_UP_CLICKS ? 250 : [180, 190, 200, 175, 260, 185, 195, 205][k - WARM_UP_CLICKS]))
    expect(syncFromKeys(heard, keys, 0.6, 300)).toBe(190)
  })

  it('pairs each click with its nearest key, and gives nothing with too few keys', () => {
    expect(syncFromKeys(heard, heard.map((click) => click - 30), 0.6, 300)).toBe(-30)
    expect(syncFromKeys(heard, heard.slice(0, 5), 0.6, 300)).toBeNull()
  })

  it('stays within the Sync range', () => {
    expect(syncFromKeys(heard, heard.map((click) => click + 290), 0.6, 250)).toBe(250)
  })
})
