import React, { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'

import './AnchoredPopup.scss'

const margin = 8

const getHorizontalPosition = (triggerRect, popupWidth, popupHeight) => {
  const offset = 50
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
  const arrowOffset = Math.min(
    Math.max(12, triggerCenter - top),
    popupHeight - 12
  )

  return { left, top, placement, arrowOffset }
}

const getVerticalPosition = (triggerRect, popupWidth, popupHeight) => {
  const gap = 8
  const triggerCenter = triggerRect.left + triggerRect.width / 2
  const left = Math.min(
    Math.max(margin, triggerCenter - popupWidth / 2),
    window.innerWidth - popupWidth - margin
  )
  const placement =
    triggerRect.top >= popupHeight + gap + margin ? 'top' : 'bottom'
  const top =
    placement === 'top'
      ? triggerRect.top - popupHeight - gap
      : Math.min(
          triggerRect.bottom + gap,
          window.innerHeight - popupHeight - margin
        )
  const arrowOffset = Math.min(
    Math.max(12, triggerCenter - left),
    popupWidth - 12
  )

  return { left, top, placement, arrowOffset }
}

const AnchoredPopup = ({
  children,
  className,
  label,
  orientation,
  trigger
}) => {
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

      const calculatePosition =
        orientation === 'vertical'
          ? getVerticalPosition
          : getHorizontalPosition

      setPosition(
        calculatePosition(
          triggerRect,
          popup.offsetWidth,
          popup.offsetHeight
        )
      )
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [isOpen, orientation])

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

  const handleTriggerClick = event => {
    trigger.props.onClick?.(event)
    if (!event.defaultPrevented) {
      setIsOpen(open => !open)
    }
  }

  const handleTriggerKeyDown = event => {
    trigger.props.onKeyDown?.(event)

    const isNonNativeButton =
      trigger.type !== 'button' && trigger.props.role === 'button'
    if (
      !event.defaultPrevented &&
      isNonNativeButton &&
      (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault()
      setIsOpen(open => !open)
    }
  }

  const defaultPlacement = orientation === 'vertical' ? 'top' : 'right'
  const popupTrigger = cloneElement(trigger, {
    ref: triggerRef,
    'aria-label': label,
    'aria-controls': isOpen ? popupId : undefined,
    'aria-expanded': isOpen,
    'aria-haspopup': 'dialog',
    onClick: handleTriggerClick,
    onKeyDown: handleTriggerKeyDown
  })

  return (
    <>
      {popupTrigger}
      {isOpen &&
        createPortal(
          <dialog
            ref={popupRef}
            id={popupId}
            className={`anchored-popup ${className} ${className}--${position?.placement || defaultPlacement}`}
            open
            aria-label={label}
            style={{
              left: position?.left ?? 0,
              top: position?.top ?? 0,
              visibility: position ? 'visible' : 'hidden',
              '--anchored-popup-arrow-position': `${position?.arrowOffset ?? 0}px`
            }}
          >
            {children}
          </dialog>,
          document.body
        )}
    </>
  )
}

AnchoredPopup.defaultProps = {
  orientation: 'horizontal'
}

AnchoredPopup.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  orientation: PropTypes.oneOf(['horizontal', 'vertical']),
  trigger: PropTypes.element.isRequired
}

export default AnchoredPopup
