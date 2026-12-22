import React from 'react'
import PropTypes from 'prop-types'
import { Button, Dialog, IconAlertCircle, IconTrash } from 'hds-react'
import './ConfirmModal.scss'

function ConfirmModal({
  openConfirmModal,
  headerText,
  contentText,
  button1Text,
  button2Text,
  onButtonPress1,
  onButtonPress2
}) {
  if (!openConfirmModal) return null

  return (
    <Dialog
      id="confirm-modal"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-content"
      isOpen
      variant="danger"
    >
      <Dialog.Header
        id="confirm-modal-title"
        title={headerText}
        iconLeft={<IconAlertCircle size="s" aria-hidden />}
      />
      <Dialog.Content id="confirm-modal-content">
        {contentText}
      </Dialog.Content>
      <Dialog.ActionButtons>
        <Button
          id="confirm-modal-cancel-button"
          onClick={onButtonPress1}
          variant="secondary"
        >
          {button1Text}
        </Button>
        <Button
          id="confirm-modal-confirm-button"
          onClick={onButtonPress2}
          variant="danger"
          iconLeft={<IconTrash />}
        >
          {button2Text}
        </Button>
      </Dialog.ActionButtons>
    </Dialog>
  )
}

ConfirmModal.propTypes = {
  openConfirmModal: PropTypes.bool,
  headerText: PropTypes.string,
  contentText: PropTypes.string,
  button1Text: PropTypes.string,
  button2Text: PropTypes.string,
  onButtonPress1: PropTypes.func,
  onButtonPress2: PropTypes.func
}

export default ConfirmModal
