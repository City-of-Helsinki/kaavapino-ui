import React, { useState } from 'react'
import { IconAngleDown } from 'hds-react'
import './FieldState.scss'

export const FieldState = ({t}) => {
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
        style={{ backgroundColor: option.color }}
      />
      <span>{option.label}</span>
    </span>
  )

  const [selectedOption, setSelectedOption] = useState(options[0])
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="field-state-container">
      <div className="field-state-select">
        <button
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-label={t('project.field-state-unselected')}
          className="field-state-select-control"
          onClick={() => setIsOpen(open => !open)}
          type="button"
        >
          {renderOption(selectedOption)}
          <IconAngleDown size="xs"/>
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
      <div className="field-state-role">Projektin vastuuhenkilö</div>
    </div>
  )
}