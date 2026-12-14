import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setProjectAttributeState } from '../actions/projectActions'

export const useFieldState = (
  attributeIdentifier,
  { fieldRole, isResponsible } = {}
) => {
  const dispatch = useDispatch()
  const projectName = useSelector(state => state.project.currentProject?.name)
  const userRole = useSelector(state => state.user?.myUser?.privilege_name)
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
  const isReadonly =
    (userRole === 'Asiantuntija' && fieldRole !== 'Asiantuntija') ||
    (userRole === 'Vastuuhenkilö' && !isResponsible)

  useEffect(() => {
    pendingRef.current = isSaving
  }, [isSaving])

  const setFieldState = useCallback(
    nextState => {
      if (
        !projectName ||
        pendingRef.current ||
        fieldState === nextState ||
        isReadonly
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
    [
      attributeIdentifier,
      dispatch,
      fieldState,
      isReadonly,
      projectName
    ]
  )

  return { fieldState, isReadonly, isSaving, setFieldState, userRole }
}
