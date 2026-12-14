import {
  LAST_MODIFIED,
  SET_POLL,
  SET_TESTING_CONNECTION,
  SET_LAST_SAVED,
  SET_UNLOCK_STATUS,
  SET_LOCK_STATUS,
  LOCK_PROJECT_FIELD,
  UNLOCK_PROJECT_FIELD,
  UNLOCK_ALL_FIELDS,
  FETCH_PROJECTS_SUCCESSFUL,
  FETCH_OWN_PROJECTS_SUCCESSFUL,
  FETCH_PROJECTS,
  FETCH_OWN_PROJECTS,
  FETCH_PROJECT_SUCCESSFUL,
  SET_PROJECTS,
  SET_OWN_PROJECTS,
  SET_AMOUNT_OF_PROJECTS_TO_SHOW,
  INCREASE_AMOUNT_OF_PROJECTS_TO_SHOW,
  SET_AMOUNT_OF_PROJECTS_TO_INCREASE,
  SET_TOTAL_PROJECTS,
  SET_TOTAL_OWN_PROJECTS,
  UPDATE_PROJECT,
  CREATE_PROJECT_SUCCESSFUL,
  CREATE_OWN_PROJECT_SUCCESSFUL,
  INITIALIZE_PROJECT,
  INITIALIZE_PROJECT_SUCCESSFUL,
  SAVE_PROJECT,
  SAVE_PROJECT_BASE,
  SAVE_PROJECT_SUCCESSFUL,
  SAVE_PROJECT_FAILED,
  SAVE_PROJECT_BASE_SUCCESSFUL,
  VALIDATE_PROJECT_FIELDS,
  VALIDATE_PROJECT_FIELDS_SUCCESSFUL,
  CHANGE_PROJECT_PHASE,
  CHANGE_PROJECT_PHASE_SUCCESSFUL,
  CHANGE_PROJECT_PHASE_FAILURE,
  PROJECT_FILE_UPLOAD,
  PROJECT_FILE_REMOVE,
  PROJECT_FILE_UPLOAD_SUCCESSFUL,
  PROJECT_FILE_REMOVE_SUCCESSFUL,
  PROJECT_SET_CHECKING,
  PROJECT_SET_DEADLINES_SUCCESSFUL,
  FETCH_PROJECT_DEADLINES_SUCCESSFUL,
  GET_PROJECT_SUCCESSFUL,
  GET_PROJECT_SNAPSHOT_SUCCESSFUL,
  RESET_PROJECT_SNAPSHOT,
  SET_SELECTED_PHASE_ID,
  GET_PROJECTS_OVERVIEW_FLOOR_AREA_SUCCESSFUL,
  GET_PROJECTS_OVERVIEW_BY_SUBTYPE_SUCCESSFUL,
  SAVE_PROJECT_FLOOR_AREA_SUCCESSFUL,
  SAVE_PROJECT_TIMETABLE,
  SAVE_PROJECT_TIMETABLE_SUCCESSFUL,
  RESET_FLOOR_AREA_SAVE,
  RESET_TIMETABLE_SAVE,
  GET_PROJECTS_OVERVIEW_FILTERS_SUCCESSFUL,
  GET_EXTERNAL_DOCUMENTS_SUCCESSFUL,
  CLEAR_PROJECTS_OVERVIEW_FLOOR_AREA,
  GET_PROJECTS_OVERVIEW_MAP_DATA_SUCCESSFUL,
  CLEAR_PROJECTS_OVERVIEW_MAP_DATA,
  CLEAR_PROJECTS_OVERVIEW_PROJECT_TYPE_DATA,
  SET_OVERVIEW_MAP_FILTERS,
  SET_OVERVIEW_FLOOR_AREA_FILTERS,
  SET_OVERVIEW_PROJECT_TYPE_FILTERS,
  GET_PROJECTS_OVERVIEW_FLOOR_AREA_TARGETS_SUCCESSFUL,
  GET_PROJECT_MAP_LEGENDS_SUCCESSFUL,
  CLEAR_PROJECTS_OVERVIEW,
  CLEAR_PROJECTS,
  CLEAR_EXTERNAL_DOCUMENTS,
  SAVE_PROJECT_BASE_PAYLOAD,
  FETCH_ARCHIVED_PROJECTS,
  FETCH_ARCHIVED_PROJECTS_SUCCESSFUL,
  FETCH_ONHOLD_PROJECTS,
  FETCH_ONHOLD_PROJECTS_SUCCESSFUL,
  FETCH_PROJECT_LIST_DEADLINES,
  FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL,
  FETCH_PROJECT_LIST_DEADLINES_FINISHED,
  SET_TOTAL_ARCHIVED_PROJECTS,
  SET_TOTAL_ONHOLD_PROJECTS,
  SET_ONHOLD_PROJECTS,
  SET_ARCHIVED_PROJECTS,
  RESET_PROJECT_DEADLINES,
  RESET_PROJECT_DEADLINES_SUCCESSFUL,
  SHOW_TIMETABLE,
  SHOW_FLOOR_AREA,
  UPDATE_FLOOR_VALUES,
  FORM_ERROR_LIST,
  RESET_FORM_ERRORS,
  SET_ATTRIBUTE_DATA,
  FETCH_DISABLED_DATES_START,
  FETCH_DISABLED_DATES_SUCCESS,
  FETCH_DISABLED_DATES_FAILURE,
  SET_DATE_VALIDATION_RESULT,
  REMOVE_DEADLINES,
  VALIDATE_DATE,
  UPDATE_DATE_TIMELINE,
  RESET_ATTRIBUTE_DATA,
  UPDATE_PROJECT_FAILURE,
  UPDATE_ATTRIBUTE,
  SAVE_PROJECT_TIMETABLE_FAILED,
  VALIDATING_TIMETABLE,
  SET_SAVING_FIELD,
  SET_NETWORK_STATUS,
  RESET_NETWORK_STATUS,
  SET_TIMELINE_LOCKED_GROUP,
  RESTORE_TIMELINE_SNAPSHOT,
  CLEAR_SUPPRESS_TIMELINE_VALIDATION,
  FETCH_PROJECT_ATTRIBUTE_STATES,
  FETCH_PROJECT_ATTRIBUTE_STATES_SUCCESSFUL,
  FETCH_PROJECT_ATTRIBUTE_STATES_FAILED,
  SET_PROJECT_ATTRIBUTE_STATE,
  SET_PROJECT_ATTRIBUTE_STATE_SUCCESSFUL,
  SET_PROJECT_ATTRIBUTE_STATE_FAILED
} from '../actions/projectActions'

import timeUtil from '../utils/timeUtil'
import objectUtil from '../utils/objectUtil'
import deadlineCascade from '../utils/deadlineCascade'

export const initialState = {
  projects: [],
  totalProjects: null,
  amountOfProjectsToIncrease: 10,
  amountOfProjectsToShow: 10,
  totalOwnProjects: null,
  totalOnholdProjects: null,
  totalArchivedProjects: null,
  ownProjects: [],
  onholdProjects: [],
  archivedProjects: [],
  loadingProjects: false,
  // Project list timeline data keyed by project id: { [id]: { phase_start_date, deadlines } }
  listDeadlines: {},
  loadingListDeadlines: false,
  users: [],
  currentProject: null,
  currentProjectLoaded: false,
  saving: false,
  savingField: null,
  changingPhase: false,
  validating: false,
  hasErrors: false,
  checking: false,
  pollingProjects: false,
  testingConnection: { isActive: false, fieldName: null },
  timelineProject: [],
  selectedPhase: 0,
  currentProjectExternalDocuments: null,
  resettingDeadlines: false,
  overview: {
    floorArea: {},
    bySubtype: {},
    filters: [],
    mapData: {},
    floorAreaTargets: {},
    legends: []
  },
  locked:{},
  ownProjectFilters:[],
  floorAreaSaved:false,
  timetableSaved:false,
  lastSaved:{},
  connection:{"connection":true},
  showEditFloorAreaForm:false,
  showEditProjectTimetableForm:{showTimetable:false,timetableTarget:"",selectedPhase:"",matchedDeadline:{},subGroup:""},
  lastModified:false,
  updatedFloorValue:{},
  formErrorList:[],
  updateField:false,
  loading: false,
  disabledDates: {},
  error: null,
  dateValidationResult: {valid: false, result: {}},
  validated:false,
  cancelTimetableSave:false,
  validatingTimetable: {started: false, ended: false},
  network: { status: 'ok', hasError: false, errorMessage: '', okMessage: '', tempFieldContents: '' },
  timelineLockedGroup: null,
  timelineSnapshot: null,
  suppressTimelineValidation: false,
  attributeStates: {},
  pendingAttributeStates: {},
  loadingAttributeStates: false
}

const attributeStateKey = ({
  attribute_identifier: attributeIdentifier,
  fieldset_attribute_identifier: fieldsetIdentifier,
  fieldset_attribute_index: fieldsetIndex
}) =>
  fieldsetIdentifier
    ? `${fieldsetIdentifier}[${fieldsetIndex}].${attributeIdentifier}`
    : attributeIdentifier

export const reducer = (state = initialState, action) => {

  switch (action.type) {
    case FETCH_PROJECT_ATTRIBUTE_STATES: {
      return {
        ...state,
        attributeStates: {},
        pendingAttributeStates: {},
        loadingAttributeStates: true
      }
    }

    case FETCH_PROJECT_ATTRIBUTE_STATES_SUCCESSFUL: {
      return {
        ...state,
        attributeStates: action.payload.reduce((states, attributeState) => {
          states[attributeStateKey(attributeState)] = attributeState.state
          return states
        }, {}),
        loadingAttributeStates: false
      }
    }

    case FETCH_PROJECT_ATTRIBUTE_STATES_FAILED: {
      return {
        ...state,
        loadingAttributeStates: false
      }
    }

    case SET_PROJECT_ATTRIBUTE_STATE: {
      const { attributeIdentifier, attributeState } = action.payload
      const pending = state.pendingAttributeStates[attributeIdentifier]

      if (pending) {
        return state
      }

      return {
        ...state,
        attributeStates: {
          ...state.attributeStates,
          [attributeIdentifier]: attributeState
        },
        pendingAttributeStates: {
          ...state.pendingAttributeStates,
          [attributeIdentifier]: {
            requestedState: attributeState,
            previousState: state.attributeStates[attributeIdentifier] || 'empty'
          }
        }
      }
    }

    case SET_PROJECT_ATTRIBUTE_STATE_SUCCESSFUL: {
      const { attributeState, requestedState } = action.payload
      const identifier = attributeStateKey(attributeState)
      const pending = state.pendingAttributeStates[identifier]

      if (!pending || pending.requestedState !== requestedState) {
        return state
      }

      const pendingAttributeStates = { ...state.pendingAttributeStates }
      delete pendingAttributeStates[identifier]

      return {
        ...state,
        attributeStates: {
          ...state.attributeStates,
          [identifier]: attributeState.state
        },
        pendingAttributeStates
      }
    }

    case SET_PROJECT_ATTRIBUTE_STATE_FAILED: {
      const { attributeIdentifier, requestedState } = action.payload
      const pending = state.pendingAttributeStates[attributeIdentifier]

      if (!pending || pending.requestedState !== requestedState) {
        return state
      }

      const pendingAttributeStates = { ...state.pendingAttributeStates }
      delete pendingAttributeStates[attributeIdentifier]

      return {
        ...state,
        attributeStates: {
          ...state.attributeStates,
          [attributeIdentifier]: pending.previousState
        },
        pendingAttributeStates
      }
    }

    case SET_NETWORK_STATUS: {
    	const { status, errorMessage, okMessage, tempFieldContents } = action.payload || {}
    	return {
    		...state,
    		network: {
    			status: status || state.network?.status || 'ok',
    			hasError: status === 'error',
    			errorMessage: errorMessage !== undefined ? errorMessage : state.network?.errorMessage || '',
    			okMessage: okMessage !== undefined ? okMessage : state.network?.okMessage || '',
    			tempFieldContents: tempFieldContents !== undefined ? tempFieldContents : state.network?.tempFieldContents || ''
    		}
    	}
    }
    case RESET_NETWORK_STATUS: {
    	if (!state.network) return state
    	return {
    		...state,
    		network: {
    			...state.network,
    			status: 'ok',
    			hasError: false,
    			errorMessage: '',
    			okMessage: '',
    			tempFieldContents: state.network.tempFieldContents // keep last cached text until component discards
    		}
    	}
    }

    case SET_SAVING_FIELD: {
      return {
        ...state,
        savingField: action.payload
      }
    }

    case UPDATE_ATTRIBUTE: {
      const { field, value } = action.payload
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: {
            ...state.currentProject.attribute_data,
            [field]: value
          }
        }
      }
    }

    case UPDATE_DATE_TIMELINE: {
      const { field, newDate, formValues, deadlineSections, deadlines, isAdd = false, isDrag = false } = action.payload;

      // Snapshot the last-known-good attribute_data before cascade so it can be
      // restored if backend validation rejects the change (e.g. locked group).
      const timelineSnapshot = { ...state.currentProject.attribute_data };

      const updatedAttributeData = formValues ? {...formValues} : { ...state.currentProject.attribute_data };

      if(field === "hyvaksymispaatos_pvm" && updatedAttributeData["hyvaksyminenvaihe_paattyy_pvm"]){
        updatedAttributeData["hyvaksyminenvaihe_paattyy_pvm"] = timeUtil.formatDate(new Date(newDate));
      }
      else if (["tullut_osittain_voimaan_pvm", "voimaantulo_pvm", "kumottu_pvm", "rauennut"].includes(field)) {
        // Ensure new date is set for the field before calculating the highest date
        updatedAttributeData[field] = newDate;
        // Find the highest date among the specified fields
        const highestDate = timeUtil.getHighestVoimaantuloDate(updatedAttributeData);
        // Modify the end date of voimaantulovaihe if any of the dates are changed and the new date is higher
        if ((highestDate) || (!highestDate && newDate)) {
          const higherDate = highestDate || newDate;
          updatedAttributeData["voimaantulovaihe_paattyy_pvm"] = higherDate;
        }
      }
      // Snapshot paattyy values before cascade to detect changes for lausunnot auto-sync
      const previousPaattyyValues = {
        milloin_ehdotuksen_nahtavilla_paattyy: updatedAttributeData.milloin_ehdotuksen_nahtavilla_paattyy,
        milloin_ehdotuksen_nahtavilla_paattyy_2: updatedAttributeData.milloin_ehdotuksen_nahtavilla_paattyy_2,
        milloin_ehdotuksen_nahtavilla_paattyy_3: updatedAttributeData.milloin_ehdotuksen_nahtavilla_paattyy_3,
        milloin_ehdotuksen_nahtavilla_paattyy_4: updatedAttributeData.milloin_ehdotuksen_nahtavilla_paattyy_4,
      };

      // Prepare the input for the deadline cascade by filtering and sorting the attribute data according to the deadline sections
      const [changes, filteredAttributeData] = deadlineCascade.prepareCascadeInput(updatedAttributeData, deadlineSections, deadlines)

      let processedDates = [];
      try {
        processedDates = deadlineCascade.cascadeDeadlineChange({
          dlArray: changes,
          field,
          movedFieldValue: newDate,
          disabledDates: state.disabledDates,
          attributeData: filteredAttributeData,
          deadlineObjects: state.currentProject.deadlines,
          lockedGroup: state.timelineLockedGroup,
          isAdd,
          isDrag,
        });
      } catch (err) {
        if (!err.message?.includes("Cannot backtrack")){
          throw err;
        }
        // Cascade rejected the change (e.g. backtrack would violate a locked field).
        console.warn('cascadeDeadlineChange rejected update:', err?.message || err);
        return {
          ...state,
          lastCascadeError: { message: err?.message, field, timestamp: Date.now() }
        };
      }
      // Add new values from array to updatedAttributeData object
      processedDates.forEach(item => {
        filteredAttributeData[item.key] = item.value;
      });

      // Sync phase end/start dates and lausunnot viimeistaan values
      timeUtil.syncPhaseEndDates(filteredAttributeData, previousPaattyyValues)

      filteredAttributeData.timelineUpdateTimestamp = new Date().toISOString();
      // Return the updated state with the modified currentProject and attribute_data
      return {
        ...state,
        lastCascadeError: null,
        timelineSnapshot,
        currentProject: {
          ...state.currentProject,
          attribute_data: filteredAttributeData,
        },
      };
    }

    case UPDATE_PROJECT_FAILURE: {
      //Update dates that were returned unvalid from backend
      const { errorData, formValues } = action.payload;
      const dateRegex = /\d{1,2}\.\d{1,2}\.\d{4}/;

      // Duplicate attribute_data and update it with changed formValues
      const updatedAttributeData = { ...state.currentProject.attribute_data, ...formValues};

      // Apply date format corrections based on errorData
      for (const key in updatedAttributeData) {
        if (errorData?.[key]) {
          const dateMatch = errorData[key].find(msg => dateRegex.test(msg));
          if (dateMatch) {
            const date = dateMatch.match(dateRegex)[0];
            const [day, month, year] = date.split('.');
            updatedAttributeData[key] = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }
      }

      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: updatedAttributeData,
        }
      };
    }

    case REMOVE_DEADLINES:{
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          deadlines: state.currentProject.deadlines.filter(deadline => !action.payload.includes(deadline.deadline.attribute)),
        },
      };
    }

    case VALIDATE_DATE: {
      return { 
        ...state,
        validated: true
      };
    }
      
    case SET_DATE_VALIDATION_RESULT: {
      return { 
        ...state, 
        dateValidationResult: {
          ...state.dateValidationResult,
          valid: action.payload.valid, 
          result: action.payload.result 
        },
        validated: false
      };
    }

    case FETCH_DISABLED_DATES_START: {
      return { ...state, loading: true, error: null };
    }

    case FETCH_DISABLED_DATES_SUCCESS: {
      return { ...state, loading: false, disabledDates: action.payload};
    }

    case FETCH_DISABLED_DATES_FAILURE:{
      return { ...state, loading: false, error: action.payload };
    }

    case SET_ATTRIBUTE_DATA: {
      const { fieldName, data } = action.payload
      let updatedAttributeData

      if(data[fieldName]){
        updatedAttributeData = { ...state.currentProject.attribute_data,...data }
      }
      else{
        updatedAttributeData = state.currentProject.attribute_data
      }

      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: { ...updatedAttributeData }
        },
        updateField:action.payload
      }
    }

    case RESET_ATTRIBUTE_DATA: {
      const { initialData } = action.payload
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: { ...initialData }
        }
      }
    }

    case RESET_FORM_ERRORS: {
      return{
        ...state,
        formErrorList:[],
      }
    }

    case FORM_ERROR_LIST: {
      let visibleErrors = state.formErrorList
      if(action.payload.addOrRemove && action.payload.name && !visibleErrors.includes(action.payload.name)){
        visibleErrors.push(action.payload.name)
      }
      else if(!action.payload.addOrRemove && action.payload.name){
        visibleErrors = visibleErrors.filter(n => n !== action.payload.name);
      }
      return{
        ...state,
        formErrorList:visibleErrors,
      }
    }

    case UPDATE_FLOOR_VALUES: {
      return{
        ...state,
        updatedFloorValue:action.payload,
      }
    }

    case LAST_MODIFIED: {
      return{
        ...state,
        lastModified:action.payload,
      }
    }

    case SHOW_TIMETABLE: {
      const convertedPayload = objectUtil.convertPayloadValues(action.payload);
      return{
        ...state,
        showEditProjectTimetableForm: convertedPayload
      }
    }
    
    case SHOW_FLOOR_AREA: {
      return{
        ...state,
        showEditFloorAreaForm:action.payload
      }
    }

    case SET_POLL: {
      return{
        ...state,
        connection:action.payload,
      }
    }

    case SET_TESTING_CONNECTION: {
      return{
        ...state,
        testingConnection: {
          isActive: action.payload.isTesting,
          fieldName: action.payload.fieldName
        }
      }
    }

    case SET_LAST_SAVED: {
      if (action.payload.status !== "success") {
          action.payload.time = state.lastSaved?.time || "";
      }
      return{
        ...state,
        lastSaved:action.payload,
        saving: false
      }
    }

    case SET_UNLOCK_STATUS: {
      return{
        ...state,
        locked: { ...action.payload, isLocked: false }
      }
    }

    case SET_LOCK_STATUS: {
      return{
        ...state,
        locked:action.payload
      }
    }

    case LOCK_PROJECT_FIELD:
    case UNLOCK_PROJECT_FIELD: {
      return{
        ...state
      }
    }

    case UNLOCK_ALL_FIELDS: {
      return{
        ...state,
        locked:{}
      }
    }

    case FETCH_PROJECTS:
    case FETCH_OWN_PROJECTS:
    case FETCH_ONHOLD_PROJECTS:
    case FETCH_ARCHIVED_PROJECTS:
    {
      return {
        ...state,
        currentProject: null,
        currentProjectLoaded: false,
        loadingProjects: true,
        projects: [],
        ownProjects: [],
        amountOfProjectsToIncrease: 10,
        amountOfProjectsToShow: 10,
        totalOnholdProjects: null,
        totalArchivedProjects: null,
        onholdProjects: [],
        archivedProjects: []
      }
    }

    case FETCH_OWN_PROJECTS_SUCCESSFUL: {
      return {
        ...state,
        ownProjects: state.ownProjects.concat(action.payload),
        loadingProjects: false
      }
    }

    case GET_PROJECT_SUCCESSFUL: {
      return {
        ...state,
        timelineProject: state.timelineProject.concat(action.payload)
      }
    }

    case FETCH_PROJECTS_SUCCESSFUL: {
      return {
        ...state,
        projects: state.projects.concat(action.payload),
        loadingProjects: false
      }
    }

    case FETCH_ONHOLD_PROJECTS_SUCCESSFUL: {
      return {
        ...state,
        onholdProjects: state.onholdProjects.concat(action.payload),
        loadingProjects: false
      }
    }

    case FETCH_ARCHIVED_PROJECTS_SUCCESSFUL: {
      return {
        ...state,
        archivedProjects: state.archivedProjects.concat(action.payload),
        loadingProjects: false
      }
    }
    case CLEAR_PROJECTS: {
      return {
        ...state,
        ownProjects: [],
        projects: [],
        archivedProjects: [],
        onholdProjects: [],
        totalOwnProjects: null,
        totalProjects: null,
        totalOnholdProjects: null,
        totalArchivedProjects: null,
        listDeadlines: {},
        loadingListDeadlines: false
      }
    }
    case FETCH_PROJECT_LIST_DEADLINES: {
      return {
        ...state,
        loadingListDeadlines: true
      }
    }
    case FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL: {
      return {
        ...state,
        listDeadlines: { ...state.listDeadlines, ...action.payload }
      }
    }
    case FETCH_PROJECT_LIST_DEADLINES_FINISHED: {
      return {
        ...state,
        loadingListDeadlines: false
      }
    }
    case CLEAR_EXTERNAL_DOCUMENTS: {
      return {
        ...state,
        currentProjectExternalDocuments: null
      }
    }
    case RESET_PROJECT_DEADLINES: {
      return {
        ...state,
        resettingDeadlines: true
      }
    }
    case RESET_PROJECT_DEADLINES_SUCCESSFUL: {
      return {
        ...state,
        resettingDeadlines: false
      }
    }

    case SET_PROJECTS: {
      return {
        ...state,
        projects: action.payload
      }
    }

    case SET_OWN_PROJECTS: {
      return {
        ...state,
        ownProjects: action.payload
      }
    }
    case SET_ONHOLD_PROJECTS: {
      return {
        ...state,
        onholdProjects: action.payload
      }
    }
    case SET_ARCHIVED_PROJECTS: {
      return {
        ...state,
       archivedProjects: action.payload
      }
    }

    case SET_AMOUNT_OF_PROJECTS_TO_INCREASE: {
      return {
        ...state,
        amountOfProjectsToIncrease: action.payload
      }
    }

    case INCREASE_AMOUNT_OF_PROJECTS_TO_SHOW: {
      return {
        ...state,
        pollingProjects: true
      }
    }

    case SET_AMOUNT_OF_PROJECTS_TO_SHOW: {
      return {
        ...state,
        amountOfProjectsToShow: action.payload,
        pollingProjects: false
      }
    }

    case SET_TOTAL_PROJECTS: {
      return {
        ...state,
        totalProjects: action.payload
      }
    }

    case SET_TOTAL_OWN_PROJECTS: {
      return {
        ...state,
        totalOwnProjects: action.payload
      }
    }
    case SET_TOTAL_ARCHIVED_PROJECTS: {
      return {
        ...state,
        totalArchivedProjects: action.payload
      }
    }
    case SET_TOTAL_ONHOLD_PROJECTS: {
      return {
        ...state,
        totalOnholdProjects: action.payload
      }
    }

    case CREATE_PROJECT_SUCCESSFUL: {
      return {
        ...state,
        projects: state.projects.concat(action.payload)
      }
    }

    case CREATE_OWN_PROJECT_SUCCESSFUL: {
      return {
        ...state,
        ownProjects: state.ownProjects.concat(action.payload)
      }
    }

    case INITIALIZE_PROJECT: {
      return {
        ...state,
        currentProject: null,
        currentProjectLoaded: false,
        attributeStates: {},
        pendingAttributeStates: {},
        loadingAttributeStates: false
      }
    }

    case INITIALIZE_PROJECT_SUCCESSFUL: {
      return {
        ...state,
        currentProjectLoaded: true,
        checking: false
      }
    }

    case UPDATE_PROJECT:
    case FETCH_PROJECT_SUCCESSFUL: {
      // Clone the payload to avoid direct mutation
      const updatedPayload = { ...action.payload };
      //When project is fetched it has all phase data, hide phases from data that are not in use when project is create
      //(like oas esillaolo 2,3 etc)
      updatedPayload.attribute_data = objectUtil.filterHiddenKeys(updatedPayload.attribute_data, updatedPayload.deadlines);
            // Check conditions and update attribute_data if necessary
      //Ehdotus Add the key with a value of true because first one should be always visible at start 
      // if not true data is not visible for modification on edit timetable side panel
      if (updatedPayload?.attribute_data?.kaavaprosessin_kokoluokka === "XL" || updatedPayload?.attribute_data?.kaavaprosessin_kokoluokka === "L"){
        if(updatedPayload?.attribute_data["kaavaehdotus_lautakuntaan_1"] === undefined) {
          updatedPayload.attribute_data["kaavaehdotus_lautakuntaan_1"] = true;
        }
      }

      if(updatedPayload?.attribute_data["aloituskokous_suunniteltu_pvm_readonly"] === undefined) {
        //Check if value is not existing at all then add it as undefined, previous prop will not match othetwise and triggers unnecessary renders.
        updatedPayload.attribute_data["aloituskokous_suunniteltu_pvm_readonly"] = undefined;
      }
      
      return {
        ...state,
        currentProject: updatedPayload,
        saving: false
      }
    }
    case FETCH_PROJECT_DEADLINES_SUCCESSFUL: {
      return {
        ...state,
        projectDeadlines: action.payload,
        saving: false
      }
    }

    case SAVE_PROJECT:
    case SAVE_PROJECT_BASE:
    case SAVE_PROJECT_BASE_PAYLOAD:
    case PROJECT_FILE_UPLOAD:
    case PROJECT_FILE_REMOVE: {
      return {
        ...state,
        saving: true
      }
    }

    case SAVE_PROJECT_SUCCESSFUL:
    case SAVE_PROJECT_BASE_SUCCESSFUL:
    case SAVE_PROJECT_FAILED: {
      return {
        ...state,
        saving: false
      }
    }

    case VALIDATE_PROJECT_FIELDS: {
      return {
        ...state,
        validating: true,
        hasErrors: false
      }
    }

    case VALIDATE_PROJECT_FIELDS_SUCCESSFUL: {
      return {
        ...state,
        validating: false,
        hasErrors: action.payload
      }
    }

    case CHANGE_PROJECT_PHASE: {
      return {
        ...state,
        changingPhase: true
      }
    }

    case SET_SELECTED_PHASE_ID: {
      return {
        ...state,
        selectedPhase: action.payload,
        // Clear network error states when switching phases to avoid showing stale errors
        lastSaved: {},
        formErrorList: [],
        testingConnection: { isActive: false, fieldName: null }
      }
    }

    case CHANGE_PROJECT_PHASE_SUCCESSFUL: {
      return {
        ...state,
        currentProject: action.payload,
        changingPhase: false
      }
    }

    case CHANGE_PROJECT_PHASE_FAILURE: {
      return {
        ...state,
        changingPhase: false
      }
    }

    case PROJECT_FILE_UPLOAD_SUCCESSFUL: {
      const updatedAttributeData = { ...state.currentProject.attribute_data }
      const { file, description } = action.payload
      updatedAttributeData[action.payload.attribute] = { link: file, description }
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: { ...updatedAttributeData }
        },
        saving: false
      }
    }

    case PROJECT_FILE_REMOVE_SUCCESSFUL: {
     
      const updatedAttributeData = Object.assign( {}, { ...state.currentProject.attribute_data })
      delete updatedAttributeData[action.payload]
        return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: updatedAttributeData
        },
        saving: false
      }
    }

    case PROJECT_SET_CHECKING: {
      return {
        ...state,
        checking: action.payload
      }
    }

    case PROJECT_SET_DEADLINES_SUCCESSFUL: {
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          deadlines: [...action.payload]
        }
      }
    }
    case GET_PROJECT_SNAPSHOT_SUCCESSFUL: {
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          projectSnapshot: action.payload
        }
      }
    }
    case RESET_PROJECT_SNAPSHOT: {
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          projectSnapshot: null
        }
      }
    }
    case GET_PROJECTS_OVERVIEW_FLOOR_AREA_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          floorArea: action.payload
        }
      }
    }
    case GET_PROJECTS_OVERVIEW_BY_SUBTYPE_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          bySubtype: action.payload
        }
      }
    }
    case GET_PROJECTS_OVERVIEW_FILTERS_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          filters: Array.isArray(action.payload) ? action.payload : []
        }
      }
    }
    case GET_EXTERNAL_DOCUMENTS_SUCCESSFUL: {
      return {
        ...state,
        currentProjectExternalDocuments: action.payload
      }
    }
    case GET_PROJECTS_OVERVIEW_MAP_DATA_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          mapData: action.payload
        }
      }
    }
    case GET_PROJECTS_OVERVIEW_FLOOR_AREA_TARGETS_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          floorAreaTargets: action.payload
        }
      }
    }
    case CLEAR_PROJECTS_OVERVIEW_MAP_DATA: {
      return {
        ...state,
        overview: {
          ...state.overview,
          mapData: {}
        }
      }
    }
    case CLEAR_PROJECTS_OVERVIEW_FLOOR_AREA: {
      return {
        ...state,
        overview: {
          ...state.overview,
          floorArea: {},
          mapData: {}
        }
      }
    }
    case CLEAR_PROJECTS_OVERVIEW_PROJECT_TYPE_DATA: {
      return {
        ...state,
        overview: {
          ...state.overview,
          bySubtype: {}
        }
      }
    }
    case CLEAR_PROJECTS_OVERVIEW: {
      return {
        ...state,
        overview: {
          ...state.overview,
          floorArea: {},
          bySubtype: {},
          mapData: {},
          floorAreaTargets: {}
        }
      }
    }

    case SET_OVERVIEW_MAP_FILTERS: {
      return {
        ...state,
        overview: {
          ...state.overview,
          mapFilters: action.payload
        }
      }
    }
    case SET_OVERVIEW_FLOOR_AREA_FILTERS: {
      return {
        ...state,
        overview: {
          ...state.overview,
          floorAreaFilters: action.payload
        }
      }
    }
    case SET_OVERVIEW_PROJECT_TYPE_FILTERS: {
      return {
        ...state,
        overview: {
          ...state.overview,
          projectTypeFilters: action.payload
        }
      }
    }
    case GET_PROJECT_MAP_LEGENDS_SUCCESSFUL: {
      return {
        ...state,
        overview: {
          ...state.overview,
          legends: action.payload
        }
      }
    }
    case SAVE_PROJECT_FLOOR_AREA_SUCCESSFUL: {
      return{
        ...state,
        floorAreaSaved: action.payload,
        showEditFloorAreaForm: false
      }
    }

    case RESET_FLOOR_AREA_SAVE: {
      return{
        ...state,
        floorAreaSaved:false
      }
    }

    case SAVE_PROJECT_TIMETABLE: {
      return{
        ...state,
        cancelTimetableSave:false
      }
    }

    case SAVE_PROJECT_TIMETABLE_SUCCESSFUL: {
      return{
        ...state,
        timetableSaved:action.payload,
        showEditProjectTimetableForm: {
          ...state.showEditProjectTimetableForm,
          showTimetable: false
        },
        cancelTimetableSave:false
      }
    }

    case SAVE_PROJECT_TIMETABLE_FAILED: {
      return{
        ...state,
        timetableSaved:false,
        showEditProjectTimetableForm: {
          ...state.showEditProjectTimetableForm,
          showTimetable: true
        },
        loading:false,
        saving:false,
        cancelTimetableSave:true
      }
    }

    case RESET_TIMETABLE_SAVE: {
      return{
        ...state,
        timetableSaved:false
      }
    }

    case VALIDATING_TIMETABLE: {
      return {
        ...state,
        validatingTimetable: action.payload
      }
    }

    case SET_TIMELINE_LOCKED_GROUP: {
      return {
        ...state,
        timelineLockedGroup: action.payload.timelineLockedGroup
      }
    }

    case RESTORE_TIMELINE_SNAPSHOT: {
      if (!state.timelineSnapshot || !state.currentProject) {
        return { ...state, timelineSnapshot: null, suppressTimelineValidation: true }
      }
      return {
        ...state,
        currentProject: {
          ...state.currentProject,
          attribute_data: { ...state.timelineSnapshot }
        },
        timelineSnapshot: null,
        suppressTimelineValidation: true
      }
    }

    case CLEAR_SUPPRESS_TIMELINE_VALIDATION: {
      return {
        ...state,
        suppressTimelineValidation: false
      }
    }

    default: {
      return state
    }
  }
}
