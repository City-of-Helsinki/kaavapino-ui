import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'

const ChartProjectPopup = ({ children, label, trigger }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const triggerRef = useRef(null)
  const popupRef = useRef(null)

  useLayoutEffect(() => {
    if (!isOpen) return

    const updatePosition = () => {
      const triggerRect = triggerRef.current?.getBoundingClientRect()
      const popup = popupRef.current

      if (!triggerRect || !popup) return

      const margin = 8
      const gap = 8
      const popupWidth = popup.offsetWidth
      const popupHeight = popup.offsetHeight
      const triggerCenter = triggerRect.left + triggerRect.width / 2
      const left = Math.min(
        Math.max(margin, triggerCenter - popupWidth / 2),
        window.innerWidth - popupWidth - margin
      )
      const placement = triggerRect.top >= popupHeight + gap + margin ? 'top' : 'bottom'
      const top =
        placement === 'top'
          ? triggerRect.top - popupHeight - gap
          : Math.min(
              triggerRect.bottom + gap,
              window.innerHeight - popupHeight - margin
            )
      const arrowLeft = Math.min(
        Math.max(12, triggerCenter - left),
        popupWidth - 12
      )

      setPosition({ left, top, placement, arrowLeft })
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

  const handleTriggerKeyDown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setIsOpen(open => !open)
    }
  }

  return (
    <>
      <g
        ref={triggerRef}
        role="button"
        tabIndex="0"
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(open => !open)}
        onKeyDown={handleTriggerKeyDown}
      >
        {trigger}
      </g>
      {isOpen &&
        createPortal(
          <dialog
            ref={popupRef}
            open
            aria-label={label}
            className={`chart-project-popup chart-project-popup--${position?.placement || 'top'}`}
            style={{
              left: position?.left ?? 0,
              top: position?.top ?? 0,
              visibility: position ? 'visible' : 'hidden',
              '--chart-popup-arrow-left': `${position?.arrowLeft ?? 0}px`
            }}
          >
            {children}
          </dialog>,
          document.body
        )}
    </>
  )
}

ChartProjectPopup.propTypes = {
  children: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired,
  trigger: PropTypes.node.isRequired
}

export default ChartProjectPopup
