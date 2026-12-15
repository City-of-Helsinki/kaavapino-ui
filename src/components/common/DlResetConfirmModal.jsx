import React from 'react'
import { connect } from 'react-redux'
import { currentProjectSelector } from '../../selectors/projectSelector'
import { Button } from 'hds-react'
import { useTranslation } from 'react-i18next'

// DEPRECATED
// Deadline resetting has been hidden from UI. If needed in the future,
// It must be restored re-styled according to design

const DlResetConfirmModal = ({ open, callback }) => {
  const { t } = useTranslation()
  
  return (
    <div className="confirmation-modal-backdrop">
      <dialog open={open} style={{position: 'absolute', top: '200px', border: 0}}>
        <header>
          <h2 id="confirmation-modal-title">
            {t('deadlines.reset-confirm-dialog-title')}
          </h2>
        </header>
        <section>
          <div id="confirmation-modal-description">
            {t('deadlines.reset-confirm-dialog-question')}
          </div>
        </section>
        <footer className="form-buttons">
          <Button type="button" variant="secondary" onClick={() => callback(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" variant="primary" onClick={() => callback(true)}>
            {t('common.continue')}
          </Button>
        </footer>
      </dialog>
    </div>
  )
}

const mapStateToProps = state => ({
  currentProject: currentProjectSelector(state)
})

export default connect(mapStateToProps, null)(DlResetConfirmModal)
