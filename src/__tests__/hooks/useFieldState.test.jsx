import React from 'react'
import { act, renderHook } from '@testing-library/react'
import { Provider } from 'react-redux'
import configureStore from 'redux-mock-store'
import { describe, expect, it } from 'vitest'
import { SET_PROJECT_ATTRIBUTE_STATE } from '../../actions/projectActions'
import { useFieldState } from '../../hooks/useFieldState'

const mockStore = configureStore()

const renderFieldState = (project, options = {}, user) => {
  const store = mockStore({ project, user })
  const hook = renderHook(() => useFieldState('description', options), {
    wrapper: ({ children }) => (
      <Provider store={store}>{children}</Provider>
    )
  })

  return { ...hook, store }
}

describe('useFieldState', () => {
  it('sets a changed field to in progress once', () => {
    const { result, store } = renderFieldState({
      currentProject: { name: 'Test project' },
      attributeStates: { description: 'completed' },
      pendingAttributeStates: {},
      loadingAttributeStates: false
    })

    act(() => {
      result.current.setFieldState('in_progress')
      result.current.setFieldState('in_progress')
    })

    expect(result.current.fieldState).toBe('completed')
    expect(store.getActions()).toEqual([
      {
        type: SET_PROJECT_ATTRIBUTE_STATE,
        payload: {
          projectName: 'Test project',
          attributeIdentifier: 'description',
          attributeState: 'in_progress'
        }
      }
    ])
  })

  it('does not save a state that is already selected', () => {
    const store = mockStore({
      project: {
        currentProject: { name: 'Test project' },
        attributeStates: { description: 'in_progress' },
        pendingAttributeStates: {},
        loadingAttributeStates: false
      }
    })
    const { result } = renderHook(() => useFieldState('description'), {
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>
    })

    act(() => result.current.setFieldState('in_progress'))

    expect(store.getActions()).toEqual([])
  })

  it('does not save a state without the required field role', () => {
    const { result, store } = renderFieldState(
      {
        currentProject: { name: 'Test project' },
        attributeStates: { description: 'completed' },
        pendingAttributeStates: {},
        loadingAttributeStates: false
      },
      { fieldRole: 'Vastuuhenkilö', isResponsible: false },
      { myUser: { privilege_name: 'Vastuuhenkilö' } }
    )

    act(() => result.current.setFieldState('in_progress'))

    expect(result.current.isReadonly).toBe(true)
    expect(store.getActions()).toEqual([])
  })
})
