import React, { Component } from 'react'
import { connect } from 'react-redux'
import { getFormSyncErrors, getFormSubmitErrors, getFormValues, reset } from 'redux-form'
import { LoadingSpinner, Notification, IconCross } from 'hds-react'
import {
  unlockProjectField,
  lockProjectField,
  saveProject,
  saveProjectFloorArea,
  saveProjectTimetable,
  changeProjectPhase,
  projectSetChecking,
  saveProjectBase,
  initializeProject,
  saveProjectBasePayload,
  unlockAllFields,
  resetFloorAreaSave,
  resetTimetableSave,
  showTimetable,
  showFloorArea,
  fetchDisabledDatesStart,
  resetAttributeData,
  fetchProjectAttributeStates
} from '../../actions/projectActions'
import { fetchSchemas, clearSchemas } from '../../actions/schemaActions'
import { fetchDocuments } from '../../actions/documentActions'
import {
  savingSelector,
  changingPhaseSelector,
  validatingSelector,
  hasErrorsSelector,
  checkingSelector,
  currentProjectSelector,
  showFloorAreaSelector,
  showTimetableSelector,
  selectDisabledDates
} from '../../selectors/projectSelector'
import {
  documentsSelector
} from '../../selectors/documentSelector'
import { schemaSelector } from '../../selectors/schemaSelector'
import EditForm from './EditForm.jsx'
import QuickNav from './quickNav/QuickNav.jsx'
import EditFloorAreaFormModal from '../project/EditFloorAreaFormModal'
import { EDIT_PROJECT_FORM } from '../../constants'
import _ from 'lodash'
import EditProjectTimetableModal from '../project/EditProjectTimetableModal'
import ProjectTimeline from '../ProjectTimeline/ProjectTimeline'
import { usersSelector } from '../../selectors/userSelector'
import { userIdSelector } from '../../selectors/authSelector'
import { editProjectTimetableFormSelector } from '../../selectors/formSelector'
import { withRouter } from 'react-router-dom'
import projectUtils from '../../utils/projectUtils'
import InfoComponent from '../common/InfoComponent.jsx'
import { withTranslation } from 'react-i18next'
import authUtils from '../../utils/authUtils'
import schemaUtils from '../../utils/schemaUtils'
import FormFilter from './FormFilter.jsx'
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.min.css';
import PropTypes from 'prop-types'
import './ProjectEdit.scss'
import useToastKeyboardNav from '../../hooks/useToastKeyboardNav'

class ProjectEditPage extends Component {
  state = {
    highlightGroup: '',
    refs: [],
    formInitialized: false,
    sectionIndex:0,
    phaseTitle:0,
    filterFieldsArray: [],
    highlightedTag: "",
    showSection:true,
    fields:[],
    errorFields:[],
    documentIndex:null,
    urlField:null
  }

  headings = []
  constructor(props) {
    super(props)
    const { project } = this.props
    this.props.fetchSchemas(project.id, project.subtype)
    this.errorField = React.createRef();
  }

  shouldComponentUpdate(prevProps, prevState) {
    return !(_.isEqual(prevProps, this.props) && _.isEqual(prevState, this.state));
  }

  componentDidUpdate(prevProps, prevState) {
    if (
      (prevProps.showFloorAreaForm && !this.props.showFloorAreaForm) ||
      (prevProps.showTimetableForm?.showTimetable && !this.props.showTimetableForm?.showTimetable)
    ) {
      document.getElementById("editNavSelect-toggle-button")?.focus();
    }

    if ((prevProps.location.search !== this.props.location.search ) || (prevState.urlField !== this.state.urlField) && this.state.urlField) {
      this.scroll();
    }
    this.headings = this.createHeadings()
    if(prevState.errorFields !== this.state.errorFields){
      if(this.state.errorFields.length > 0){
        this.errorField.current?.focus();
      }
    }
    if(prevProps.changingPhase === true && this.props.changingPhase === false){
      //get updated project data when moving to next phase
      globalThis.location.reload(true);
    }
    if(prevProps.schema !== this.props.schema){
      this.onSchemaChange(this.props.schema)
    }
    if(prevProps.formValues !== this.props.formValues &&
      prevProps.formValues?.projektin_kaynnistys_pvm !== this.props.formValues?.projektin_kaynnistys_pvm
    ){
      // Only fetch disabled dates if not already loaded (large response)
      if (!this.props.disabledDates || Object.keys(this.props.disabledDates).length === 0) {
        this.fetchDisabledDates(this.props.formValues?.projektin_kaynnistys_pvm)
      }
    }
  }
  componentDidMount() {
    document.title = "Kaavapino - " + this.props.project.name;
    this.props.fetchProjectAttributeStates(this.props.project.id)
    this.props.switchDisplayedPhase(this.props.currentProject.phase)
    localStorage.removeItem("changedValues")
    window.addEventListener('resize', this.handleResize)

    if (window.innerWidth < 720) {
      this.setState(prevState => ({
        ...prevState,
        isMobile: true
      }))
    }

    this.scroll()

    const search = this.props.location.search
    const params = new URLSearchParams(search)

    const viewParameter = params.get('view')

    if (viewParameter === 'deadlines') {
      this.props.showTimetable(true,"","",{})
      this.setState(prevState => ({ ...prevState }))
      this.props.history.replace({ ...this.props.location, search: '' })
    }
    if (viewParameter === 'floorarea') {
      this.props.showFloorArea(true)
      this.setState(prevState => ({ ...prevState }))
      this.props.history.replace({ ...this.props.location, search: '' })
    }
    this.props.fetchDocuments(this.props.project.id)
  }

  componentWillUnmount() {
    this.unlockFields()
    this.props.clearSchemas()
    window.removeEventListener('resize', this.handleResize)
    if (document.title === "Kaavapino - " + this.props.project.name) {
      document.title = "Kaavapino";
    }
  }

  onSchemaChange = (newSchema) => {
    if (!newSchema?.phases) {
      return
    }
    const currentSchemaIndex = newSchema.phases.findIndex(
      s => s.id === schemaUtils.getSelectedPhase(this.props.location.search,this.props.selectedPhase)
    )
    const currentSchema = newSchema.phases[currentSchemaIndex]
    const field = schemaUtils.getDocumentUrlField(this.props.location.search)
    const section = schemaUtils.getDocumentUrlSection(this.props.location.search)
    //Get number of fields for filter component
    if(currentSchema?.sections){
      this.setState({fields:currentSchema.sections})
      if(field && section){
        const index = currentSchema.sections.findIndex(sect => sect.title === section);
        this.setState({documentIndex:index, urlField:field})
      }
    }
  }

  scroll() {
    const search = this.props.location.search
    const params = new URLSearchParams(search)
    const param = params.get('attribute')
    if (param) {
      this.waitForElm(param).then(element => {
        element.scrollIntoView({behavior: "smooth", block: "center", inline: "center"})
        this.props.history.replace({ ...this.props.location, search: '' })
      })

    }
    else if(this.state.urlField){
      this.waitForElm(this.state.urlField).then(urlElement => {
        urlElement.scrollIntoView({behavior: "smooth",   block: "center", inline: "center"});
        this.setState({urlField:null})
      })
    }
  }

  fetchDisabledDates = (startDate) => {
    const endDateObj = new Date(startDate);
    endDateObj.setFullYear(endDateObj.getFullYear() + 20);
    const newEndDate = endDateObj.toISOString().split('T')[0];

    this.props.fetchDisabledDatesStart(startDate, newEndDate);
  }

  changePhase = () => {
    const { schema, selectedPhase } = this.props
    const currentSchemaIndex = schema.phases.findIndex(s => s.id === selectedPhase)
    if (currentSchemaIndex + 1 < schema.phases.length) {
      this.props.changeProjectPhase(schema.phases[currentSchemaIndex + 1].id)
    } else {
      // do something with last phase
    }
  }

  handleSave = (fieldName) => {
    const projectName = this.props.currentProject.name;
    this.props.saveProject(false, false, null, null, fieldName)
    this.props.unlockAllFields(projectName)
  }

  handleAutoSave = (fieldName) => {
    if (this.props.showEditFloorAreaForm || this.props.showEditProjectTimetableForm) {
      return
    }
    if(this.props.syncErrors && !_.isEmpty(this.props.syncErrors)) {
      // Don't set error state - validation errors are already displayed inline
      return
    }
    this.props.saveProject(false, false, null, null, fieldName)
  }

  unlockFields = () => {
    const projectName = this.props.currentProject.name;
    this.props.unlockAllFields(projectName)
  }

  handleLockField = (inputname) => {
    const projectName = this.props.currentProject.name;
    this.props.lockProjectField(projectName,inputname)
  }

  handleUnlockField = (inputname) => {
    const projectName = this.props.currentProject.name;
    this.props.unlockProjectField(projectName,inputname)
  }

  handleTimetableClose = () => {
    //Close timetable and reset data to initial
    this.props.showTimetable(false,"","",{})
    this.props.resetTimetableSave()
    const originalValues = this.props.formSelector
    this.props.reset("editProjectTimetableForm");
    this.props.resetAttributeData(originalValues.initial);
  }

  handleTimetableSave = () => {
    const { project, saveProjectTimetable } = this.props
    saveProjectTimetable()
    initializeProject(project.id)
  }

  setSelectedRole = role => {
    switch (role) {
      case 0:
        this.setState({ highlightGroup: 'hightlight-pääkäyttäjä' })
        break
      case 1:
        this.setState({ highlightGroup: 'hightlight-asiantuntija' })
        break
      default:
        this.setState({ highlightGroup: '' })
    }
  }
  setRef = ref => {
    this.setState(prevState => ({
      ...prevState,
      refs: [...prevState.refs, ref]
    }))
  }

  setFormInitialized = value => {
    this.setState(prevState => ({
      ...prevState,
      formInitialized: value
    }))
  }
  createHeadings = () => {
    const { schema } = this.props
    const allPhases = schema?.phases

    const newPhases = []

    allPhases?.forEach(phase => {
      const sections = []
      phase.sections.forEach(section => {
        sections.push({ title: section.title, fields: section.fields })
      })

      let phaseText
      if(this.props.currentProject?.phase === phase?.id && !this.props.currentProject?.archived){
        phaseText = "Vaihe käynnissä"
      }
      else if(this.props.currentProject?.phase < phase?.id){
        phaseText = "Vaihe aloittamatta"
      }
      else if(this.props.currentProject?.phase > phase?.id || this.props.currentProject?.archived){
        phaseText = "Vaihe suoritettu"
      }
      else{
        phaseText = ""
      }

      const newPhase = {
        id: phase.id,
        title: phase.title,
        color: phase.color,
        color_code: phase.color_code,
        list_prefix: phase.list_prefix,
        status:phaseText,
        sections: sections
      }

      newPhases.push(newPhase)
    })
    return newPhases
  }

  hasMissingFields = (action) => {
    const {
      project: { attribute_data },
      currentProject,
      schema
    } = this.props
    return projectUtils.hasMissingFields(attribute_data, currentProject, schema, action)
  }
  //choose the screen size
  handleResize = () => {
    if (window.innerWidth < 720) {
      this.setState(prevState => ({
        ...prevState,
        isMobile: true
      }))
    } else {
      this.setState(prevState => ({
        ...prevState,
        isMobile: false
      }))
    }
  }

  showTimelineModal = show => {
    const isExpert = authUtils.isExpert(this.props.currentUserId, this.props.users)

    if (isExpert) {
      this.props.showTimetable(show,"","",{})
    }
  }

  showSections = (show) => {
    this.setState({showSection: show})
    if(!show){
      this.setState({errorFields:[]})
    }
    this.unlockFields()
  }

  filterFields = (fields) => {
    this.setState({ filterFieldsArray: fields })
  }

  handleErrorFieldClick = (groupTitle, error) => {
    if (groupTitle === 'Aikataulun muokkausnäkymä') {
      this.showTimelineErrorField(error)
    } else {
      this.showErrorField(error.errorSection, error.fieldAnchorKey);
    }
  }

  renderErrorNotifications = () => {
    const { errorFields } = this.state
    if(!errorFields || errorFields.length === 0){
      return ''
    }

    const grouped = errorFields.reduce((acc,err) => {
      const group = err.title || 'Muut';
      acc[group] = acc[group] || [];
      acc[group].push(err);
      return acc;
    }, {})
    return (
      <div ref={this.errorField} className='required-fields-container'>
        <Notification id='required-fields-notification' label='Lomakkeelta puuttuu pakollisia tietoja' type="error" style={{marginTop: 'var(--spacing-s)'}}>
          {Object.entries(grouped).map(([groupTitle, errors]) => (
            <div key={groupTitle} className='error-group'>
              <div className='error-group-header'>{groupTitle}</div>
              <ul>
                {errors.map((error,index) => (
                  <li key={error.errorSection + error.errorField}>
                    Virhe {index + 1}: {' '}
                    <button
                      className="required-fields-notification-link"
                      onClick={() => this.handleErrorFieldClick(groupTitle, error)}
                    >{error.errorSection} - {error.errorField}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Notification>
      </div>
    )
  }

  isHighlightedTag = (tag) => {
    this.setState({highlightedTag:tag})
  }

  changeSection = (index,title,fields) => {
    this.setState({ sectionIndex: index, phaseTitle:title, fields:fields })
    if(this.props.getCurrentSection !== undefined){
      this.props.getCurrentSection(index)
    }
    this.unlockFields()
  }

  handleFloorAreaClose = () => {
    this.props.showFloorArea(false)
    this.props.resetFloorAreaSave()
  }

  getReqFieldsSuccessText = (currentPhaseTitle) => {
    if (this.props.project.user !== this.props.currentUserId){
      return this.props.t('messages.required-fields-filled-text-generic')
    }

    switch(currentPhaseTitle){
      case 'Käynnistys':
        return this.props.t('messages.starting-phase-required-fields-filled-text')
      case 'Periaatteet':
      case 'OAS':
      case 'Luonnos':
      case 'Ehdotus':
      case 'Tarkistettu ehdotus':
        return this.props.t('messages.middle-phase-required-fields-filled-text')
      case 'Hyväksyminen':
      case 'Voimaantulo':
        return this.props.t('messages.required-fields-filled-text-generic')
    }
    return this.props.t('messages.required-fields-filled-text-generic')
  }

  checkRequiredFields = (documentsDownloaded,origin) => {

    this.props.projectSetChecking(this.props.checking)
    const {
      project: { attribute_data,phase },
      schema,
      t
    } = this.props

    const currentSchemaIndex = schema.phases.findIndex(s => s.id === schemaUtils.getSelectedPhase(this.props.location.search,this.props.selectedPhase))
    const currentSchema = schema.phases[currentSchemaIndex]
    const currentDeadlineSchema = schema.deadline_sections[currentSchemaIndex]
    const closephase = origin === "closephase"
    const errorFields = projectUtils.getErrorFields(false,attribute_data,currentSchema,phase,origin,currentDeadlineSchema,closephase)
    this.setState({errorFields:errorFields})
    if(errorFields?.length === 0 && !documentsDownloaded){
    //show toastr message
    toast.error(
      ({ closeToast }) => (
        <ReqToastElements
          header={t('messages.required-documents-header')}
          text={t('messages.required-documents-text')}
          triggerId={'quicknav-end-phase-button'}
          closeButtonId={'errorsToastrClose'}
          closeToast={closeToast}
        />
      ), {
      toastId:"errorsToastr",
      position: "top-right",
      autoClose: false,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: false,
      draggable: false,
      progress: undefined,
      theme: "light"
      });
    }
    else if(errorFields?.length === 0 && documentsDownloaded && origin === "checkphase"){
      toast.success(
        ({ closeToast }) => (
          <ReqToastElements
            header={t('messages.required-fields-filled-header')}
            text={this.getReqFieldsSuccessText(currentSchema.title)}
            triggerId={'quicknav-check-button'}
            closeButtonId={'noErrorsToastrClose'}
            closeToast={closeToast}
          />
        ), {
        toastId:"noErrorsToastr",
        position: "top-right",
        autoClose: false,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        draggable: false,
        progress: undefined,
        theme: "light",
        });
    }
    return errorFields
  }

  checkTarget = (target) => {
    let focusedTarget
    if (target.querySelector('.rich-text-editor-wrapper')) {
      focusedTarget = target.querySelector("p")
      focusedTarget.tabIndex = 0
    }
    else if (target.querySelector('input')) {
      focusedTarget = target.querySelector("input")
      if(focusedTarget.type === "file"){
        focusedTarget = target.querySelector(".upload-button")
      }
    }
    else if (target.querySelector('.selection')) {
      focusedTarget = target.querySelector(".selection button")
    }
    else if (target.querySelector('button')) {
      focusedTarget = target.querySelector("button")
    }
    return focusedTarget
  }

  showErrorField = (section,anchor) => {
    let activeSection = document.getElementsByClassName("active")[0];
    let container
    let target
    let focusedTarget
    let openSection
    if(activeSection?.textContent === "section"){
      container = document.getElementById(anchor)
      target = container.closest(".input-container")
      focusedTarget = this.checkTarget(target)
      focusedTarget?.focus();
    }
    else{
      openSection = document.getElementById(section)
      openSection?.click();
      this.waitForElm(anchor).then(() => {
        container = document.getElementById(anchor)
        target = container.closest(".input-container")
        focusedTarget = this.checkTarget(target)
        focusedTarget?.focus();
      });
    }
  }

  showTimelineErrorField = (error) => {
    const currentPhaseId = this.props.currentProject?.phase;
    let matchedDeadline = (this.props.currentProject?.deadlines || []).find(d => d?.deadline?.phase_id === currentPhaseId);
    //Extract suffix from error.fieldAnchorKey if there is one to variable
    const fieldSuffix = (error.fieldAnchorKey?.match(/(_\d+)$/) || [])[0] || '';
    // Extract 'esillaolo/nahtavillaolo' from fieldAnchorKey
    const nahtavillaoresilla = matchedDeadline?.deadline?.phase_name === "Ehdotus" ? 'nahtavillaolokerta' : 'esillaolokerta';
    //Voimaantulo and Hyväksyminen phases are bit different and need own extra check
    const specialPhases = {"Hyväksyminen": "hyvaksyminen_1", "Voimaantulo": "voimaantulo_1"}[matchedDeadline?.deadline?.phase_name] || false;
    const esillaoloOrLautakunta = error.fieldAnchorKey?.includes('esillaolo') ? nahtavillaoresilla : specialPhases || 'lautakuntakerta';
    const anchorKeyWithSuffix = esillaoloOrLautakunta + fieldSuffix;
    //Special case for Voimaantulo phase where some of 4 fields needs to be filled and are not marked required on Excel level
    const subGroup = error?.errorSection === "Voimaantulo" && error?.title === "Aikataulun muokkausnäkymä" ? "Lopputulos" : error?.attr?.attributesubgroup
    if(matchedDeadline?.deadline?.attribute?.includes("alkaa_pvm")){
      matchedDeadline = (this.props.currentProject?.deadlines || []).find(
        d => d?.deadline?.phase_id === currentPhaseId && d?.deadline?.deadlinegroup?.includes(anchorKeyWithSuffix)
      );
    }
    this.props.showTimetable(true, error.fieldAnchorKey, currentPhaseId, matchedDeadline?.deadline || {}, subGroup);
  }

  waitForElm = (selector) => {
    return new Promise(resolve => {
        if (document.getElementById(selector)) {
            return resolve(document.getElementById(selector));
        }
  
        const observer = new MutationObserver(() => {
            if (document.getElementById(selector)) {
                resolve(document.getElementById(selector));
                observer.disconnect();
            }
        });
  
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    });
  }
  
  render() {
    const {
      schema,
      selectedPhase,
      saveProjectFloorArea,
      project: { attribute_data, phase, id, geoserver_data },
      saving,
      changingPhase,
      switchDisplayedPhase,
      validating,
      hasErrors,
      syncErrors,
      saveProjectBase,
      currentProject,
      submitErrors,
      t,
      saveProjectBasePayload,
      currentPhases,
      users,
      currentUserId,
      documents,
      disabledDates
    } = this.props
    const { highlightGroup } = this.state

    if (!schema) {
      return <LoadingSpinner className="loader-icon" theme={{ '--spinner-color': '#0000BF' }} />
    }

    const currentSchemaIndex = schema.phases.findIndex(
      s => s.id === schemaUtils.getSelectedPhase(this.props.location.search,this.props.selectedPhase)
    )

    const currentSchema = schema.phases[currentSchemaIndex]
    const projectPhaseIndex = schema.phases.findIndex(s => s.id === phase)
    const formDisabled =
      (currentSchemaIndex !== 0 && currentSchemaIndex < projectPhaseIndex) ||
      currentProject.archived
    const notLastPhase = currentSchemaIndex + 1 < schema.phases.length

    if (currentSchemaIndex === -1) {
      return <LoadingSpinner className="loader-icon" theme={{ '--spinner-color': '#0000BF' }} />
    }

    let color
    let phaseText
    if(phase === currentSchema?.id && !this.props.currentProject?.archived){
      color = "#FFC61E"
      phaseText = "Vaihe käynnissä"
    }
    else if(phase < currentSchema?.id){
      color = "#0072C6"
      phaseText = "Vaihe aloittamatta"
    }
    else if(phase > currentSchema?.id || this.props.currentProject?.archived){
      color = "#008741"
      phaseText = "Vaihe suoritettu"
    }
    else{
      color = ""
      phaseText = ""
    }

    const title = currentSchema.sections[this.state.sectionIndex].title || ''
    const ingress = currentSchema.sections[this.state.sectionIndex].ingress || ''

    const isResponsible = authUtils.isResponsible(currentUserId, users)
    const isTheResponsiblePerson = authUtils.isThePersonResponsiple(currentUserId, users, attribute_data)
    const isAdmin = authUtils.isAdmin(currentUserId, users)
    const isExpert = authUtils.isExpert(currentUserId, users)
    return (
      <div className='project-page-container'>
        {!this.state.isMobile && (
          <section aria-label={t('project.timeline')}>
            <button
              type="button"
              className="timeline"
              onClick={() => this.showTimelineModal(true)}
            >
              <ProjectTimeline
                deadlines={currentProject.deadlines}
                projectView={true}
                onhold={currentProject.onhold}
                attribute_data={attribute_data}
              />
            </button>
          </section>
        )}
        {currentProject.phase_documents_creation_started === true &&
          currentProject.phase_documents_created === false && (
            <InfoComponent>
              {t('project.documents-created', {
                email:
                  currentProject?.attribute_data
                    ? currentProject.attribute_data.vastuuhenkilo_sahkoposti
                    : t('project.default-email')
              })}
            </InfoComponent>
          )}
        <FormFilter 
          schema={schema} 
          filterFields={this.filterFields} 
          isHighlightedTag={this.isHighlightedTag} 
          selectedPhase={selectedPhase}
          allfields={this.state.fields}
          currentlyHighlighted={this.state.highlightedTag}
          showSection={this.state.showSection}
        />
        {this.renderErrorNotifications()}
        <div aria-hidden="true" className="block-div"></div>
        <div className={`project-input-container ${highlightGroup}`}>
          <div className="project-input-left">
            <QuickNav
              changingPhase={changingPhase}
              currentPhases={currentPhases}
              handleSave={this.handleSave}
              handleCheck={this.checkRequiredFields}
              setChecking={this.props.projectSetChecking}
              saving={saving}
              switchDisplayedPhase={switchDisplayedPhase}
              validating={validating}
              hasMissingFields={this.hasMissingFields}
              syncronousErrors={syncErrors}
              saveProjectBase={saveProjectBase}
              currentProject={currentProject}
              setHighlightRole={this.setSelectedRole}
              hasErrors={hasErrors}
              changePhase={this.changePhase}
              isCurrentPhase={selectedPhase === phase}
              isLastPhase={phase === schema.phases[schema.phases.length - 1].id}
              formValues={this.props.formValues}
              notLastPhase={notLastPhase}
              phases={this.headings}
              saveProjectBasePayload={saveProjectBasePayload}
              isResponsible={isResponsible}
              isAdmin={isAdmin}
              phase={phase}
              changeSection={this.changeSection}
              filterFieldsArray={this.state.filterFieldsArray}
              highlightedTag={this.state.highlightedTag}
              phasePrefix={currentSchema.list_prefix}
              phaseTitle={currentSchema.title}
              phaseStatus={phaseText}
              phaseColor={color}
              showSections={this.showSections}
              documents={documents}
              currentSchema={currentSchema}
              documentIndex={this.state.documentIndex}
              locationSearch={this.props.location.search}
              isTheResponsiblePerson={isTheResponsiblePerson}
              showSection={this.state.showSection}
            />
          </div>
          <form id={`title-${title}`} className='project-input-right' aria-label={title}>
            {this.state?.showSection &&
            <div className='sticky-title'>
              <h2 id="edit-form-section-title" className='section-title'>
                {title}
              </h2>
              <div className='section-ingress'>
                {ingress}
              </div>
            </div>
            }
            <EditForm
              handleSave={this.handleAutoSave}
              handleLockField={this.handleLockField}
              handleUnlockField={this.handleUnlockField}
              sections={currentSchema.sections}
              attributeData={attribute_data}
              geoServerData={geoserver_data}
              saving={saving}
              initialValues={Object.assign(attribute_data,
                projectUtils.getMissingGeoData(attribute_data,geoserver_data))}
              phase={phase}
              selectedPhase={selectedPhase}
              isCurrentPhase={selectedPhase === phase}
              disabled={formDisabled}
              projectId={id}
              syncronousErrors={syncErrors}
              submitErrors={submitErrors}
              title={`${currentSchema.list_prefix}. ${currentSchema.title}`}
              isExpert={isExpert}
              isAdmin={isAdmin}
              isResponsible={isTheResponsiblePerson}
              setRef={this.setRef}
              setFormInitialized={this.setFormInitialized}
              unlockAllFields={this.unlockAllFields}
              phaseTitle={this.state.phaseTitle}
              filterFieldsArray={this.state.filterFieldsArray}
              highlightedTag={this.state.highlightedTag}
              sectionIndex={this.state.sectionIndex}
              showSection={this.state.showSection}
              deadlines={currentProject.deadlines}
              phaseIsClosed={formDisabled}
            />
            {this.props.showFloorAreaForm && (
              <EditFloorAreaFormModal
                attributeData={attribute_data}
                open
                saveProjectFloorArea={saveProjectFloorArea}
                handleClose={() => this.handleFloorAreaClose()}
                allowedToEdit={isTheResponsiblePerson}
              />
            )}
            {this.props.showTimetableForm?.showTimetable && (
              <EditProjectTimetableModal
                attributeData={attribute_data}
                open
                handleSubmit={() => this.handleTimetableSave()}
                handleClose={() => this.handleTimetableClose()}
                projectPhaseIndex={projectPhaseIndex}
                archived={currentProject.archived}
                isAdmin={isAdmin}
                allowedToEdit={isTheResponsiblePerson}
                disabledDates={disabledDates?.date_types?.disabled_dates?.dates}
                lomapaivat={disabledDates?.date_types?.lomapäivät?.dates}
                dateTypes={disabledDates?.date_types}
                showTimetableForm={this.props.showTimetableForm}
              />
            )}
          </form>
        </div>
      </div>
    )
  }
}

const ReqToastElements = ({ header, text, triggerId, closeButtonId, closeToast }) => {
  useToastKeyboardNav(triggerId, closeButtonId);

  const handleClick = () => {
    document.getElementById(triggerId)?.focus();
    closeToast();
  }

  return (
    <div>
      <div>
        <h3>
          {header}
          <button
            type="button"
            id={closeButtonId}
            onClick={handleClick}
            aria-label="Close"
            className="icon-container"
            style={{ background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer', font: 'inherit', color: 'inherit' }}
          >
            <IconCross size="s" />
          </button>
        </h3>
      </div>
      <div>
        <p>{text}</p>
      </div>
    </div>
  );
};

ReqToastElements.propTypes = {
  header: PropTypes.node,
  text: PropTypes.node,
  triggerId: PropTypes.string,
  closeButtonId: PropTypes.string,
  closeToast: PropTypes.func
};

ProjectEditPage.propTypes = {
  currentProject: PropTypes.object,
  project: PropTypes.object,
  schema: PropTypes.object,
  unlockAllFields: PropTypes.func,
  location: PropTypes.object,
  switchDisplayedPhase: PropTypes.func,
  formValues: PropTypes.object,
  fetchDisabledDatesStart: PropTypes.func,
  formSelector: PropTypes.object,
  reset: PropTypes.func,
  resetAttributeData: PropTypes.func,
  fetchProjectAttributeStates: PropTypes.func,
  documents: PropTypes.array,
  disabledDates: PropTypes.object,
  showFloorAreaForm: PropTypes.bool,
  showTimetableForm: PropTypes.shape({
    showTimetable: PropTypes.bool,
    timetableTarget: PropTypes.string,
    selectedPhase: PropTypes.string,
    matchedDeadline: PropTypes.object
  }),
  attribute_data: PropTypes.object,
  saveProjectFloorArea: PropTypes.func,
  fetchSchemas: PropTypes.func,
  fetchDocuments: PropTypes.func,
  changingPhase: PropTypes.bool,
  selectedPhase: PropTypes.number,
  showTimetable: PropTypes.func,
  history: PropTypes.object,
  showFloorArea: PropTypes.func,
  users: PropTypes.array,
  currentUserId: PropTypes.string,
  t: PropTypes.func,
  clearSchemas: PropTypes.func,
  changeProjectPhase: PropTypes.func,
  saveProject: PropTypes.func,
  showEditFloorAreaForm: PropTypes.bool,
  showEditProjectTimetableForm: PropTypes.bool,
  resetTimetableSave: PropTypes.func,
  resetFloorAreaSave: PropTypes.func,
  syncErrors: PropTypes.object,
  lockProjectField: PropTypes.func,
  unlockProjectField: PropTypes.func,
  validating: PropTypes.bool,
  saving: PropTypes.bool,
  saveProjectTimetable: PropTypes.func,
  getCurrentSection: PropTypes.func,
  projectSetChecking: PropTypes.func,
  checking: PropTypes.bool,
  hasErrors: PropTypes.bool,
  initializeProject: PropTypes.func,
  saveProjectBase: PropTypes.func,
  submitErrors: PropTypes.object,
  saveProjectBasePayload: PropTypes.func,
  currentPhases: PropTypes.array,
}

const mapStateToProps = state => {
  return {
    schema: schemaSelector(state),
    saving: savingSelector(state),
    changingPhase: changingPhaseSelector(state),
    validating: validatingSelector(state),
    hasErrors: hasErrorsSelector(state),
    checking: checkingSelector(state),
    syncErrors: getFormSyncErrors(EDIT_PROJECT_FORM)(state),
    submitErrors: getFormSubmitErrors(EDIT_PROJECT_FORM)(state),
    formValues: getFormValues(EDIT_PROJECT_FORM)(state),
    users: usersSelector(state),
    currentUserId: userIdSelector(state),
    currentProject: currentProjectSelector(state),
    documents: documentsSelector(state),
    showTimetableForm:showTimetableSelector(state),
    showFloorAreaForm:showFloorAreaSelector(state),
    disabledDates: selectDisabledDates(state),
    formSelector: editProjectTimetableFormSelector(state)
  }
}

const mapDispatchToProps = {
  fetchSchemas,
  lockProjectField,
  unlockProjectField,
  unlockAllFields,
  saveProject,
  saveProjectFloorArea,
  saveProjectTimetable,
  changeProjectPhase,
  projectSetChecking,
  saveProjectBase,
  initializeProject,
  clearSchemas,
  saveProjectBasePayload,
  resetFloorAreaSave,
  resetTimetableSave,
  fetchDocuments,
  showTimetable,
  showFloorArea,
  fetchDisabledDatesStart,
  reset,
  resetAttributeData,
  fetchProjectAttributeStates
}

export default withRouter(
  connect(mapStateToProps, mapDispatchToProps)(withTranslation()(ProjectEditPage))
)
