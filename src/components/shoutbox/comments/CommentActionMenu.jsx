import React, { useEffect, useId, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { IconCogwheel, IconPen, IconTrash } from 'hds-react'

function CommentActionMenu({ editLabel, deleteLabel, onEdit, onDelete, onOpenChange }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const menuId = useId()

  const setMenuOpen = nextOpen => {
    setOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  const closeMenu = (restoreFocus = false) => {
    setMenuOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return

    containerRef.current
      ?.querySelector('[role="menuitem"]')
      ?.focus()

    const handleOutside = event => {
      if (!containerRef.current?.contains(event.target)) setMenuOpen(false)
    }

    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [open])

  const handleMenuKeyDown = event => {
    const items = [
      ...containerRef.current.querySelectorAll('[role="menuitem"]')
    ]
    const current = items.indexOf(document.activeElement)
    const next = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      Home: 0,
      End: items.length - 1
    }[event.key]

    if (next !== undefined) {
      event.preventDefault()
      items[(next + items.length) % items.length].focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
    } else if (event.key === 'Tab') {
      closeMenu()
    }
  }

  const runAction = (event, action) => {
    event.stopPropagation()
    closeMenu()
    action(event)
  }

  return (
    <div className="comment-action-menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="comment-action-menu-trigger"
        aria-label={`${editLabel} / ${deleteLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setMenuOpen(!open)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setMenuOpen(true)
          }
        }}
      >
        <IconCogwheel size="s" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          className="comment-action-menu-items"
          role="menu"
          tabIndex={-1}
          onKeyDown={handleMenuKeyDown}
        >
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={event => runAction(event, onEdit)}
          >
            <IconPen size="s" aria-hidden="true" />
            {editLabel}
          </button>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={event => runAction(event, onDelete)}
          >
            <IconTrash size="s" aria-hidden="true" />
            {deleteLabel}
          </button>
        </div>
      )}
    </div>
  )
}

CommentActionMenu.propTypes = {
  editLabel: PropTypes.string.isRequired,
  deleteLabel: PropTypes.string.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onOpenChange: PropTypes.func
}

export default CommentActionMenu
