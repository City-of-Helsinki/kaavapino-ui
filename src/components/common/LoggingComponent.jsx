import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { isObject } from 'lodash'
import { useTranslation } from 'react-i18next'
import { QuillDeltaToHtmlConverter } from 'quill-delta-to-html'
import parse from 'html-react-parser'
import {
  Button,
  Card,
  useAccordion,
  IconAngleUp,
  IconAngleDown,
  IconInfoCircle,
  IconTrash
} from 'hds-react'
import dayjs from 'dayjs'
import PropTypes from 'prop-types'

import projectUtils from '../../utils/projectUtils'
import { personnelSelector } from '../../selectors/projectSelector'

import { useSelector } from 'react-redux'

import './LoggingComponent.scss'

function LoggingPopup({ children, label }) {
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const popupId = useId()
  const triggerRef = useRef(null)
  const popupRef = useRef(null)

  useLayoutEffect(() => {
    if (!isOpen) return

    const updatePosition = () => {
      const triggerRect = triggerRef.current?.getBoundingClientRect()
      const popup = popupRef.current

      if (!triggerRect || !popup) return

      const margin = 8
      const offset = 50
      const popupWidth = popup.offsetWidth
      const popupHeight = popup.offsetHeight
      const fitsOnRight =
        triggerRect.right + offset + popupWidth <= window.innerWidth - margin
      const placement = fitsOnRight ? 'right' : 'left'
      const left =
        placement === 'right'
          ? triggerRect.right + offset
          : Math.max(margin, triggerRect.left - popupWidth - offset)
      const triggerCenter = triggerRect.top + triggerRect.height / 2
      const top = Math.min(
        Math.max(margin, triggerCenter - popupHeight / 2 + offset),
        window.innerHeight - popupHeight - margin
      )
      const arrowTop = Math.min(
        Math.max(12, triggerCenter - top),
        popupHeight - 12
      )

      setPosition({ left, top, placement, arrowTop })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = event => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !popupRef.current?.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="info-icon-button"
        aria-label={label}
        aria-controls={isOpen ? popupId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(open => !open)}
      >
        <IconInfoCircle className="info-icon" aria-hidden />
      </button>
      {isOpen &&
        createPortal(
          <dialog
            ref={popupRef}
            id={popupId}
            className={`popup-logger popup-logger--${position?.placement || 'right'}`}
            open
            aria-label={label}
            style={{
              left: position?.left ?? 0,
              top: position?.top ?? 0,
              visibility: position ? 'visible' : 'hidden',
              '--popup-arrow-top': `${position?.arrowTop ?? 0}px`
            }}
          >
            {children}
          </dialog>,
          document.body
        )}
    </>
  )
}

LoggingPopup.propTypes = {
  children: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired
}

function LoggingComponent(props) {
  const { t } = useTranslation()

  const personnel = useSelector(personnelSelector)

  const { isOpen, buttonProps, contentProps } = useAccordion({ initiallyOpen: false })
  const icon = isOpen ? <IconAngleUp aria-hidden /> : <IconAngleDown aria-hidden />

  const { infoOptions } = props

  const latestUpdate =
    infoOptions?.[0] &&
    t('nav-header.latest-update', { latestUpdate: infoOptions[0].text })

  const getFormattedValue = (value, name, schema, type) => {
    if (value === null || value === 'undefined') {
      return t('no-value')
    }

    switch(type) {
      case 'personnel': { 
        const foundPerson = personnel?.find(person => person.id === value)
        return foundPerson?.name || t('no-value')
      }
      case 'short_string':
        return schema[value]?.label || value
      case 'fieldset': {
        const fieldSetContent = getFieldSetContent(value, name, schema)
        const hasContent = fieldSetContent[0] && fieldSetContent[0].length > 0
        return fieldSetContent && hasContent ? fieldSetContent : t('no-value')
      }
      case 'rich_text_short':
      case 'rich_text_long':
      case 'rich_text':
        return getRichTextContent(value.ops)
      case 'boolean':
        return value ? t('yes') : t('no')
      case 'date':
        return projectUtils.formatDate(value)
      case 'image': {
        const returnValue = []
        const keys = Object.keys(value)

        keys.forEach(key => {
          returnValue.push(
            <div key={key}> <b>{key}</b> </div>,
            <div key={key + value}>{value[key]}</div>
          )
        })
        return returnValue
      }
      default:
        break;
    }

    if (Array.isArray(value)) {
      const returnValue = []
      value.forEach(current => {
        if (schema && Object.keys(schema).length > 0) {
          returnValue.push(schema[current] ? schema[current].label : current)
        } else {
          returnValue.push(current)
        }
      })
      return returnValue.toString()
    }

    if (schema && Object.keys(schema).length > 0) {
      const foundValue = schema[value]?.label
      return foundValue?.toString() || value
    }

    return value?.toString() || t('no-value')
  }

  const getRichTextContent = value => {
    const cfg = { encodeHtml: false }
    const converter = new QuillDeltaToHtmlConverter(value, cfg)

    return parse(converter.convert())
  }

  const getFieldSetContent = (value, name, schema) => {
    const returnValues = [];
    value?.forEach(current => {
      if (isObject(current)) {
        returnValues.push(getFieldsetValues(current, name, schema));
      } else {
        returnValues.push(
          current
            ? getFormattedValue(current, name, schema, schema[name]?.type)
            : t('empty')
        );
      }
    });
    return returnValues;
  }

  const getFieldsetValues = (fieldset, name, schema) => {
    let deleted = false
    if (fieldset['_deleted']) {
      deleted = true
    }
    const returnValues = []

    const keys = Object.keys(fieldset)

    returnValues.push(
      <div key={0} className="log-item">
        {deleted && <IconTrash size="s" />}
        <b>{schema[name].label}</b>
        <br />
      </div>
    )

    if (keys.length === 0) {
      returnValues.push(t('empty'))
    } else {
      keys.forEach((key, index) => {
        let component
        let deleted = false

        if (key === '_order') {
          return
        }

        if (key === '_deleted') {
          const value = getFormattedValue(
            fieldset[key],
            key,
            schema,
            schema[key]?.type
          )

          if (value === true) {
            component = (
              <div key={key + index} className="log-item">
                <div>{deleted && <IconTrash />}</div>
                <div>{value}</div>
              </div>
            )
          }
          returnValues.push(component)
        } else {
          let value = getFormattedValue(fieldset[key], key, schema, schema[key] ? schema[key].type : null)

          const date = dayjs(value).format(t('dateformat'))

          component = (
            <div key={key + index} className="log-item">
              {deleted && <IconTrash />}
                {schema[key] && schema[key]?.type !== 'fieldset' && schema[key]?.label}
              <div>{date === 'Invalid Date' ? value : date}</div>
            </div>
          )

          returnValues.push(component)
        }
      })
    }
    return returnValues.length === 0 ? null : returnValues
  }

  const filterFieldsetValues = (newValuesArray, oldValuesArray) => {
    //Make array for both sets of values and compare the objects
    const combineArrays = newValuesArray.concat(oldValuesArray);
    const [changedValuesOnly, ...others] = combineArrays;
    for (let [key, value] of Object.entries(changedValuesOnly)) {
      for (let object of others) {
        //Modify string values to be similar so they can be compared reliably
        if (object && value && typeof object[key] === 'string') {
          object[key] = object[key].replaceAll('_', ' ').replaceAll('-', ' ');
          object[key] = object[key].toUpperCase();
          value = value.replaceAll('_', ' ').replaceAll('-', ' ');
          value = value.toUpperCase();
        }
        if (object && value && object[key] === value) {
          //delete values that have not been changed, we want to show only values that have changed
          delete changedValuesOnly[key];
          delete object[key];
        }
      }
    }
    const changesOnlyArray = [];
    changesOnlyArray.push(changedValuesOnly);
    return [changesOnlyArray, others];
  }

  return (
    <div className="nav-header-info">
      {latestUpdate && (
        <Button
          size="small"
          className="latest-update"
          variant="secondary"
          iconRight={icon}
          {...buttonProps}
        >
          {t('nav-header.latest-changes')}
        </Button>
      )}
      <Card role={undefined} border aria-label="Loki" className="log-card" {...contentProps}>
        <ul>
          {infoOptions?.map(option => {
            const listKey = option.key || option.text;
            if (option.type === "fieldset") {
              //Filter fieldset values from new and old that have not changed from last edit. 
              //Before this all values on fieldset that had been modified at somepoint were shown as changed every time
              filterFieldsetValues(option.newValue, option.oldValue);
            }
            if (option.newValue === option.oldValue) return null;
            return (
            <li key={listKey} className="changelog-item">
              <div className="show-value">{option.text}</div>
              <LoggingPopup label={option.text}>
                <div className="show-value">
                  <div>
                    <b>{t('projects.logging.modified')}</b>
                  </div>
                  <div className="field-value">
                    {getFormattedValue(
                      option.newValue,
                      option.name,
                      option.schema,
                      option.type
                    )}
                  </div>
                </div>
                <div>
                  <div>
                    <b>{t('projects.logging.old')}</b>
                  </div>
                  <div className="field-value">
                    {getFormattedValue(
                      option.oldValue,
                      option.name,
                      option.schema,
                      option.type
                    )}
                  </div>
                </div>
              </LoggingPopup>
            </li>
            );
          })}
        </ul>
      </Card>
    </div>
  )
}

LoggingComponent.propTypes = {
  infoOptions: PropTypes.array
}

export default LoggingComponent
