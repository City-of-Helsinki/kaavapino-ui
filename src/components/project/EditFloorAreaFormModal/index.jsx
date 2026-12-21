import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { reduxForm, getFormSubmitErrors, getFormValues } from 'redux-form'
import { connect } from 'react-redux'
import { EDIT_FLOOR_AREA_FORM } from '../../../constants'
import FormField from '../../input/FormField.jsx'
import Collapse from '../../common/collapse'
import './styles.scss'
import { floorAreaSectionsSelector } from '../../../selectors/schemaSelector'
import { withTranslation } from 'react-i18next'
import { Button, Dialog } from 'hds-react'
import ModalCloseButton from '../ModalCloseButton/ModalCloseButton.jsx'
import { focusTrapOnTabPressed } from '../projectModalUtils';

const MODAL_ID = 'edit-floor-area-form-modal'

const FloorAreaTotals = ({ formValues, floorAreaSections, attributeData }) => {
  //formValues can return empty at initiation, attributeData always has the correct structure
  const values = formValues || attributeData
  // Would love a more rubust check than string includes if one becomes available
  const totalSection = floorAreaSections.find(section =>
    section.title.includes('yhteensä')
  )

  return (
    <div className="floor-area-totals">
      <div className="floor-area-totals-header">Kerrosalan lisäys yhteensä</div>
      <div className="totals">
        {totalSection.fields.map((totalMatrix, i) => (
          <FormField
            field={totalMatrix}
            attributeData={attributeData}
            key={i}
            formValues={values}
            formName={EDIT_FLOOR_AREA_FORM}
            isFloorCalculation={true}
          />
        ))}
      </div>
    </div>
  )
}

FloorAreaTotals.propTypes = {
  formValues: PropTypes.object,
  floorAreaSections: PropTypes.array,
  attributeData: PropTypes.object
}

class EditFloorAreaFormModal extends Component {
  constructor(props) {
    super(props)

    this.state = {
      loading: false
    }
  }
  componentDidMount () {
    const { initialize, attributeData } = this.props
    initialize(attributeData)
    document.addEventListener('keydown', this.handleKeyDown)
    if (this.props.open) {
      this.focusCloseButton()
    }
  }

  componentWillUnmount() {
    clearTimeout(this.timeout)
    clearInterval(this.autoSave)
    document.removeEventListener('keydown', this.handleKeyDown)
  }

  componentDidUpdate(prevProps) {
    const { saving, initialize, formValues } = this.props
    /* handle submit success / failure */

    if (!prevProps.open && this.props.open) {
      this.focusCloseButton()
    }
    if (
      prevProps.submitting &&
      this.props.submitFailed &&
      !this.props.submitSucceeded &&
      this.state.loading
    ) {
      this.setState({ loading: false })
    }
    if (prevProps.saving && !saving) {
      initialize(formValues)
    }
  }

  handleSubmit = () => {
    this.setState({ loading: true })
    if(typeof this.props.saveProjectFloorArea === "function"){
      this.props.saveProjectFloorArea()
    }
  }

  handleClose = () => {
    this.props.handleClose()
    this.setState({ loading: false })
  }

  handleKeyDown = (e) => {
    focusTrapOnTabPressed(e, MODAL_ID)
  }

  focusCloseButton = () => {
    document.getElementById('close-floor-area-modal-button')?.focus()
  }

  getFloorAreaTotalsComponent = () => {
    const { floorAreaSections, formValues, attributeData } = this.props
    return <FloorAreaTotals formValues={formValues} attributeData={attributeData} floorAreaSections={floorAreaSections} />
  }

  getFormField = (fieldProps, key) => {
    const { formSubmitErrors, formValues, attributeData } = this.props
    const error =
      formSubmitErrors && fieldProps.field && formSubmitErrors[fieldProps.field.name]
    return (
      <div key={key}>
        <FormField
          {...fieldProps}
          formName={EDIT_FLOOR_AREA_FORM}
          attributeData={attributeData}
          error={error}
          formValues={formValues}
          isFloorCalculation={true}
          hasEditRights={this.props.allowedToEdit}
          className="modal-field"
        />
      </div>
    )
  }

  renderSection = (section, sectionIndex) => {
    // "Yhteesä" section is handled separately
    if (section.title.includes('yhteensä')) {
      return null
    }
    return (
      <section>
        <Collapse title={section.title} key={sectionIndex}>
          {section.fields.map((field, fieldIndex) =>
            this.getFormField({ field }, `${sectionIndex} - ${fieldIndex}`)
          )}
        </Collapse>
      </section>
    )
  }

  render() {
    const { loading } = this.state
    const { floorAreaSections, open, t } = this.props

    if (!open) {
      return null
    }

    return (
      <Dialog
        id={MODAL_ID}
        aria-labelledby="edit-floor-area-form-modal-title"
        className="form-modal edit-floor-area-form-modal"
        isOpen
        close={this.handleClose}
        closeButtonLabelText={t('common.close')}
        theme={{ '--overlay-color': 'rgba(0, 0, 0, 0.4)' }}
      >
        <ModalCloseButton onClose={this.handleClose} id="close-floor-area-modal-button"/>
        <div className="header" id="edit-floor-area-form-modal-title">{t('floor-areas.title')}</div>
        <div className="content">
          {this.getFloorAreaTotalsComponent()}
          <form className="ui form" onSubmit={e => e.preventDefault()}>
            {floorAreaSections?.map((section, sectionIndex) =>
                this.renderSection(section, sectionIndex)
              )}
          </form>
        </div>
        <div className="actions">
          <span className="form-buttons">
            <Button  variant="secondary" disabled={loading} onClick={this.handleClose}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={loading || !this.props.allowedToEdit}
              loadingText={t('common.save')}
              isLoading={loading}
              type="submit"
              onClick={this.handleSubmit}
              id="save-floor-area-modal-button"
            >
              {t('common.save')}
            </Button>
          </span>
        </div>
      </Dialog>
    )
  }
}

EditFloorAreaFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  handleClose: PropTypes.func.isRequired,
  initialize: PropTypes.func.isRequired,
  attributeData: PropTypes.object,
  submitting: PropTypes.bool,
  submitFailed: PropTypes.bool,
  submitSucceeded: PropTypes.bool,
  saving: PropTypes.bool,
  formSubmitErrors: PropTypes.object,
  formValues: PropTypes.object,
  floorAreaSections: PropTypes.array,
  allowedToEdit: PropTypes.bool,
  t: PropTypes.func.isRequired,
  saveProjectFloorArea: PropTypes.func
}

const mapStateToProps = state => ({
  formSubmitErrors: getFormSubmitErrors(EDIT_FLOOR_AREA_FORM)(state),
  floorAreaSections: floorAreaSectionsSelector(state),
  formValues: getFormValues(EDIT_FLOOR_AREA_FORM)(state)
})

const floorAreaForm = reduxForm({
  form: EDIT_FLOOR_AREA_FORM,
  enableReinitialize: true
})(EditFloorAreaFormModal)

export default connect(mapStateToProps, () => ({}))(withTranslation()(floorAreaForm))
