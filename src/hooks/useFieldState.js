import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setProjectAttributeState } from '../actions/projectActions'

export const useFieldState = attributeIdentifier => {
  const dispatch = useDispatch()
  const projectName = useSelector(state => state.project.currentProject?.name)
  const fieldState = useSelector(
    state =>
      state.project.attributeStates?.[attributeIdentifier] || 'empty'
  )
  const isSaving = useSelector(
    state =>
      state.project.loadingAttributeStates ||
      !!state.project.pendingAttributeStates?.[attributeIdentifier]
  )
  const pendingRef = useRef(isSaving)

  useEffect(() => {
    pendingRef.current = isSaving
  }, [isSaving])

  const setFieldState = useCallback(
    nextState => {
      if (
        !projectName ||
        pendingRef.current ||
        fieldState === nextState
      ) {
        return
      }

      pendingRef.current = true
      dispatch(
        setProjectAttributeState(
          projectName,
          attributeIdentifier,
          nextState
        )
      )
    },
    [attributeIdentifier, dispatch, fieldState, projectName]
  )

  return { fieldState, isSaving, setFieldState }
}
