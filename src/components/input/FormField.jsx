import React, {useCallback,useState} from 'react'
import CustomField from './CustomField.jsx'
import Matrix from './Matrix'
import Info from './Info.jsx'
import { FieldState } from './FieldState.jsx'
import projectUtils from '../../utils/projectUtils'
import inputUtils from '../../utils/inputUtils'
import { showField } from '../../utils/projectVisibilityUtils'
import { EDIT_PROJECT_TIMETABLE_FORM, EDIT_PROJECT_FORM } from '../../constants'
import InputLockedMessage from './InputLockedMessage.jsx'
import { useSelector } from 'react-redux'
import { withTranslation } from 'react-i18next'
import { isArray } from 'lodash'
import PropTypes from 'prop-types'
import './Input.scss'

const OneLineFields = new Set(['toggle', 'hds-toggle'])

const FormField = ({
  field,
  attributeData,
  checking,
  updated,
  formValues,
  syncronousErrors,
  submitErrors,
  formName,
  isFloorCalculation,
  t,
  className,
  handleSave,
  handleLockField,
  handleUnlockField,
  unlockAllFields,
  highlightedTag,
  highlightStyle,
  highlightedInFieldset,
  insideFieldset,
  disabled,
  lautakuntaInPast,
  isDeadlineLocked,
  tooltip,
  deadlines,
  isProjectTimetableEdit,
  rollingInfo,
  isCurrentPhase,
  selectedPhase,
  phaseIsClosed,
  hasEditRights,
  isTabActive,
  disabledDates,
  lomapaivat,
  dateTypes,
  deadlineSection,
  groupName,
  visGroups,
  visItems,
  deadlineSections,
  confirmedValue,
  sectionAttributes,
  allowedToEdit,
  timetable_editable,
  isAdmin,
  ...rest
}) => {
  const [lockStatus, setLockStatus] = useState({})
  const savingField = useSelector(state => state.project.savingField)
  const testingConnection = useSelector(state => state.project.testingConnection)
  const loggedInUser = useSelector(state => state.user?.myUser)
  const handleBlurSave = useCallback(() => {
    if (typeof handleSave === 'function') {
      handleSave(field.name)
    }
  }, [field.name, handleSave]);
  const lockField = (lockStyle,owner,identifier) => {
    let fieldName = identifier;
    let fieldSetId = "";
    if(lockStyle?.lockData?.attribute_lock?.fieldset_attribute_identifier){
      fieldName = lockStyle.lockData.attribute_lock.fieldset_attribute_identifier;
      fieldSetId = lockStyle.lockData.attribute_lock.field_identifier;
    }
    const status = {
      lockStyle: lockStyle,
      owner: owner,
      identifier:fieldName,
      fieldIdentifier:fieldSetId
    }
    setLockStatus(status)
  }

  const renderField = (newProps) => {
    let newField = field
    let rollingInfoText = "Tieto siirtyy vaiheiden välillä ja sitä voi täydentää"
    let nonEditable = false
    if(newField?.autofill_readonly || newField.display === 'readonly_checkbox'){
      rollingInfoText = "Tieto on automaattisesti muodostettu"
      nonEditable = true
    }

    if (newProps) {
      newField = newProps
    }
    if (newField.type === 'matrix') {
      return (
        <Matrix
          field={newField}
          isFloorCalculation={isFloorCalculation}
            attributeData={attributeData}
            formValues={formValues}
            formName={formName}
            insideFieldset={insideFieldset}
            hasEditRights={hasEditRights}
          />
        )
    }
    return (
      <CustomField
        {...rest}
        disabled={newField.disabled === undefined ? disabled : newField.disabled}
        lautakuntaInPast={lautakuntaInPast}
        isDeadlineLocked={isDeadlineLocked}
        tooltip={tooltip}
        field={newField}
        attributeData={attributeData}
        className={className}
        fieldset={newField.type === 'fieldset'}
        formName={formName}
        formValues={formValues}
        handleBlurSave={handleBlurSave}
        handleLockField={handleLockField}
        handleUnlockField={handleUnlockField}
        syncronousErrors={syncronousErrors}
        lockField={lockField}
        lockStatus={lockStatus}
        unlockAllFields={unlockAllFields}
        insideFieldset={insideFieldset}
        deadlines={deadlines}
        isProjectTimetableEdit={isProjectTimetableEdit}
        rollingInfo={rollingInfo}
        modifyText={t('project.modify')}
        rollingInfoText={rollingInfoText}
        nonEditable={nonEditable}
        isCurrentPhase={isCurrentPhase}
        selectedPhase={selectedPhase}
        phaseIsClosed={phaseIsClosed}
        isTabActive={isTabActive}
        disabledDates={disabledDates}
        lomapaivat={lomapaivat}
        dateTypes={dateTypes}
        deadlineSection={deadlineSection}
        groupName={groupName}
        visGroups={visGroups}
        visItems={visItems}
        deadlineSections={deadlineSections}
        confirmedValue={confirmedValue}
        sectionAttributes={sectionAttributes}
        allowedToEdit={allowedToEdit}
        isAdmin={isAdmin}
        timetable_editable={timetable_editable}
        highlightedInFieldset={highlightedInFieldset}
        highlightedTag={highlightedTag}
        checking={checking}
      />
    )
  }

  const required =
    checking && projectUtils.isFieldMissing(field.name, field.required, attributeData)

  const isOneLineField = OneLineFields.has(field.type)

  const isReadOnly =
    field && (field.autofill_readonly || field.display === 'readonly_checkbox')

  const isCheckBox =
    field && (field.display === 'checkbox' || field.display === 'readonly_checkbox')

  const isDeadlineInfo = field?.display === 'readonly' && field?.type !== 'choice'

  const syncError = syncronousErrors?.[field.name]

  let submitErrorText = ''
  if (submitErrors?.[field.name]) {
    const submitErrorObject = submitErrors[field.name]

    if (isArray(submitErrorObject)) {
      submitErrorObject.forEach(
        errorText => {
          // Errors in fieldsets sometimes return as objects within an object...
          if (Object.getPrototypeOf(errorText) === Object.prototype) {
            for (let key in errorText) {
              submitErrorText += Object.values(errorText[key]).join('')
            }
          } else {
            submitErrorText += submitErrorText + errorText
          }
        }
      )
    }
  }

  const error = submitErrorText || syncError

  const renderCheckBox = () => {
    const newProps = {
      ...field,
      type: 'checkbox'
    }
    return (
      <div className={`checkbox-container ${showError ? 'error' : ''}`}>
        <label>
          <span className="checkbox">{renderField(newProps)}</span>
        </label>
      </div>
    )
  }

  const renderDeadlineInfoField = () => {
    const newProps = {
      ...field,
      type: 'readonly'
    }

    return renderField(newProps)
  }

  const renderNormalField = () => {
    const timetableBoolean = isProjectTimetableEdit && field.type === "boolean"
    const isFieldset = field.type === 'fieldset'
    const showLockMessage = lockStatus.lockStyle && !lockStatus.owner && lockStatus.identifier === field.name && !isFieldset
    let title = (field.character_limit
      ? `${field.label}  (${t('project.char-limit', { amount: field.character_limit })})`
      : field.label)

    if (field.required || (isFieldset && projectUtils.isFieldSetRequired(field?.fieldset_attributes))) {
      title += ' *'
    }

    const assistiveText = field.assistive_text

    // TEMPORARY WORKAROUND:
    // The field 'tarkasta_lautakunta_periaatteet_fieldset' is hidden due to current system limitations.
    // This should be removed once the system is updated to match the requirements specified in Excel.
    // Remove this check when the field logic is fixed and works as intended.
    // See: KAAV-3496
    if (
      field.name === 'tarkasta_lautakunta_periaatteet_fieldset' ||
      field.name === 'tarkasta_lautakunta_luonnos_fieldset' ||
      field.name === 'tarkasta_lautakunta_ehdotus_fieldset' ||
      field.name === 'tarkasta_lautakunta_tarkistettu_ehdotus_fieldset'
    ) {
      return null;
    }

    const LabelContainerAs = field.as === 'fieldset' ? 'legend' : 'div';
    const LabelAs = field.as === 'fieldset' ? 'div' : 'label'
    const FieldContainer = field.as || 'div'
    const STATEFUL_FIELD_TYPES = ['short_text', 'rich_text','rich_text_short', 'fieldset']
    const showFieldState = field.editable && formName == EDIT_PROJECT_FORM;
    const showStateDropdown = showFieldState && STATEFUL_FIELD_TYPES.includes(field.type)

    const isResponsible = formValues?.vastuuhenkilo_nimi && formValues?.vastuuhenkilo_nimi === loggedInUser?.id
    return (
      <FieldContainer
        id={field.name}
        className={`form-field input-container ${isOneLineField ? 'small-margin' : ''} ${
          showError ? 'error' : ''} ${highlightStyle}`}
      >
        {showFieldState && (
          <FieldState
            t={t}
            attributeIdentifier={field.name}
            fieldRole={field.field_roles}
            fieldSubrole={field.field_subroles}
            isResponsible={isResponsible}
            showStateDropdown={showStateDropdown}
          />
        )}
        {highlightStyle === "yellow" ? <div className={highlightStyle + " highlight-flag"}>{highlightedTag}</div> : ''}
        {!isOneLineField && !timetableBoolean && (
          <LabelContainerAs className='input-header-container'>
            <div className="input-header">
              <LabelAs
                as={field.as === "fieldset" ? "div" : "label"}
                htmlFor={field.as === "fieldset" ? undefined : field.name}
                className={`input-title${required ? ' highlight' : ''} ${field.type === "info_fieldset" ? ' hide' : ''}`}
              >
                {title}
                { showLockMessage &&
                  <InputLockedMessage t={t} lockStatus={lockStatus} />
                }
              </LabelAs>
            </div>
            <div className="input-header-icons">
            {!isReadOnly && (
              <>
                {inputUtils.renderUpdatedFieldInfo({ savingField, fieldName: field.name, updated, t, testingConnection })}
                {inputUtils.renderTimeContainer({ updated, t })}
              </>
            )}
            {field.help_text && (
              <Info content={field.help_text} link={field.help_link} linked={field.linked_fields} help_img_link={field.help_img_link} />
            )}
          </div>
        </LabelContainerAs>
        )}
        {renderField(null)}
        {showError && !shouldHideError && <div className="error-text">{showError}</div>}
        {assistiveText && <div className='assistive-text'>{assistiveText}.</div>}
      </FieldContainer>
    )
  }
  const renderComponent = () => {
    // Only for project timetable modal
    if (isCheckBox && formName === EDIT_PROJECT_TIMETABLE_FORM) {
      return renderCheckBox()
    }

    // Only for project timetable modal
    if (field.type === 'checkbox-onhold') {
      return renderOnHoldCheckbox()
    }
    // Only for project timetable modal
    if (isDeadlineInfo && formName === EDIT_PROJECT_TIMETABLE_FORM) {
      return renderDeadlineInfoField()
    }
    return renderNormalField()
  }

  /* Two ways to bring errors to FormField component:
   * 1) the missing attribute data of required fields is checked automatically.
   * 2) error text can be given directly to the component as props.
   * Redux form gives error information to the Field component, but that's further down the line, and we need that information
   * here to modify the input header accordingly. */

  const showError = required ? t('project.required-field') : error
  
  // NetworkErrorState handles all error display for CustomInput and RichTextEditor fields
  // Always hide FormField's error-text for these types to prevent duplicate messages
  const usesNetworkErrorState = ['short_string', 'long_string', 'number', 'richtext-editor'].includes(field.type)
  const shouldHideError = usesNetworkErrorState
  if (!showField(field, formValues) || field.display === 'hidden') {
    return null
  } else {
    return renderComponent()
  }
}

FormField.propTypes = {
  disabled: PropTypes.bool,
  field: PropTypes.object,
  updated: PropTypes.shape({
    timestamp: PropTypes.string,
    user_name: PropTypes.string
  }),
  deadlines:PropTypes.array,
  isProjectTimetableEdit:PropTypes.bool,
  rollingInfo:PropTypes.bool,
  isCurrentPhase:PropTypes.bool,
  selectedPhase: PropTypes.number,
  phaseIsClosed: PropTypes.bool,
  isTabActive: PropTypes.bool,
  disabledDates: PropTypes.array,
  lomapaivat: PropTypes.array,
  dateTypes: PropTypes.object,
  deadlineSection: PropTypes.object,
  groupName: PropTypes.string,
  visGroups: PropTypes.array,
  visItems: PropTypes.array,
  deadlineSections: PropTypes.array,
  confirmedValue: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number,
    PropTypes.bool,
  ]),
  sectionAttributes: PropTypes.array,
  attributeData: PropTypes.object,
  checking: PropTypes.bool,
  formValues: PropTypes.object,
  syncronousErrors: PropTypes.object,
  submitErrors: PropTypes.object,
  formName: PropTypes.string,
  isFloorCalculation: PropTypes.bool,
  t: PropTypes.func,
  className: PropTypes.string,
  handleSave: PropTypes.func,
  handleLockField: PropTypes.func,
  handleUnlockField: PropTypes.func,
  unlockAllFields: PropTypes.func,
  highlightedTag: PropTypes.string,
  highlightStyle: PropTypes.string,
  highlightedInFieldset: PropTypes.string,
  insideFieldset: PropTypes.bool,
  lautakuntaInPast: PropTypes.bool,
  isDeadlineLocked: PropTypes.bool,
  tooltip: PropTypes.string,
  hasEditRights: PropTypes.bool,
  isAdmin: PropTypes.bool,
  timetable_editable: PropTypes.bool,
  allowedToEdit: PropTypes.bool,
}

export default withTranslation()(FormField)
