import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import CommentActionMenu from '../../../../components/shoutbox/comments/CommentActionMenu'

describe('<CommentActionMenu />', () => {
  afterEach(cleanup)

  test('opens and runs edit and delete actions', () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <CommentActionMenu
        editLabel="Muokkaa"
        deleteLabel="Poista"
        onEdit={onEdit}
        onDelete={onDelete}
        onOpenChange={onOpenChange}
      />
    )

    const trigger = screen.getByRole('button', { name: 'Muokkaa / Poista' })

    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Muokkaa' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Poista' }))
    expect(onDelete).toHaveBeenCalledOnce()
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]])
  })

  test('supports keyboard navigation and closes outside', () => {
    render(
      <CommentActionMenu
        editLabel="Muokkaa"
        deleteLabel="Poista"
        onEdit={() => {}}
        onDelete={() => {}}
      />
    )

    const trigger = screen.getByRole('button', { name: 'Muokkaa / Poista' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })

    const edit = screen.getByRole('menuitem', { name: 'Muokkaa' })
    const remove = screen.getByRole('menuitem', { name: 'Poista' })
    expect(edit).toHaveFocus()

    fireEvent.keyDown(edit, { key: 'ArrowDown' })
    expect(remove).toHaveFocus()

    fireEvent.keyDown(remove, { key: 'Escape' })
    expect(trigger).toHaveFocus()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
