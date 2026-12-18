import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { reduxForm, getFormSubmitErrors, getFormValues } from 'redux-form'
import projectUtils from '../../../utils/projectUtils'
import './NewProjectFormModal.scss'
import { connect } from 'react-redux'
import { NEW_PROJECT_FORM } from '../../../constants'
import { newProjectSubtypeSelector } from '../../../selectors/formSelector'
import FormField from '../../input/FormField.jsx'
import { Button, Dialog } from 'hds-react';
import { withTranslation } from 'react-i18next'

const PROJECT_NAME = 'name'
const USER = 'user'
const TYPE = 'projektityyppi'
const PUBLIC = 'public'
const SUB_TYPE = 'subtype'
const CREATE_PRINCIPLES = 'create_principles'
const CREATE_DRAFT = 'create_draft'
const PROJECT_TYPE_DEFAULT = 'asemakaava'

class NewProjectFormModal extends Component {
  constructor(props) {
    super(props)

    this.state = {
      loading: false
    }
  }
  componentDidMount() {
    const { initialize, currentProject } = this.props

    if (this.props.modalOpen) {
      this.setBackgroundInert(true);
    }

    if (!currentProject) {
      initialize({
        projektityyppi: PROJECT_TYPE_DEFAULT
      })
      return
    }
    initialize({
      onhold: currentProject.onhold,
      public: currentProject.public,
      projektityyppi: PROJECT_TYPE_DEFAULT,
      user: currentProject.user,
      subtype: currentProject.subtype,
      create_draft: currentProject.create_draft,
      create_principles: currentProject.create_principles,
      name: currentProject.name
    })
  }

  componentWillUnmount() {
    this.setBackgroundInert(false);
  }

  // Toggle `inert` on the main app root so background content cannot be focused
  setBackgroundInert = (isInert) => {
    const appRoot = document.getElementById('root');
    if (!appRoot) return;
    appRoot.inert = !!isInert;
  };

  componentDidUpdate(prevProps) {
    if (prevProps.modalOpen !== this.props.modalOpen) {
      this.setBackgroundInert(this.props.modalOpen);
    }
    if (prevProps.submitting && this.props.submitSucceeded) {
      this.handleClose()
    } else if (
      prevProps.submitting &&
      this.props.submitFailed &&
      !this.props.submitSucceeded &&
      this.state.loading
    ) {
      this.setState({ loading: false })
    }
  }

  formatUsers = () => {
    return this.props.users.map(user => {
      return {
        value: user.id,
        label: projectUtils.formatUsersName(user)
      }
    })
  }

  handleSubmit = () => {
    this.setState({ loading: true })
    this.props.handleSubmit()
  }

  handleClose = () => {
    this.props.reset()
    this.props.handleClose()
    this.setState({ loading: false })
  }

  getFormField = fieldProps => {
    const { formSubmitErrors, formValues } = this.props

    return (
      <FormField
        {...fieldProps}
        submitErrors={formSubmitErrors}
        formValues={formValues}
        insideFieldset={true}
      />
    )
  }

  render() {
    if (!this.props.modalOpen) {
      return null
    }

    const { loading } = this.state
    const { currentProject, selectedSubType, initialValues, formValues, t, isEditable } = this.props
    const showXLProjectOptions = selectedSubType === 5
    const isEdit = !!currentProject

    const isValidXLProject =
      formValues && (formValues.create_principles || formValues.create_draft)

    const hideSaveButton = () => {
      if (!formValues) {
        return true
      }
      if (formValues.name && formValues.user && formValues.subtype) {
        if (selectedSubType === 5) {
          return !isValidXLProject
        }
        return false
      }
      return true
    }

    const hideSave = hideSaveButton()

    return (
      <Dialog
        id="new-project-form-modal"
        aria-labelledby="new-project-form-modal-title"
        aria-describedby="new-project-form-modal-content"
        className="form-modal project-edit"
        isOpen
        close={this.handleClose}
        closeButtonLabelText={t('common.close')}
        boxShadow
        theme={{ '--overlay-color': 'rgba(0, 0, 0, 0.4)' }}
      >
        <Dialog.Header
          id="new-project-form-modal-title"
          title={isEdit ? t('project-base.modify') : t('project-base.add')}
        />
        <Dialog.Content id="new-project-form-modal-content">
          <form className="ui form" onSubmit={event => event.preventDefault()}>
            <section className="fields equal width">
              {this.getFormField({
                className: 'ui fluid input',
                field: {
                  name: TYPE,
                  label: t('project-base.labels.project-type'),
                  disabled: false,
                  type: 'set',
                  // Add only option.
                  choices: [
                    {
                      label: t('project-base.project-type-default'),
                      value: PROJECT_TYPE_DEFAULT
                    }
                  ],
                  editable: false,
                  multiple: false
                }
              })}
            </section>
            <section className="fields equal width">
              {this.getFormField({
                field: {
                  id : "new_project_" + PROJECT_NAME,
                  name: PROJECT_NAME,
                  label: t('project-base.labels.name'),
                  type: 'text',
                  editable: isEditable
                },
                hideLabel: true
              })}
              {this.getFormField({
                className: 'ui fluid input user-selection',
                field: {
                  name: USER,
                  label: t('project-base.labels.responsible'),
                  type: 'search-select',
                  choices: this.formatUsers(),
                  editable: isEditable,
                  help_text: t('project-base.responsible-help')
                }
              })}
            </section>
            {this.getFormField({
              field: {
                name: PUBLIC,
                label: t('project-base.labels.is-visible'),
                type: 'boolean',
                editable: isEditable,
                as: "fieldset",
                id : "new_project_" + PUBLIC
              },
              double: true
            })}
            {formValues?.public && !initialValues?.public && (
              <div className="warning-box">
                {t('project-base.warning-visibility-change')}
              </div>
            )}
            <div className="subtype-input-container">
              {this.getFormField({
                field: {
                  name: SUB_TYPE,
                  id : "new_project_" + SUB_TYPE,
                  label: t('project-base.labels.process-size'),
                  type: 'radio',
                  editable: isEditable,
                  options: [
                    { value: 1, label: 'XS' },
                    { value: 2, label: 'S' },
                    { value: 3, label: 'M' },
                    { value: 4, label: 'L' },
                    { value: 5, label: 'XL' }
                  ],
                  as: "fieldset"
                }
              })}
            </div>
            {formValues?.subtype && initialValues?.subtype && formValues.subtype !== initialValues.subtype && (
                <div className="warning-box">
                  {t('project-base.warning-process-change')}
                </div>
              )}
            {showXLProjectOptions && (
              <fieldset className="xl-project-options">
                <legend className="xl-project-options-legend">{t('project-base.choose-title')}</legend>
                {this.getFormField({
                  field: {
                    name: CREATE_PRINCIPLES,
                    label: t('project-base.labels.principles'),
                    type: 'hds-toggle',
                    id: "new_project_" + CREATE_PRINCIPLES,
                    editable: isEditable
                  }
                })}
                {this.getFormField({
                  field: {
                    name: CREATE_DRAFT,
                    label: t('project-base.labels.draft'),
                    type: 'hds-toggle',
                    id: "new_project_" + CREATE_DRAFT,
                    editable: isEditable
                  }
                })}
              </fieldset>
            )}
          </form>
        </Dialog.Content>
        <Dialog.ActionButtons className="new-project-form-modal-actions">
          <div className="form-buttons">
            <Button variant="secondary" disabled={loading} onClick={this.handleClose}>
              {t('project.cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={loading || hideSave || !isEditable}
              loadingText={isEdit ? t('project.save') : t('project.create-project')}
              isLoading={loading}
              type="submit"
              onClick={this.handleSubmit}
            >
              {isEdit ? t('project.save') : t('project.create-project')}
            </Button>
          </div>
        </Dialog.ActionButtons>
      </Dialog>
    )
  }
}

NewProjectFormModal.propTypes = {
  modalOpen: PropTypes.bool.isRequired,
  handleClose: PropTypes.func.isRequired,
  initialize: PropTypes.func.isRequired,
  currentProject: PropTypes.object,
  users: PropTypes.array,
  projectSubtypes: PropTypes.array,
  handleSubmit: PropTypes.func.isRequired,
  reset: PropTypes.func,
  selectedSubType: PropTypes.number,
  formSubmitErrors: PropTypes.object,
  formValues: PropTypes.object,
  t: PropTypes.func.isRequired,
  isEditable: PropTypes.bool.isRequired,
  submitting: PropTypes.bool,
  submitSucceeded: PropTypes.bool,
  submitFailed: PropTypes.bool,
  initialValues: PropTypes.object
}

const mapStateToProps = state => ({
  selectedSubType: newProjectSubtypeSelector(state),
  formSubmitErrors: getFormSubmitErrors(NEW_PROJECT_FORM)(state),
  formValues: getFormValues(NEW_PROJECT_FORM)(state)
})

const decoratedForm = reduxForm({
  form: NEW_PROJECT_FORM,
  initialValues: { public: true }
})(NewProjectFormModal)

export default connect(mapStateToProps, null)(withTranslation()(decoratedForm))
