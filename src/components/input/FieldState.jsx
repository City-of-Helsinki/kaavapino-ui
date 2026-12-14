import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { IconAngleDown } from 'hds-react'
import { setProjectAttributeState } from '../../actions/projectActions'
import './FieldState.scss'


export const FieldState = ({
  t,
  attributeIdentifier,
  fieldRole,
  fieldSubrole,
  isResponsible,
  showStateDropdown
}) => {

  const OPTIONS = [
    {
      value: 'empty',
      label: t('project.field-state-unselected'),
      color: '#999999'
    },
    {
      value: 'in_progress',
      label: t('project.field-state-inprogress'),
      color: '#ffc61e'
    },
    {
      value: 'completed',
      label: t('project.field-state-done'),
      color: '#008741'
    }
  ]

  const dispatch = useDispatch()
  const projectName = useSelector(state => state.project.currentProject?.name)
  const attributeState = useSelector(
    state => state.project.attributeStates?.[attributeIdentifier] || 'empty'
  )
  const isSaving = useSelector(
    state =>
      state.project.loadingAttributeStates ||
      !!state.project.pendingAttributeStates?.[attributeIdentifier]
  )
  const userRole = useSelector(state => state.user?.myUser?.privilege_name);

  const [isOpen, setIsOpen] = useState(false)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const selectedOption =
    OPTIONS.find(option => option.value === attributeState) || OPTIONS[0]

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.field-state-container')) {
        setTooltipOpen(false)
        setIsOpen(false)
      }
    }
    document.addEventListener('click', handleOutsideClick)
    return () => document.removeEventListener('click', handleOutsideClick)
  }, [])

  const renderOption = option => (
    <span className="field-state-option">
      <span
        className="field-state-option-dot"
        style={{backgroundColor:  isPassive ? '#999' : option.color }}
      />
      <span>{option.label}</span>
    </span>
  )

  const isPassive = isSaving;
  const isReadonly = userRole === "Asiantuntija" && fieldRole !== "Asiantuntija";
  const isOwnedByUser = fieldRole === "Vastuuhenkilö" ? isResponsible : userRole === fieldRole
  let extraClass = isReadonly ? 'readonly' : ''
  extraClass = isOwnedByUser ? 'owned' : extraClass
  extraClass += isPassive ? ' passive' : ""

  const isProtected = isOwnedByUser;

  const selectOption = option => {
    if (option.value !== selectedOption.value && projectName) {
      dispatch(
        setProjectAttributeState(projectName, attributeIdentifier, option.value)
      )
    }
    setIsOpen(false)
  }

  return (
    <div className={`field-state-container ${extraClass}`}>
      {
      showStateDropdown && (
      <div className="field-state-select">
        <button
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-label={selectedOption.label}
          className={`field-state-select-control ${extraClass}`}
          onClick={() => {if (!isReadonly) setIsOpen(open => !open)}}
          type="button"
          disabled={isPassive || isSaving}
        >
          {renderOption(selectedOption)}
          {!isReadonly && <IconAngleDown size="xs"/>}
        </button>
        {isOpen && (
          <ul className="field-state-select-menu" role="listbox">
            {OPTIONS.map(option => (
              <li
                aria-selected={option.value === selectedOption.value}
                className="field-state-select-option"
                key={option.value}
                onClick={() => selectOption(option)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    selectOption(option)
                  }
                }}
                role="option"
                tabIndex={0}
              >
                {renderOption(option)}
              </li>
            ))}
          </ul>
        )}
      </div>
      )}

      <div className={"field-state-role" + (showStateDropdown ? '' : ' no-dropdown')}>
        { isProtected &&
          <>
            <button 
              type="button"
              className="icon-shield"
              onClick={() => setTooltipOpen(open => !open)}
            />
            <div 
              className="protected-field-tooltip"
              style={{display: tooltipOpen ? 'block' : 'none'}}
            >
                {t('project.field-protected')}
            </div>
          </>
        }
        {isOwnedByUser ? 'Sinun kenttäsi: ' : ''}{fieldSubrole}
      </div>
    </div>
  )
}