import { describe, it, expect, vi, beforeEach } from 'vitest'
import { runSaga } from 'redux-saga'
import { fetchProjectListDeadlines } from '../../sagas/projectSaga'
import {
  FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL,
  FETCH_PROJECT_LIST_DEADLINES_FINISHED
} from '../../actions/projectActions'
import { ERROR } from '../../actions/apiActions'
import { projectApi } from '../../utils/api'

vi.mock('../../utils/api', async importOriginal => ({
  ...(await importOriginal()),
  projectApi: { get: vi.fn() }
}))

const start = ids => {
  const dispatched = []
  const task = runSaga(
    { dispatch: action => dispatched.push(action), getState: () => ({}) },
    fetchProjectListDeadlines,
    { payload: ids }
  )
  return { dispatched, task }
}

const requestedIds = () => projectApi.get.mock.calls.map(([{ query }]) => query.ids)

describe('fetchProjectListDeadlines saga', () => {
  beforeEach(() => {
    projectApi.get.mockReset()
  })

  it('requests unique ids in batches of 5 and stores each batch separately', async () => {
    projectApi.get.mockImplementation(async ({ query }, opt) => {
      expect(opt).toBe('deadlines/')
      const firstId = query.ids.split(',')[0]
      return { [firstId]: { deadlines: [] } }
    })
    const ids = [...Array.from({ length: 12 }, (_, i) => i + 1), 3]

    const { dispatched, task } = start(ids)
    await task.toPromise()

    expect(requestedIds()).toEqual(['1,2,3,4,5', '6,7,8,9,10', '11,12'])
    expect(dispatched).toEqual([
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 1: { deadlines: [] } } },
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 6: { deadlines: [] } } },
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 11: { deadlines: [] } } },
      { type: FETCH_PROJECT_LIST_DEADLINES_FINISHED }
    ])
  })

  it('sends the next batch only after the previous one has been stored', async () => {
    let resolveFirst
    projectApi.get
      .mockReturnValueOnce(new Promise(resolve => { resolveFirst = resolve }))
      .mockResolvedValueOnce({ 6: { deadlines: ['second'] } })

    const { dispatched, task } = start([1, 2, 3, 4, 5, 6])
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(requestedIds()).toEqual(['1,2,3,4,5'])
    expect(dispatched).toEqual([])

    resolveFirst({ 1: { deadlines: ['first'] } })
    await task.toPromise()
    expect(requestedIds()).toEqual(['1,2,3,4,5', '6'])
    expect(dispatched).toEqual([
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 1: { deadlines: ['first'] } } },
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 6: { deadlines: ['second'] } } },
      { type: FETCH_PROJECT_LIST_DEADLINES_FINISHED }
    ])
  })

  it('does not send remaining batches after being cancelled', async () => {
    projectApi.get.mockReturnValueOnce(new Promise(() => {}))

    const { dispatched, task } = start([1, 2, 3, 4, 5, 6])
    await new Promise(resolve => setTimeout(resolve, 0))
    task.cancel()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(requestedIds()).toEqual(['1,2,3,4,5'])
    expect(dispatched).toEqual([])
  })

  it('keeps results of successful batches and reports a single error when batches fail', async () => {
    const failure = Object.assign(new Error('fail'), { response: { status: 500 } })
    projectApi.get
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce({ 6: { deadlines: [] } })
      .mockRejectedValueOnce(failure)

    const { dispatched, task } = start(Array.from({ length: 11 }, (_, i) => i + 1))
    await task.toPromise()

    expect(dispatched).toEqual([
      { type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL, payload: { 6: { deadlines: [] } } },
      { type: ERROR, payload: failure },
      { type: FETCH_PROJECT_LIST_DEADLINES_FINISHED }
    ])
  })
})
