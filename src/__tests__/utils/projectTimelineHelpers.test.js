import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import { deadlinesHaveErrors } from '../../components/ProjectTimeline/helpers/helpers'
import { createDeadlines } from '../../components/ProjectTimeline/helpers/createDeadlines'
import { createMonths } from '../../components/ProjectTimeline/helpers/createMonths'

const makeDeadline = (abbreviation, types = [], flags = {}) => ({
  date: '2026-05-20',
  deadline: {
    abbreviation,
    deadline_types: types
  },
  ...flags
})

describe('deadlinesHaveErrors', () => {
  it('returns true when deadlines is undefined', () => {
    expect(deadlinesHaveErrors(undefined)).toBe(true)
  })

  it('returns true when deadlines is empty', () => {
    expect(deadlinesHaveErrors([])).toBe(true)
  })

  it('returns true when the first deadline has no date', () => {
    expect(deadlinesHaveErrors([{ deadline: { abbreviation: 'O1' } }])).toBe(true)
  })

  it('returns false for a correctly ordered sequence of phases', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      makeDeadline('O2'),
      makeDeadline('O3', ['phase_end']),
      makeDeadline('L1', ['phase_start']),
      makeDeadline('L2'),
      makeDeadline('L3', ['phase_end'])
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(false)
  })

  it('returns true when a deadline from a different phase appears mid-phase', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      makeDeadline('O2'),
      makeDeadline('L2'), // wrong phase letter
      makeDeadline('O3', ['phase_end'])
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(true)
  })

  it('returns true when is_under_min_distance_next is set', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      makeDeadline('O2', [], { is_under_min_distance_next: true })
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(true)
  })

  it('returns true when is_under_min_distance_previous is set', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      makeDeadline('O2', [], { is_under_min_distance_previous: true })
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(true)
  })

  it('returns true when out_of_sync is set', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      makeDeadline('O2', [], { out_of_sync: true })
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(true)
  })

  it('does not compare abbreviations before the first phase_start', () => {
    const deadlines = [
      makeDeadline('O1'),
      makeDeadline('L1', ['phase_start']),
      makeDeadline('L2')
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(false)
  })

  it('handles deadlines with missing deadline_types', () => {
    const deadlines = [
      makeDeadline('O1', ['phase_start']),
      { date: '2026-05-21', deadline: { abbreviation: 'O2' } }
    ]
    expect(deadlinesHaveErrors(deadlines)).toBe(false)
  })
})

describe('createDeadlines milestones', () => {
  it('keeps the phase name of a shown period starting in the first visible week of a phase that began earlier', () => {
    const months = createMonths().months
    // Slot dates use 0-based months, e.g. '2026-10' is November 2026
    const [year, month] = months[0].date.split('-').map(Number)
    const windowStart = dayjs(new Date(year, month, 1))
    const deadline = (abbreviation, days, types) => ({
      date: windowStart.add(days, 'day').format('YYYY-MM-DD'),
      deadline: { abbreviation, deadline_types: types, phase_id: 1, phase_name: 'Ehdotus', phase_color_code: '#fff' }
    })
    const deadlines = [
      deadline('E1', -60, ['phase_start']),
      deadline('E2', -30, ['milestone', 'dashed_start']),
      deadline('E3', 0, ['dashed_end', 'inner_start']),
      deadline('E4', 30, ['inner_end']),
      deadline('E5', 30, ['phase_end'])
    ]

    const { deadlines: slots } = createDeadlines(deadlines, months)

    // The phase start is outside the window, so the first slot gets a past_start_point marker and no midpoint
    expect(slots[0].E5.deadline_type).toEqual(['past_start_point'])
    expect(slots[0].midpoint).toBeUndefined()
    expect(slots[0].milestone_types).toEqual(['dashed_end', 'inner_start'])
    expect(slots[0].milestone_phase_name).toBe('Ehdotus')
  })
})
