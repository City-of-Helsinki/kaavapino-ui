import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { parseReport } from '../../../components/reports/reportUtils'

describe('parseReport date sorting', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 1, 28, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sorts dates chronologically when the current month has fewer days', () => {
    const later = { date: '31.1.2025' }
    const earlier = { date: '15.1.2025' }

    const result = parseReport(['date'], [later, earlier], 'date')

    expect(result).toEqual([
      { date: '15.1.2025', rows: [earlier] },
      { date: '31.1.2025', rows: [later] }
    ])

    const reversed = parseReport(['date'], [earlier, later], 'date')
    expect(reversed.map(item => item.date)).toEqual(['15.1.2025', '31.1.2025'])
  })
})
