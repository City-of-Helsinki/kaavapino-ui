import React, { Component } from 'react'
import { reduxForm, getFormValues } from 'redux-form'
import { DOWNLOAD_PROJECT_DATA_FORM } from '../../../constants'
import FormField from '../../input/FormField.jsx'
import { connect } from 'react-redux'
import PropTypes from 'prop-types'
import { phasesSelector } from '../../../selectors/phaseSelector'
import { getProjectSnapshot, resetProjectSnapshot } from '../../../actions/projectActions'
import { currentProjectSelector } from '../../../selectors/projectSelector'
import { CSVLink } from 'react-csv'
import { withTranslation } from 'react-i18next'
import { isObject } from 'lodash'
import toPlaintext from 'quill-delta-to-plaintext'
import { Button, Dialog } from 'hds-react'
import dayjs from 'dayjs'

import './styles.scss'

class DownloadProjectDataModal extends Component {

  getFormField = fieldProps => {
    return (
      <FormField
        className="download-project-data-field"
        {...fieldProps}
        onChange={this.onChange}
      />
    )
  }

  onChange = () => {
    const { resetProjectSnapshot } = this.props
    resetProjectSnapshot()
  }

  handleClose = () => {
    const { reset, handleClose, resetProjectSnapshot } = this.props
    reset()
    resetProjectSnapshot()
    handleClose()
  }
  getPhases = () => {
    const currentProject = this.props.currentProject
    const phases = this.props.phases

    const phaseList = []

    phases.forEach(phase => {
      if (phase.project_subtype === currentProject.subtype) {
        phaseList.push({
          label: phase.name,
          value: phase.id,
          text: phase.name,
          index: phase.index ?? phaseList.length
        })
      }
    })
    return phaseList
  }
  loadClicked = async () => {
    const { currentProject, getProjectSnapshot, formValues } = this.props

    const phase = formValues['phase']
    const date = formValues['date']

    await getProjectSnapshot(currentProject.id, dayjs(date).format(), phase)
  }
  getPhaseFileName = phaseId => {
    const { phases } = this.props
    let phaseFileName
    phases.forEach(phase => {
      if (phase.id === phaseId) {
        phaseFileName = phase.name
      }
    })
    return phaseFileName
  }
  getModifiedData = originalData => {
    const modifiedData = {}
    const entries = Object.entries(originalData)

    for (const [key, value] of entries) {
      let currentValue = value
      if (value && isObject(value)) {
        if (value.ops) {
          currentValue = toPlaintext(value.ops)
          currentValue = currentValue.trim()
        }
        if (value.link) {
          currentValue = `${value.description} ${value.link}`
        }
        if (value.coordinates) {
          currentValue = value.coordinates
        }
      }
      modifiedData[key] = currentValue
    }
    return modifiedData
  }

  render() {
    const { currentProject, formValues, t } = this.props

    if (!this.props.open) {
      return null
    }

    const phaseId = formValues?.['phase']
    const date = formValues?.['date']

    const modifiedData = this.getModifiedData(
      currentProject.projectSnapshot ? currentProject.projectSnapshot.attribute_data : []
    )
    const phaseFileName = this.getPhaseFileName(phaseId)

    const fileName =
      `${currentProject.name}_${phaseFileName || (date && dayjs(date).format('YYYYMMDD_HHmmSS')) || ''}.csv`

    return (
      <Dialog
        id="download-project-data-modal"
        aria-labelledby="download-project-data-modal-title"
        aria-describedby="download-project-data-modal-content"
        className="form-modal download-project"
        isOpen={this.props.open}
        close={this.handleClose}
        closeButtonLabelText={t('common.close')}
      >
        <Dialog.Header
          id="download-project-data-modal-title"
          title={t('print-project-data.title')}
        />
        <Dialog.Content id="download-project-data-modal-content">
          {t('print-project-data.info')}
          <form onSubmit={event => event.preventDefault()}>
            <div className="download-project-data-fields">
              {this.getFormField({
                field: {
                  name: 'phase',
                  label: t('print-project-data.phase-label'),
                  type: 'select',
                  choices: this.getPhases(),
                  editable: true
                }
              })}
              {this.getFormField({
                className: 'download-project-data-field',
                field: {
                  name: 'date',
                  label: t('print-project-data.date-label'),
                  type: 'datetime',
                  placeHolder: t('print-project-data.date-label'),
                  editable: true
                }
              })}
            </div>
          </form>
          <div className="download-csv">
            {currentProject.projectSnapshot && fileName && (
              <div>
                {t('print-project-data.project-data-loaded')}
                <div>
                  <CSVLink data={[modifiedData]} separator=";" filename={fileName}>
                    {t('print-project-data.load-csv')} ({fileName})
                  </CSVLink>
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
        <Dialog.ActionButtons>
          <Button
            id="download-project-data-cancel-button"
            type="button"
            variant="secondary"
            onClick={this.handleClose}
          >
            {t('print-project-data.button-close')}
          </Button>
          <Button type="button" variant="primary" onClick={this.loadClicked}>
            {t('print-project-data.load-project-data')}
          </Button>
        </Dialog.ActionButtons>
      </Dialog>
    )
  }
}

DownloadProjectDataModal.propTypes = {
  open: PropTypes.bool.isRequired
}

const mapStateToProps = state => {
  return {
    phases: phasesSelector(state),
    currentProject: currentProjectSelector(state),
    formValues: getFormValues(DOWNLOAD_PROJECT_DATA_FORM)(state)
  }
}
const mapDispatchToProps = {
  getProjectSnapshot,
  resetProjectSnapshot
}

const decoratedForm = reduxForm({
  form: DOWNLOAD_PROJECT_DATA_FORM,
  initialValues: {}
})(withTranslation()(DownloadProjectDataModal))

export default connect(mapStateToProps, mapDispatchToProps)(decoratedForm)
