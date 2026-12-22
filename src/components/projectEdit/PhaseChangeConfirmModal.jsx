import React, { useEffect } from 'react'
import { connect } from 'react-redux'
import { currentProjectSelector } from '../../selectors/projectSelector'
import { Button, Dialog } from 'hds-react'
import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'
import './PhaseChangeConfirmModal.scss'

const PhaseChangeConfirmModal = ({
  open,
  callback,
  notLastPhase,
  currentProject,
  changingPhase
}) => {
  const { t } = useTranslation()

  useEffect(() => {
    if (!open) return undefined

    const frame = window.requestAnimationFrame(() => {
      document.getElementById('confirm-phase-end-modal-cancel')?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frame)
      document.getElementById('quicknav-end-phase-button')?.focus()
    }
  }, [open])

  if (!open) return null

  const title = notLastPhase
    ? t('quick-nav.confirm-dialog.end-phase')
    : t('quick-nav.confirm-dialog.archive-phase')

  return (
    <Dialog
      id="confirm-phase-end-modal"
      aria-labelledby="confirm-phase-end-modal-title"
      aria-describedby="confirm-phase-end-modal-content"
      className="phase-change-confirm-modal"
      isOpen
      boxShadow
    >
      <Dialog.Header id="confirm-phase-end-modal-title" title={title} />
      <Dialog.Content id="confirm-phase-end-modal-content">
        <div>{`${
          notLastPhase
            ? t('quick-nav.confirm-dialog.question-phase')
            : t('quick-nav.confirm-dialog.question-archive')
        }`}</div>
        {currentProject && !currentProject.public && (
          <div>
            <br />
            {t('quick-nav.confirm-dialog.info')}
          </div>
        )}
      </Dialog.Content>
      <Dialog.ActionButtons>
        <div className="form-buttons">
          <Button
            id="confirm-phase-end-modal-cancel"
            variant="secondary"
            disabled={changingPhase}
            onClick={() => callback(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            id="confirm-phase-end-modal-continue"
            variant="primary"
            isLoading={changingPhase}
            loadingText={t('loading')}
            disabled={changingPhase}
            onClick={() => callback(true)}
          >
            {t('common.continue')}
          </Button>
        </div>
      </Dialog.ActionButtons>
    </Dialog>
  )
}

const mapStateToProps = state => ({
  currentProject: currentProjectSelector(state)
})

PhaseChangeConfirmModal.propTypes = {
  open: PropTypes.bool.isRequired,
  callback: PropTypes.func.isRequired,
  notLastPhase: PropTypes.bool.isRequired,
  currentProject: PropTypes.object,
  changingPhase: PropTypes.bool
}

export default connect(mapStateToProps, null)(PhaseChangeConfirmModal)
