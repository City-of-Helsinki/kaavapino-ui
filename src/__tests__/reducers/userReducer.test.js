import { reducer as user, initialState } from '../../reducers/userReducer'
import {
  FETCH_MY_USER,
  FETCH_MY_USER_SUCCESSFUL,
  FETCH_MY_USER_FAILURE,
  FETCH_USERS_SUCCESSFUL
} from '../../actions/userActions'
import { describe, it, expect } from 'vitest'

describe('user reducer', () => {
  it('should return the initial state', () => {
    expect(user(undefined, {})).toEqual({
      ...initialState
    })
  })

  it('should handle FETCH_USERS_SUCCESSFUL', () => {
    expect(user(initialState, { type: FETCH_USERS_SUCCESSFUL, payload: 1 })).toEqual({
      ...initialState,
      users: 1
    })
  })

  it('should handle FETCH_MY_USER_SUCCESSFUL', () => {
    const myUser = { id: 'user-id', privilege: 'admin' }

    expect(user(initialState, {
      type: FETCH_MY_USER_SUCCESSFUL,
      payload: myUser
    })).toEqual({
      ...initialState,
      myUser
    })
  })

  it('should track loading while fetching the current user', () => {
    expect(user(initialState, { type: FETCH_MY_USER })).toEqual({
      ...initialState,
      myUserLoading: true
    })

    expect(user(
      { ...initialState, myUserLoading: true },
      { type: FETCH_MY_USER_FAILURE, payload: new Error('failed') }
    )).toEqual(initialState)
  })
})
