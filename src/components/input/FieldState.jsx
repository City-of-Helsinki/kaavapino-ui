import React, { useEffect, useId, useRef, useState } from 'react'
import { IconAngleDown } from 'hds-react'
import { useFieldState } from '../../hooks/useFieldState'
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

  const { fieldState, isReadonly, isSaving, setFieldState, userRole } =
    useFieldState(attributeIdentifier, { fieldRole, isResponsible })

  const [isOpen, setIsOpen] = useState(false)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef(null)
  const controlRef = useRef(null)
  const optionRefs = useRef([])
  const controlId = useId()
  const menuId = `${controlId}-menu`
  const tooltipId = `${controlId}-tooltip`
  const selectedOption =
    OPTIONS.find(option => option.value === fieldState) || OPTIONS[0]
  const selectedIndex = OPTIONS.indexOf(selectedOption)
  const isPassive = isSaving
  const isUnavailable = isReadonly || isPassive
  const controlLabel = fieldSubrole
    ? `${fieldSubrole}: ${selectedOption.label}`
    : selectedOption.label

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!containerRef.current?.contains(e.target)) {
        setTooltipOpen(false)
        setIsOpen(false)
      }
    }
    document.addEventListener('click', handleOutsideClick)
    return () => document.removeEventListener('click', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    optionRefs.current[activeIndex]?.focus()
  }, [activeIndex, isOpen])

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key !== 'Escape') return

      if (tooltipOpen) {
        setTooltipOpen(false)
      }
      if (isOpen) {
        event.preventDefault()
        setIsOpen(false)
        controlRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, tooltipOpen])

  const renderOption = option => (
    <span className="field-state-option">
      <span
        aria-hidden="true"
        className="field-state-option-dot"
        style={{backgroundColor:  isPassive ? '#999' : option.color }}
      />
      <span>{option.label}</span>
    </span>
  )

  const isOwnedByUser = fieldRole === "Vastuuhenkilö" ? isResponsible : userRole === fieldRole
  let extraClass = isReadonly ? 'readonly' : ''
  extraClass = isOwnedByUser ? 'owned' : extraClass
  extraClass += isPassive ? ' passive' : ""

  const isProtected = isOwnedByUser;

  const openMenu = (index = selectedIndex) => {
    if (isUnavailable) return

    setTooltipOpen(false)
    setActiveIndex(index)
    setIsOpen(true)
  }

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false)
    if (restoreFocus) controlRef.current?.focus()
  }

  const selectOption = option => {
    setFieldState(option.value)
    closeMenu(true)
  }

  const handleControlKeyDown = event => {
    if (isUnavailable) return

    const targetIndex = {
      ArrowDown: isOpen ? (activeIndex + 1) % OPTIONS.length : selectedIndex,
      ArrowUp: isOpen
        ? (activeIndex - 1 + OPTIONS.length) % OPTIONS.length
        : selectedIndex,
      Home: 0,
      End: OPTIONS.length - 1
    }[event.key]

    if (targetIndex !== undefined) {
      event.preventDefault()
      openMenu(targetIndex)
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      closeMenu(true)
    }
  }

  const handleOptionKeyDown = (event, index, option) => {
    const targetIndex = {
      ArrowDown: (index + 1) % OPTIONS.length,
      ArrowUp: (index - 1 + OPTIONS.length) % OPTIONS.length,
      Home: 0,
      End: OPTIONS.length - 1
    }[event.key]

    if (targetIndex !== undefined) {
      event.preventDefault()
      setActiveIndex(targetIndex)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectOption(option)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeMenu(true)
    }
  }

  return (
    <div
      className={`field-state-container ${extraClass}`}
      ref={containerRef}
    >
      {
      showStateDropdown && (
      <div className="field-state-select">
        <button
          aria-disabled={isPassive || undefined}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? menuId : undefined}
          aria-label={controlLabel}
          className={`field-state-select-control ${extraClass}`}
          id={controlId}
          onClick={() => {
            if (isUnavailable) return
            if (isOpen) closeMenu()
            else openMenu()
          }}
          onKeyDown={handleControlKeyDown}
          ref={controlRef}
          type="button"
          disabled={isReadonly}
        >
          {renderOption(selectedOption)}
          {!isReadonly && <IconAngleDown aria-hidden="true" size="xs"/>}
        </button>
        {isOpen && (
          <ul
            aria-labelledby={controlId}
            className="field-state-select-menu"
            id={menuId}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) closeMenu()
            }}
            role="listbox"
          >
            {OPTIONS.map((option, index) => (
              <li
                aria-selected={option.value === selectedOption.value}
                className="field-state-select-option"
                key={option.value}
                onClick={() => selectOption(option)}
                onKeyDown={event => handleOptionKeyDown(event, index, option)}
                ref={element => { optionRefs.current[index] = element }}
                role="option"
                tabIndex={index === activeIndex ? 0 : -1}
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
              aria-controls={tooltipId}
              aria-describedby={tooltipOpen ? tooltipId : undefined}
              aria-expanded={tooltipOpen}
              aria-label={t('project.field-protected')}
              onClick={() => {
                setIsOpen(false)
                setTooltipOpen(open => !open)
              }}
            />
            <div 
              className="protected-field-tooltip"
              hidden={!tooltipOpen}
              id={tooltipId}
              role="tooltip"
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