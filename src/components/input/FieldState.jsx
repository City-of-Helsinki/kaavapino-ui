import React, { useState, useEffect } from 'react'
import { IconAngleDown } from 'hds-react'
import './FieldState.scss'

export const FieldState = ({t, fieldSubrole, isAdmin, isResponsible}) => {
  const options = [
    {
      value: 'unselected',
      label: t('project.field-state-unselected'),
      color: '#999999'
    },
    {
      value: 'inprogress',
      label: t('project.field-state-inprogress'),
      color: '#ffc61e'
    },
    {
      value: 'done',
      label: t('project.field-state-done'),
      color: '#008741'
    }
  ]

  const renderOption = option => (
    <span className="field-state-option">
      <span
        className="field-state-option-dot"
        style={{backgroundColor:  isPassive ? '#999' : option.color }}
      />
      <span>{option.label}</span>
    </span>
  )

  const [selectedOption, setSelectedOption] = useState(options[0])
  const [isOpen, setIsOpen] = useState(false)
  const [tooltipOpen, setTooltipOpen] = useState(false)

  useEffect(() => {
    const handleOutsideClick = (e) => {
      // Close both tooltip and state select on outside click
      if (!e.target.closest('.field-state-container')) {
        setTooltipOpen(false)
        setIsOpen(false)
      }
    }
    document.addEventListener('click', handleOutsideClick)
    return () => document.removeEventListener('click', handleOutsideClick)
  }, [])

  // For debug, implement later
  const isPassive = false;
  const isReadonly = false;
  const isOwnedByUser = isResponsible && (fieldSubrole?.toLowerCase().includes("vastuuhenkilö"));
  let extraClass = isPassive ? 'passive' : ''
  extraClass = isReadonly ? 'readonly' : extraClass
  extraClass = isOwnedByUser ? 'owned' : extraClass

  const isProtected = isOwnedByUser;

  return (
    <div className={`field-state-container ${extraClass}`}>
      <div className="field-state-select">
        <button
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-label={t('project.field-state-unselected')}
          className={`field-state-select-control ${extraClass}`}
          onClick={() => {if (!isReadonly) setIsOpen(open => !open)}}
          type="button"
          disabled={isPassive}
        >
          {renderOption(selectedOption)}
          {!isReadonly && <IconAngleDown size="xs"/>}
        </button>
        {isOpen && (
          <ul className="field-state-select-menu" role="listbox">
            {options.map(option => (
              <li
                aria-selected={option.value === selectedOption.value}
                className="field-state-select-option"
                key={option.value}
                onClick={() => {
                  setSelectedOption(option)
                  setIsOpen(false)
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelectedOption(option)
                    setIsOpen(false)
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

      <div className="field-state-role">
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