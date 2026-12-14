import React from 'react'
import axios from 'axios'
import { eventChannel } from 'redux-saga';
import { take, takeLatest, put, all, call, select, takeEvery, delay, race, cancelled } from 'redux-saga/effects'
import { isEqual, isEmpty, chunk } from 'lodash'
import { push } from 'connected-react-router'
import {
  editFormSelector,
  deadlineModalSelector,
  newProjectFormSelector,
  editFloorAreaFormSelector,
  editProjectTimetableFormSelector
} from '../selectors/formSelector'
import {
  currentProjectSelector,
  currentProjectIdSelector,
  deadlinesSelector,
  amountOfProjectsToShowSelector,
  totalOwnProjectsSelector,
  totalProjectsSelector,
  ownProjectsSelector,
  projectsSelector,
  amountOfProjectsToIncreaseSelector,
  onholdProjectsSelector,
  archivedProjectsSelector,
  savingSelector,
  formErrorListSelector,
  lastSavedSelector,
  projectNetworkSelector,
  timelineLockedGroupSelector,
  timelineSnapshotSelector
} from '../selectors/projectSelector'
import { userIdSelector } from '../selectors/authSelector'
import { phasesSelector } from '../selectors/phaseSelector'
import {
  LAST_MODIFIED,
  lastModified,
  POLL_CONNECTION,
  SET_POLL,
  setPoll,
  SET_LAST_SAVED,
  setLastSaved,
  SET_UNLOCK_STATUS,
  SET_LOCK_STATUS,
  setUnlockStatus,
  setLockStatus,
  LOCK_PROJECT_FIELD,
  UNLOCK_PROJECT_FIELD,
  UNLOCK_ALL_FIELDS,
  FETCH_PROJECTS,
  FETCH_OWN_PROJECTS,
  CLEAR_PROJECTS,
  FETCH_PROJECT_LIST_DEADLINES,
  fetchProjectListDeadlinesSuccessful,
  fetchProjectListDeadlinesFinished,
  fetchProjectsSuccessful,
  fetchOwnProjectsSuccessful,
  fetchProjectSuccessful,
  updateProject,
  INCREASE_AMOUNT_OF_PROJECTS_TO_SHOW,
  setAmountOfProjectsToShow,
  SET_AMOUNT_OF_PROJECTS_TO_INCREASE,
  setTotalProjects,
  setTotalOwnProjects,
  SORT_PROJECTS,
  setProjects,
  setOwnProjects,
  CREATE_PROJECT,
  createProjectSuccessful,
  createOwnProjectSuccessful,
  INITIALIZE_PROJECT,
  initializeProjectSuccessful,
  SAVE_PROJECT_BASE,
  SAVE_PROJECT_FLOOR_AREA,
  SAVE_PROJECT_FLOOR_AREA_SUCCESSFUL,
  saveProjectFloorAreaSuccessful,
  SAVE_PROJECT_TIMETABLE,
  SAVE_PROJECT_TIMETABLE_SUCCESSFUL,
  saveProjectTimetableSuccessful,
  SAVE_PROJECT_TIMETABLE_FAILED,
  saveProjectTimetableFailed,
  SAVE_PROJECT,
  saveProjectSuccessful,
  saveProjectFailed,
  setSavingField,
  CHANGE_PROJECT_PHASE,
  changeProjectPhaseSuccessful,
  changeProjectPhaseFailure,
  PROJECT_FILE_UPLOAD,
  PROJECT_FILE_REMOVE,
  projectFileRemoveSuccessful,
  saveProject as saveProjectAction,
  PROJECT_SET_DEADLINES,
  projectSetDeadlinesSuccessful,
  initializeProject as initializeProjectAction,
  FETCH_PROJECT_DEADLINES,
  fetchProjectDeadlinesSuccessful,
  GET_PROJECT,
  getProjectSuccessful,
  RESET_PROJECT_DEADLINES,
  getProjectSnapshotSuccessful,
  GET_PROJECT_SNAPSHOT,
  getProjectsOverviewFloorAreaSuccessful,
  GET_PROJECTS_OVERVIEW_FLOOR_AREA,
  getProjectsOverviewBySubtypeSuccessful,
  GET_PROJECTS_OVERVIEW_BY_SUBTYPE,
  getProjectsOverviewFiltersSuccessful,
  GET_PROJECTS_OVERVIEW_FILTERS,
  getExternalDocumentsSuccessful,
  GET_EXTERNAL_DOCUMENTS,
  GET_PROJECTS_OVERVIEW_MAP_DATA,
  getProjectsOverviewMapDataSuccessful,
  getProjectsOverviewFloorAreaTargetsSuccessful,
  GET_PROJECTS_OVERVIEW_FLOOR_AREA_TARGETS,
  GET_PROJECT_MAP_LEGENDS,
  getMapLegendsSuccessful,
  SAVE_PROJECT_BASE_PAYLOAD,
  FETCH_ARCHIVED_PROJECTS,
  FETCH_ONHOLD_PROJECTS,
  fetchOnholdProjectsSuccessful,
  fetchArchivedProjectsSuccessful,
  setTotalOnholdProjects,
  setTotalArchivedProjects,
  setOnholdProjects,
  setArchivedProjects,
  resetProjectDeadlinesSuccessful,
  projectFileUploadSuccessful,
  GET_ATTRIBUTE_DATA,
  SET_ATTRIBUTE_DATA,
  setAttributeData,
  FETCH_DISABLED_DATES_START,
  fetchDisabledDatesSuccess,
  fetchDisabledDatesFailure,
  VALIDATE_DATE,
  setDateValidationResult,
  VALIDATE_PROJECT_TIMETABLE,
  setValidatingTimetable,
  restoreTimelineSnapshot,
  resetFormErrors,
  SET_NETWORK_STATUS,
  RESET_NETWORK_STATUS,
  FETCH_PROJECT_ATTRIBUTE_STATES,
  fetchProjectAttributeStatesSuccessful,
  fetchProjectAttributeStatesFailed,
  SET_PROJECT_ATTRIBUTE_STATE,
  setProjectAttributeStateSuccessful,
  setProjectAttributeStateFailed
} from '../actions/projectActions'
import { startSubmit, stopSubmit, setSubmitSucceeded, change } from 'redux-form'
import { error } from '../actions/apiActions'
import { setAllEditFields } from '../actions/schemaActions'
import projectUtils from '../utils/projectUtils'
import errorUtil from '../utils/errorUtil'
import {
  projectApi,
  projectDeadlinesApi,
  overviewFloorAreaApi,
  overviewBySubtypeApi,
  overviewFiltersApi,
  externalDocumentsApi,
  overviewMapApi,
  overviewFloorAreaTargetApi,
  legendApi,
  attributesApiLock,
  attributesApiUnlock,
  attributesApiUnlockAll,
  pingApi,
  getAttributeDataApi,
  projectDateTypesApi,
  projectDateValidateApi,
  projectAttributeStatesApi,
  attributeStateApi
} from '../utils/api'
import { usersSelector } from '../selectors/userSelector'
import {
  NEW_PROJECT_FORM,
  EDIT_FLOOR_AREA_FORM,
  EDIT_PROJECT_FORM,
  EDIT_PROJECT_TIMETABLE_FORM
} from '../constants'
import i18 from 'i18next'
import dayjs from 'dayjs'
import { toastr } from 'react-redux-toastr'
import { generateConfirmedFields } from '../utils/generateConfirmedFields';
import { IconInfoCircleFill, IconCheckCircleFill, IconErrorFill } from 'hds-react'

export default function* projectSaga() {
  yield all([
    takeLatest(LAST_MODIFIED, lastModified),
    takeLatest(POLL_CONNECTION, pollConnection),
    takeLatest(SET_POLL, setPoll),
    takeLatest(FETCH_PROJECTS, fetchProjects),
    takeLatest(FETCH_OWN_PROJECTS, fetchOwnProjects),
    takeLatest(FETCH_PROJECT_LIST_DEADLINES, fetchProjectListDeadlinesSaga),
    takeLatest(FETCH_PROJECT_DEADLINES, fetchProjectDeadlines),
    takeLatest(INITIALIZE_PROJECT, initializeProject),
    takeLatest(CREATE_PROJECT, createProject),
    takeLatest(SAVE_PROJECT_BASE, saveProjectBase),
    takeLatest(SAVE_PROJECT_FLOOR_AREA, saveProjectFloorArea),
    takeLatest(SAVE_PROJECT_FLOOR_AREA_SUCCESSFUL, saveProjectFloorAreaSuccessful),
    takeLatest(SAVE_PROJECT_TIMETABLE, saveProjectTimetable),
    takeLatest(VALIDATE_PROJECT_TIMETABLE, validateProjectTimetable),
    takeLatest(SAVE_PROJECT_TIMETABLE_SUCCESSFUL, saveProjectTimetableSuccessful),
    takeLatest(SAVE_PROJECT_TIMETABLE_FAILED, saveProjectTimetableFailed),
    takeLatest(SAVE_PROJECT, saveProject),
    takeLatest(SET_LAST_SAVED, setLastSaved),
    takeLatest(SET_LOCK_STATUS, setLockStatus),
    takeLatest(SET_UNLOCK_STATUS, setUnlockStatus),
    takeLatest(LOCK_PROJECT_FIELD, lockProjectField),
    takeLatest(UNLOCK_PROJECT_FIELD, unlockProjectField),
    takeLatest(UNLOCK_ALL_FIELDS, unlockAllFields),
    takeLatest(CHANGE_PROJECT_PHASE, changeProjectPhase),
    takeLatest(PROJECT_FILE_UPLOAD, projectFileUpload),
    takeLatest(PROJECT_FILE_REMOVE, projectFileRemove),
    takeLatest(PROJECT_SET_DEADLINES, projectSetDeadlinesSaga),
    takeLatest(INCREASE_AMOUNT_OF_PROJECTS_TO_SHOW, increaseAmountOfProjectsToShowSaga),
    takeLatest(SORT_PROJECTS, sortProjectsSaga),
    takeLatest(SET_AMOUNT_OF_PROJECTS_TO_INCREASE, setAmountOfProjectsToIncreaseSaga),
    takeLatest(GET_PROJECT, getProject),
    takeLatest(RESET_PROJECT_DEADLINES, resetProjectDeadlines),
    takeLatest(GET_PROJECT_SNAPSHOT, getProjectSnapshot),
    takeLatest(GET_PROJECTS_OVERVIEW_FLOOR_AREA, getProjectsOverviewFloorArea),
    takeLatest(GET_PROJECTS_OVERVIEW_BY_SUBTYPE, getProjectsOverviewBySubtype),
    takeLatest(GET_PROJECTS_OVERVIEW_FILTERS, getProjectsOverviewFilters),
    takeLatest(GET_EXTERNAL_DOCUMENTS, getExternalDocumentsSaga),
    takeLatest(GET_PROJECTS_OVERVIEW_MAP_DATA, getProjectOverviewMapDataSaga),
    takeLatest(
      GET_PROJECTS_OVERVIEW_FLOOR_AREA_TARGETS,
      getProjectsOverviewFloorAreaTargets
    ),
    takeLatest(GET_PROJECT_MAP_LEGENDS, getProjectMapLegends),
    takeLatest(SAVE_PROJECT_BASE_PAYLOAD, saveProjectPayload),
    takeLatest(FETCH_ONHOLD_PROJECTS, fetchOnholdProjects),
    takeLatest(FETCH_ARCHIVED_PROJECTS, fetchArchivedProjects),
    takeLatest(GET_ATTRIBUTE_DATA, getAttributeData),
    takeLatest(SET_ATTRIBUTE_DATA, setAttributeData),
    takeLatest(FETCH_DISABLED_DATES_START, getProjectDisabledDeadlineDates),
    takeLatest(VALIDATE_DATE, validateDate),
    takeLatest(FETCH_PROJECT_ATTRIBUTE_STATES, fetchProjectAttributeStates),
    takeEvery(SET_PROJECT_ATTRIBUTE_STATE, setProjectAttributeState)
  ])
}

export function* fetchProjectAttributeStates({ payload: projectId }) {
  try {
    const attributeStates = yield call(
      projectAttributeStatesApi.get,
      { path: { projectId } }
    )
    yield put(fetchProjectAttributeStatesSuccessful(attributeStates))
  } catch (e) {
    yield put(fetchProjectAttributeStatesFailed())
    yield put(error(e))
  }
}

export function* setProjectAttributeState({ payload }) {
  const { projectName, attributeIdentifier, attributeState } = payload

  try {
    const savedState = yield call(attributeStateApi.post, {
      project_name: projectName,
      attribute_identifier: attributeIdentifier,
      attribute_state: attributeState
    })
    yield put(setProjectAttributeStateSuccessful(savedState, attributeState))
  } catch (e) {
    yield put(setProjectAttributeStateFailed(attributeIdentifier, attributeState))
    yield put(error(e))
  }
}
//Check if user has access to internet
function createOnlineChannel() {
  return eventChannel(emitter => {
    const onlineHandler = () => {
      emitter(true);
    };
    globalThis.addEventListener('online', onlineHandler);
    return () => {
      globalThis.removeEventListener('online', onlineHandler);
    };
  });
}

const onlineChannel = createOnlineChannel();

function* validateDate({ payload }) {
  try {
    const query = {
      identifier: payload.field,
      project: payload.projectName,
      date: payload.date,
    };
    const result = yield call(projectDateValidateApi.get, { query });
    const valid = !!(result.conflicting_deadline === null && result.error_reason === null && result.suggested_date === null);
    yield put(setDateValidationResult(valid, result))
  } catch (e) {
    yield put(error(e))
  }
}

export function* watchValidateDate() {
  yield takeEvery(VALIDATE_DATE, validateDate);
}

function* getProjectDisabledDeadlineDates() {
  try {
    const dates = yield call(projectDateTypesApi.get);
    yield put(fetchDisabledDatesSuccess(dates));
  } catch (e) {
    yield put(fetchDisabledDatesFailure(e));
  }
}

function* getAttributeData(data) {
  const project_name = data.payload.projectName;
  const attribute_identifier = data.payload.fieldName;
  const { formName, set, nulledFields, i } = data.payload
  let query

  if (project_name && attribute_identifier) {
    query = {
      project_name: project_name,
      attribute_identifier: attribute_identifier
    }
    try {
      const { result, timeout } = yield race({
        result: call(getAttributeDataApi.get, { query }),
        timeout: delay(15000)
      })
      if (timeout) {
        yield put(setLastSaved('error', null, [], [], false))
        return
      }
      yield put(setAttributeData(attribute_identifier, result, formName, set, nulledFields, i))
    } catch (e) {
      const statusCode = e?.response?.status
      // Network errors and 5xx server errors should show inline error, not toaster
      if (!e.response || !statusCode || statusCode >= 500) {
        yield put(setLastSaved('error', null, [], [], false))
      } else {
        yield put(error(e))
      }
    }
  }
}

function* pollConnection() {
  try {
    yield call(
      pingApi.get
    )
    const dateVariable = new Date()
    const time = dateVariable.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    // Check if there's a field that failed to save due to network error
    const lastSaved = yield select(lastSavedSelector)
    const hasUnsavedField = lastSaved?.status === 'error' && lastSaved?.fields?.length > 0
    
    if (hasUnsavedField) {
      const fieldName = lastSaved.fields[0]
      // fieldName may be a fieldset child (e.g. 'hanke[0].field') — extract the top-level key
      const fieldsetName = fieldName.includes('[') ? fieldName.split('[')[0] : fieldName

      const formErrors = yield select(formErrorListSelector)
      const editForm = yield select(editFormSelector)
      const formSyncErrors = editForm?.syncErrors
      // Check all errors belonging to the same fieldset, regardless of which child field
      // triggered the original save. formErrorList may also be empty if resetFormErrors()
      // cleared it while hasError in CustomInput stayed true (no state transition to re-fire).
      const hasChildFormError = formErrors.some(ef => typeof ef === 'string' && (
        ef === fieldsetName || ef.startsWith(`${fieldsetName}[`)
      )) || !!(formSyncErrors?.[fieldsetName])
      const hasFormError = formErrors.includes(fieldName) || hasChildFormError
      if (hasFormError) {
        yield put(setPoll(true))
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: 'Yhteys palautunut' } })
        yield put(setSavingField(null))
        yield put(setLastSaved("connection_restored", time, [fieldName], [], false))
        yield delay(5000)
        // Use empty fields to avoid passivating the char-limit field via fieldErrorFieldsSelector.
        // Passivation is handled correctly by formErrors (the char-limit field stays editable).
        yield put(setLastSaved("field_error", time, [], [], false))
        return
      }

      yield put(setPoll(true))
      yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: 'Yhteys palautunut - tallennetaan...' } })
      // Dispatch connection_restored immediately so passivation and header update before saveProject completes.
      // saveProject will set status to 'success' on success or back to 'error' on failure.
      yield put(setLastSaved("connection_restored", time, [fieldName], [], false))
      yield put(resetFormErrors())
      
      const fieldValue = lastSaved.values?.[0]
      const projectId = yield select(currentProjectIdSelector)
      const formValues = yield select(editFormSelector)
      const valueToSave = fieldValue === undefined ? formValues.values?.[fieldName] : fieldValue
      const attribute_data = { [fieldName]: valueToSave }
      
      yield call(saveProject, { 
        payload: { 
          projectId, 
          attribute_data,
          fieldName  // triggers setSavingField in saveProject, activating the field spinner
        } 
      })
    } else {
      yield put(setPoll(true))
      yield put({ type: SET_NETWORK_STATUS, payload: { status: 'ok', okMessage: '', errorMessage: '' } })
      yield put(setLastSaved("connection_restored",time,[],[],false))
      yield put(resetFormErrors())
    }
  } catch {
    yield put(setPoll(false))
  }
}

function* resetProjectDeadlines({ payload: projectId }) {
  try {
    const timelineProject = yield call(
      projectApi.patch,
      {},
      { path: { projectId }, query: { generate_schedule: true } },
      ':projectId/'
    )
    yield put(updateProject(timelineProject))
    yield put(initializeProjectAction(projectId))
    yield put(resetProjectDeadlinesSuccessful())
  } catch (e) {
    yield put(error(e))
  }
}

function* getProject({ payload: projectId }) {
  try {
    const timelineProject = yield call(
      projectApi.get,
      { path: { projectId } },
      ':projectId/'
    )
    yield put(getProjectSuccessful(timelineProject))
  } catch (e) {
    yield put(error(e))
  }
}

function getQueryValues(page_size, page, searchQuery, sortField, sortDir, status) {
  const query = {
    page: page + 1,
    ordering: sortDir === 1 ? sortField : '-' + sortField,
    status: status,
    page_size: page_size || 10
  };

  if (searchQuery.length > 0) {
    if (searchQuery[0] !== "") {
      query.search = encodeURIComponent(searchQuery[0]);
    }
    if (searchQuery[1] !== "") {
      query.department = encodeURIComponent(searchQuery[1]);
    }
    if (searchQuery[2].length > 0) {
      query.includes_users = searchQuery[2].map(user => encodeURIComponent(user));
    }
  }
  return query;
}

function* fetchOnholdProjects({ payload }) {
  try {
    const query = getQueryValues(payload.page_size, payload.page, payload.searchQuery, payload.sortField, payload.sortDir, "onhold")
    const onholdProjects = yield call(
      projectApi.get,
      {
        query
      },
      '',
      null,
      null,
      true
    )
    yield put(fetchOnholdProjectsSuccessful(onholdProjects.results))
    yield put(setTotalOnholdProjects(onholdProjects.count))
  } catch (e) {
    if (e.response && e.response.status !== 404) {
      yield put(error(e))
    }
  }
}
function* fetchArchivedProjects({ payload }) {
  try {
    const query = getQueryValues(payload.page_size, payload.page, payload.searchQuery, payload.sortField, payload.sortDir, "archived")
    const archivedProjects = yield call(
      projectApi.get,
      {
        query
      },
      '',
      null,
      null,
      true
    )
    yield put(fetchArchivedProjectsSuccessful(archivedProjects.results))
    yield put(setTotalArchivedProjects(archivedProjects.count))
  } catch (e) {
    if (e.response && e.response.status !== 404) {
      yield put(error(e))
    }
  }
}

function* fetchProjects({ payload }) {
  try {
    const query = getQueryValues(payload.page_size, payload.page, payload.searchQuery, payload.sortField, payload.sortDir, "active")

    const projects = yield call(
      projectApi.get,
      {
        query
      },
      '',
      null,
      null,
      true
    )

    yield put(fetchProjectsSuccessful(projects.results))
    yield put(setTotalProjects(projects.count))

  } catch (e) {
    if (e.response && e.response.status !== 404) {
      yield put(error(e))
    }
  }
}

function* fetchOwnProjects({ payload }) {
  try {
    const query = getQueryValues(payload.page_size, payload.page, payload.searchQuery, payload.sortField, payload.sortDir, "own")

    const projects = yield call(
      projectApi.get,
      {
        query
      },
      '',
      null,
      null,
      true
    )

    yield put(fetchOwnProjectsSuccessful(projects.results))
    yield put(setTotalOwnProjects(projects.count))
  } catch (e) {
    if (e.response && e.response.status !== 404) {
      yield put(error(e))
    }
  }
}

function* fetchProjectDeadlines({ payload: projectId }) {
  try {
    const deadlines = yield call(
      projectDeadlinesApi.get,
      { path: { projectId } },
      ':projectId/'
    )
    yield put(fetchProjectDeadlinesSuccessful(deadlines))
  } catch (e) {
    yield put(error(e))
  }
}

// Projects per deadlines request (backend allows at most 100)
const DEADLINE_BATCH_SIZE = 5

function* fetchProjectListDeadlinesSaga(action) {
  // Results from a list that has been cleared (filters changed / page left) must not be stored
  yield race({
    fetch: call(fetchProjectListDeadlines, action),
    clear: take(CLEAR_PROJECTS)
  })
}

export function* fetchProjectListDeadlines({ payload: ids }) {
  try {
    const uniqueIds = [...new Set(ids || [])]
    let firstError = null
    for (const batch of chunk(uniqueIds, DEADLINE_BATCH_SIZE)) {
      const batchError = yield call(fetchProjectListDeadlinesBatch, batch)
      firstError = firstError || batchError
    }
    // Report only one error even if several batches failed
    if (firstError) {
      yield put(error(firstError))
    }
  } finally {
    if (!(yield cancelled())) {
      yield put(fetchProjectListDeadlinesFinished())
    }
  }
}

function* fetchProjectListDeadlinesBatch(ids) {
  try {
    const deadlinesById = yield call(projectApi.get, { query: { ids: ids.join(',') } }, 'deadlines/')
    yield put(fetchProjectListDeadlinesSuccessful(deadlinesById))
    return null
  } catch (e) {
    return e.response && e.response.status !== 404 ? e : null
  }
}

function* increaseAmountOfProjectsToShowSaga(action, howMany = null) {
  try {
    const PAGE_SIZE = 100 // Defined in backend
    const totalOwnProjects = yield select(totalOwnProjectsSelector)
    const totalProjects = yield select(totalProjectsSelector)
    const amountOfProjectsToShow = yield select(amountOfProjectsToShowSelector)
    const amountOfProjectsToIncrease = howMany || (yield select(amountOfProjectsToIncreaseSelector))
    const fetchOwn = amountOfProjectsToShow < totalOwnProjects
    const fetchAll = amountOfProjectsToShow < totalProjects

    if (fetchOwn || fetchAll) {
      if (
        Math.floor(amountOfProjectsToShow / (PAGE_SIZE + 1)) + 1 !==
        Math.floor(
          (amountOfProjectsToShow + amountOfProjectsToIncrease) / (PAGE_SIZE + 1)
        ) +
        1
      ) {
        yield call(
          fetchProjects,
          null,
          Math.floor(
            (amountOfProjectsToShow + amountOfProjectsToIncrease) / (PAGE_SIZE + 1)
          ) + 1,
          fetchOwn,
          fetchAll
        )
      }
      yield put(
        setAmountOfProjectsToShow(amountOfProjectsToShow + amountOfProjectsToIncrease)
      )
    } else {
      yield put(setAmountOfProjectsToShow(amountOfProjectsToShow))
    }
  } catch (e) {
    yield put(error(e))
  }
}

function* setAmountOfProjectsToIncreaseSaga({ payload }) {
  try {
    const amountOfProjectsToShow = yield select(amountOfProjectsToShowSelector)
    if (amountOfProjectsToShow < payload) {
      yield call(
        increaseAmountOfProjectsToShowSaga,
        null,
        payload - amountOfProjectsToShow
      )
    }
  } catch (e) {
    yield put(error(e))
  }
}

function* sortProjectsSaga({ payload: { sort, dir } }) {
  try {
    const ownProjects = yield select(ownProjectsSelector)
    const projects = yield select(projectsSelector)
    const onholdProjects = yield select(onholdProjectsSelector)
    const archivedProjects = yield select(archivedProjectsSelector)

    const phases = yield select(phasesSelector)
    const users = yield select(usersSelector)
    const amountOfProjectsToShow = yield select(totalProjectsSelector)
    const options = { sort, dir, phases, amountOfProjectsToShow, users }

    yield put(setOwnProjects(projectUtils.sortProjects(ownProjects, options)))
    yield put(setProjects(projectUtils.sortProjects(projects, options)))
    yield put(setOnholdProjects(projectUtils.sortProjects(onholdProjects, options)))
    yield put(setArchivedProjects(projectUtils.sortProjects(archivedProjects, options)))
  } catch (e) {
    yield put(error(e))
  }
}

function* initializeProject({ payload: projectId }) {
  try {
    const project = yield call(projectApi.get, { path: { projectId } }, ':projectId/')
    yield put(fetchProjectSuccessful(project))
    yield put(initializeProjectSuccessful())
  } catch (e) {
    yield put(error(e))
  }
}

function* getProjectSnapshot({ payload }) {
  try {
    let query = {}

    if (payload.phase) {
      query = { phase: payload.phase }
    } else if (payload.snapshot) {
      query = { snapshot: encodeURIComponent(payload.snapshot) }
    }
    const project = yield call(
      projectApi.get,
      { path: { projectId: payload.projectId }, query: query },
      ':projectId/'
    )

    yield put(getProjectSnapshotSuccessful(project))
  } catch (e) {
    yield put(error(e))
  }
}

function* createProject() {
  yield put(startSubmit(NEW_PROJECT_FORM))
  const { values } = yield select(newProjectFormSelector)
  const userId = yield select(userIdSelector)
  try {
    const createdProject = yield call(projectApi.post, values)
    if (createdProject.user === userId) {
      yield put(createOwnProjectSuccessful(createdProject))
    }
    yield put(createProjectSuccessful(createdProject))
    if (createdProject.public || createdProject.user === userId) {
      yield put(push(`/projects/${createdProject.id}/edit`))
    }
    yield put(setSubmitSucceeded(NEW_PROJECT_FORM))
  } catch (e) {
    if (e?.response?.status === 400) {
      yield put(stopSubmit(NEW_PROJECT_FORM, e.response.data))
    } else {
      yield put(error(e))
    }
  }
}

const adjustDeadlineData = (attributeData, allAttributeData) => {
  Object.keys(allAttributeData).forEach(key => {
    if (key.includes("periaatteet_esillaolo") ||
      key.includes("mielipiteet_periaatteista") ||
      key.includes("periaatteet_lautakunnassa") ||
      key.includes("oas_esillaolo") ||
      key.includes("mielipiteet_oas") ||
      key.includes("luonnosaineiston_maaraaika") ||
      key.includes("luonnos_esillaolo") ||
      key.includes("mielipiteet_luonnos") ||
      key.includes("milloin_kaavaluonnos_lautakunnassa") ||
      key.includes("milloin_kaavaehdotus_lautakunnassa") ||
      key.includes("ehdotus_nahtaville_aineiston_maaraaika") ||
      key.includes("milloin_ehdotuksen_nahtavilla_paattyy") ||
      key.includes("viimeistaan_lausunnot_ehdotuksesta") ||
      key.includes("milloin_tarkistettu_ehdotus_lautakunnassa") ||
      key.includes("kaavaehdotus_nahtaville") ||
      key.includes("kaavaehdotus_uudelleen_nahtaville") ||
      key.includes("vahvista")) {
      // KAAV-3517: Use nullish coalescing to preserve explicit false values
      // attributeData[key] || allAttributeData[key] would replace false with true
      if (attributeData[key] === undefined) {
        attributeData[key] = allAttributeData[key]
      }
    }
  })
  return attributeData
}

const getChangedAttributeData = (values, initial) => {
  let attribute_data = {}
  let errorValues = false

  // KAAV-3517: Track esillaolo/lautakunta boolean fields that were true in initial
  // but are now false/undefined in values - these need to be explicitly sent as false
  const booleanFlagPatterns = [
    /^jarjestetaan_.*_esillaolo_\d+$/,  // periaatteet, oas, luonnos esillaolo
    /lautakuntaan_\d+$/,                 // all lautakunta controls
    /^kaavaehdotus_nahtaville_\d+$/,     // ehdotus nahtavillaolo 1
    /^kaavaehdotus_uudelleen_nahtaville_\d+$/  // ehdotus nahtavillaolo 2, 3, 4
  ];
  if (initial) {
    Object.keys(initial).forEach(key => {
      if (booleanFlagPatterns.some(p => p.test(key)) && initial[key] === true) {
        // If this was true in initial but is now falsy in values, send false explicitly
        if (!values[key]) {
          attribute_data[key] = false;
        }
      }
    });
  }

  Object.keys(values).forEach(key => {
    if (key.includes("_readonly")) {
      return
    }
    if (initial?.[key] !== undefined && isEqual(values[key], initial[key])) {
      return
    }
    if (values[key] === '' || (values[key]?.ops && isRichTextEmpty(values[key]))) {
      attribute_data[key] = null // empty text saved as null
    }
    else if (values[key] === null) {
      attribute_data[key] = null
    }
    else if (values[key]?.length === 0) {
      attribute_data[key] = []
    }
    else if (Array.isArray(values[key]) && Object.getPrototypeOf(values[key][0]) === Object.prototype &&
      Object.keys(values[key].length > 0)) {
      // Fieldset
      attribute_data[key] = values[key].map((fieldsetEntry) => {
        Object.keys(fieldsetEntry).forEach((entryKey) => {
          const entryValue = fieldsetEntry[entryKey]
          if (entryValue === '' || (entryValue?.ops && isRichTextEmpty(entryValue))) {
            fieldsetEntry[entryKey] = null
          }
        })
        return fieldsetEntry
      })
    }
    else {
      attribute_data[key] = values[key]
    }
  })
  return errorValues ? false : attribute_data
}

const isRichTextEmpty = (value) => {
  if (!Array.isArray(value?.ops) || value.ops.length === 0) {
    return true;
  }
  return value.ops.every(op => {
    if (typeof op?.insert !== 'string') {
      return true;
    }
    return op.insert.trim().length === 0;
  });
}

function* saveProjectPayload({ payload }) {
  const currentProjectId = yield select(currentProjectIdSelector)
  try {
    const updatedProject = yield call(
      projectApi.patch,
      payload,
      { path: { id: currentProjectId } },
      ':id/'
    )
    yield put(updateProject(updatedProject))
    yield put(initializeProjectAction(currentProjectId))
    // Network success transition if recovering from previous error
    const net = yield select(projectNetworkSelector)
    if (net?.status === 'error') {
      yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: i18.t('messages.deadlines-successfully-saved') } })
      yield delay(5000)
      yield put({ type: RESET_NETWORK_STATUS })
    }
  } catch (e) {
    yield put(error(e))
    const isNetworkErr = e?.code === 'ERR_NETWORK'
    const statusCode = e?.response?.status
    if (isNetworkErr || !statusCode || statusCode >= 500) {
      yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
    }
  }
}

function* saveProjectBase({ payload }) {
  yield put(startSubmit(NEW_PROJECT_FORM))
  const { values } = yield select(newProjectFormSelector)
  const currentProjectId = yield select(currentProjectIdSelector)
  if (payload?.archived) {
    values.archived = payload.archived
    window.scrollTo(0, 0); // Scroll to top of the page so user can see it is archiving
  }

  if (values) {
    try {
      const updatedProject = yield call(
        projectApi.patch,
        values,
        { path: { id: currentProjectId } },
        ':id/'
      )
      yield put(updateProject(updatedProject))
      yield put(setSubmitSucceeded(NEW_PROJECT_FORM))
      yield put(initializeProjectAction(currentProjectId))
      const net = yield select(projectNetworkSelector)
      if (net?.status === 'error') {
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: i18.t('messages.deadlines-successfully-saved') } })
        yield delay(5000)
        yield put({ type: RESET_NETWORK_STATUS })
      }
    } catch (e) {
      if (e.response.status === 400) {
        yield put(stopSubmit(NEW_PROJECT_FORM, e.response.data))
      } else {
        yield put(error(e))
        const isNetworkErr = e?.code === 'ERR_NETWORK'
        const statusCode = e?.response?.status
        if (isNetworkErr || !statusCode || statusCode >= 500) {
          yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
        }
      }
    }
  }
}

function* saveProjectFloorArea() {
  yield put(startSubmit(EDIT_FLOOR_AREA_FORM))
  const { initial, values } = yield select(editFloorAreaFormSelector)
  const currentProjectId = yield select(currentProjectIdSelector)
  if (values) {
    const attribute_data = getChangedAttributeData(values, initial)
    try {
      const updatedProject = yield call(
        projectApi.patch,
        { attribute_data },
        { path: { id: currentProjectId } },
        ':id/'
      )

      yield put(updateProject(updatedProject))
      yield put(setSubmitSucceeded(EDIT_FLOOR_AREA_FORM))
      yield put(saveProjectFloorAreaSuccessful(true))
      yield put(setAllEditFields())
      toastr.success(i18.t('messages.floorarea-successfully-saved'), '', {
          showCloseButton: false,
          closeOnToastrClick: false,
          removeOnHover: false,
          timeOut: 5000,
        icon: <IconCheckCircleFill />
      })
      const net = yield select(projectNetworkSelector)
      if (net?.status === 'error') {
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: i18.t('messages.floorarea-successfully-saved') } })
        yield delay(5000)
        yield put({ type: RESET_NETWORK_STATUS })
      }
    } catch (e) {
      if (e?.code === "ERR_NETWORK") {
        toastr.error(i18.t('messages.general-save-error'), '', {
          showCloseButton: false,
          closeOnToastrClick: true,
          icon: <IconErrorFill />
        })
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
      }
      yield put(stopSubmit(EDIT_FLOOR_AREA_FORM, e?.response?.data))
      const statusCode = e?.response?.status
      if (!statusCode || statusCode >= 500) {
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
      }
    }
  }
}

function* validateProjectTimetable({ payload }) {
  toastr.clean();
  toastr.info(i18.t('messages.checking-dates'), {
    timeOut: 0,
    removeOnHover: false,
    showCloseButton: false,
    closeOnToastrClick: true,
    icon: <IconInfoCircleFill />
  });
  yield put(startSubmit(EDIT_PROJECT_TIMETABLE_FORM));
  yield put(setValidatingTimetable(true, false));

  const { initial, values } = yield select(editProjectTimetableFormSelector);
  const currentProjectId = yield select(currentProjectIdSelector);

  const sourceValues = payload?.attributeData || values;

  if (sourceValues) {
    // Always compute changed attributes vs initial to only send what's different
    const changedAttributeData = getChangedAttributeData(sourceValues, initial);

    if (changedAttributeData.oikaisukehoituksen_alainen_readonly) {
      delete changedAttributeData.oikaisukehoituksen_alainen_readonly;
    }

    let attribute_data = adjustDeadlineData(changedAttributeData, sourceValues);

    // Add confirmed field locking from vahvista_* flags
    // Find confirmed fields from attribute_data so backend knows not to edit them
    const deadlines = yield select(deadlinesSelector);
    const confirmed_fields = generateConfirmedFields(
      attribute_data,
      deadlines
    );

    const lockedGroup = yield select(timelineLockedGroupSelector);

    try {
      const response = yield call(
        projectApi.patch,
        {
          attribute_data,
          confirmed_fields,
          locked_group: lockedGroup,
        },
        { path: { id: currentProjectId } },
        ':id/?fake=true'
      );

      // Remove the loading icon
      toastr.removeByType('info');
      toastr.success(i18.t('messages.dates-confirmed'), {
        timeOut: 10000,
        removeOnHover: false,
        showCloseButton: false,
        closeOnToastrClick: true,
        icon: <IconCheckCircleFill />
      });

      // Success. Prevent further validation calls by setting state
      yield put(setValidatingTimetable(true, true));
      // Only update form with corrected dates from response, don't replace whole project
      // KAAV-3517: Don't overwrite boolean flags that control group visibility
      // from response as they may come from database and override user's local changes
      // These include:
      // - jarjestetaan_*_esillaolo_* (periaatteet, oas, luonnos esillaolo controls)
      // - *_lautakuntaan_* (lautakunta visit controls)
      // - kaavaehdotus_nahtaville_* and kaavaehdotus_uudelleen_nahtaville_* (ehdotus nahtavillaolo controls)
      // - vahvista_* (confirmation flags)
      if (response.attribute_data) {
        const skipPatterns = [
          /^jarjestetaan_.*_esillaolo_/,        // periaatteet, oas, luonnos esillaolo
          /lautakuntaan_/,                       // all lautakunta controls
          /^kaavaehdotus_nahtaville_/,           // ehdotus nahtavillaolo 1
          /^kaavaehdotus_uudelleen_nahtaville_/, // ehdotus nahtavillaolo 2, 3, 4
          /^vahvista_/                           // all confirmation flags
        ];
        for (const [key, value] of Object.entries(response.attribute_data)) {
          // Skip boolean flags that control group visibility
          if (skipPatterns.some(pattern => pattern.test(key))) {
            continue;
          }
          yield put(change(EDIT_PROJECT_TIMETABLE_FORM, key, value));
        }
      }
    } catch (e) {
      // Remove loading icon on error
      toastr.removeByType('info');

      const statusCode = e?.response?.status;
      if (statusCode === 400) {
        // Backend rejected the cascaded timeline (e.g. locked group violation).
        // Roll back to the pre-cascade snapshot and re-sync the form fields.
        const snapshot = yield select(timelineSnapshotSelector);
        yield put(restoreTimelineSnapshot());
        if (snapshot) {
          for (const [key, value] of Object.entries(snapshot)) {
            yield put(change(EDIT_PROJECT_TIMETABLE_FORM, key, value));
          }
        }
        toastr.warning(i18.t('messages.timeline-locked-rejected'), '', {
          timeOut: 8000,
          showCloseButton: true,
          closeOnToastrClick: true,
          icon: <IconErrorFill />
        });
      } else {
        toastr.error(i18.t('messages.validation-error'), '', {
          showCloseButton: false,
          closeOnToastrClick: true,
          icon: <IconErrorFill />
        });
      }

      // Reset validation state so user can try again
      yield put(setValidatingTimetable(false, false));
      yield put(error(e));
    }
  }
}

function* saveProjectTimetable(action, retryCount = 0) {
  yield put(startSubmit(EDIT_PROJECT_TIMETABLE_FORM))

  const { initial, values } = yield select(
    editProjectTimetableFormSelector
  )
  const currentProjectId = yield select(currentProjectIdSelector)

  if (values) {
    let changedAttributeData = getChangedAttributeData(values, initial)
    if (changedAttributeData.oikaisukehoituksen_alainen_readonly) {
      delete changedAttributeData.oikaisukehoituksen_alainen_readonly
    }
    let attribute_data = adjustDeadlineData(changedAttributeData, values)

    // Add confirmed field locking from vahvista_* flags
    // Find confirmed fields from attribute_data so backend knows not to edit them
    const deadlines = yield select(deadlinesSelector);
    const confirmed_fields = generateConfirmedFields(
      attribute_data,
      deadlines
    );

    const maxRetries = 5;
    try {
      const updatedProject = yield call(
        projectApi.patch,
        { attribute_data, confirmed_fields },
        { path: { id: currentProjectId } },
        ':id/?timeline_save=true'
      )

      yield put(updateProject(updatedProject))
      // Refresh baseline (initial) for accurate future diffs
      //yield call(reinitializeTimetableFormIfNeeded, updatedProject)
      yield put(setSubmitSucceeded(EDIT_PROJECT_TIMETABLE_FORM))
      yield put(saveProjectTimetableSuccessful(true))
      yield put(setAllEditFields())
      // If we previously had an error, mark success transiently
      yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: i18.t('messages.deadlines-successfully-saved') } })
      toastr.success(i18.t('messages.deadlines-successfully-saved'), '', {
        showCloseButton: false,
        closeOnToastrClick: true,
        icon: <IconCheckCircleFill />
      })
      // Auto reset network status back to ok after 5s
      yield delay(5000)
      yield put({ type: RESET_NETWORK_STATUS })
    }
    catch (e) {
      if (e?.code === "ERR_NETWORK" && retryCount <= maxRetries) {
        toastr.error(i18.t('messages.error-connection'), '', {
          showCloseButton: false,
          closeOnToastrClick: true,
          icon: <IconErrorFill />
        })
        // Set network status to error on connectivity issue
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.error-connection') } })
        yield race({
          online: take(onlineChannel), // Wait for the online event
          timeout: delay(5000) // Wait for 5 seconds before retrying
        });
        yield delay(5000); // Wait for 5 seconds before retrying
        yield call(saveProjectTimetable, action, retryCount + 1);
      }
      else {
        yield put(stopSubmit(EDIT_PROJECT_TIMETABLE_FORM, e?.response?.data))
        // Get the error message string dynamically
        const errorMessage = e?.response?.data ? errorUtil.getErrorMessage(e.response.data) : i18.t('messages.error-connection-fail');
        // Display the error message in a toastr
        toastr.error(i18.t('messages.general-save-error'), errorMessage, {
          timeOut: 0,
          removeOnHover: false,
          showCloseButton: true,
          closeOnToastrClick: true,
          className: 'rrt-error',
          icon: <IconErrorFill />
        });
        // Generic failure => set network status error
        yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage } })
        yield put(saveProjectTimetableFailed(false))
      }
    }
  }
}

function* unlockAllFields(data) {
  const project_name = data.payload.projectName;
  try {
    yield call(
      attributesApiUnlockAll.post,
      { project_name }
    )
  }
  catch (e) {
    yield put(error(e))
  }
}

function* unlockProjectField(data) {
  const project_name = data.payload.projectName;
  const attribute_identifier = data.payload.inputName;

  if (project_name && attribute_identifier) {
    try {
      yield call(
        attributesApiUnlock.post,
        {
          project_name,
          attribute_identifier
        }
      )
      const lockData = { attribute_lock: { project_name: project_name, attribute_identifier: attribute_identifier } }
      yield put(setUnlockStatus(lockData, true))
    }
    catch (e) {
      yield put(error(e))
    }
  }
}

function* lockProjectField(data) {
  const attribute_identifier = data.payload.inputName;
  const project_name = data.payload.projectName;
  const saving = yield select(savingSelector)

  if (project_name && attribute_identifier) {
    //Fielset has prefixes someprefix[x]. that needs to be cut out. Only actual field info is compared.
    try {
      //Return data when succesfully locked or is locked to someone else
      //lockData is compared to current userdata on frontend and editing allowed or prevented
      const lockData = yield call(
        attributesApiLock.post,
        {
          project_name,
          attribute_identifier
        }
      )
      //Send data to store
      yield put(setLockStatus(lockData, false, saving, true))
    }
    catch (e) {
      const dateVariable = new Date()
      const time = dateVariable.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      yield put(setLastSaved("error", time, [attribute_identifier], [""], true))
      
      // Don't show toaster for network errors - user will see inline error banner
      const isNetworkErr = e?.code === 'ERR_NETWORK'
      if (!isNetworkErr) {
        yield put(error(e))
      }
    }
  }
}

function addListingInfo(deltaOps) {
  //Add isOrderList and isBulleted attributes to the previous op if the current op is a list item
  //This way it is easier for backend to interpret the list styles to document
  const enriched = [...deltaOps]
  for (let i = 0; i < enriched.length; i++) {
    const op = enriched[i]
    if (op?.attributes?.list === 'ordered' && i > 0 && !enriched[i - 1].attributes?.isOrderList) {
      enriched[i - 1].attributes = { ...(enriched[i - 1].attributes), isOrderList: true }
    }
    if (op?.attributes?.list === 'bullet' && i > 0 && !enriched[i - 1].attributes?.isBulleted) {
      enriched[i - 1].attributes = { ...(enriched[i - 1].attributes), isBulleted: true }
    }
  }
  return enriched
}

function* saveProject(data) {
  const { fileOrimgSave, insideFieldset, fieldsetData, fieldsetPath, fieldName } = data.payload
  const currentProjectId = yield select(currentProjectIdSelector)
  const editForm = yield select(editFormSelector) || {}

  const { initial, values } = editForm

  const dateVariable = new Date()
  const time = dateVariable.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

  if (values) {
    let keys = {}
    let changedValues = {}
    changedValues = getChangedAttributeData(values, initial)
    keys = Object.keys(changedValues)
    if (fieldName && keys.length > 0) {
      yield put(setSavingField(fieldName));
    }
    //Get latest modified field and send it to components to prevent new modification for that field until saved. 
    //Prevents only user that was editing and saving. Richtext and custominput.
    const latestModifiedKey = localStorage.getItem("changedValues")?.split(",") ? localStorage.getItem("changedValues")?.split(",") : []
    if (latestModifiedKey) {
      yield put(lastModified(latestModifiedKey[0]))
    }

    if (!isEmpty(keys)) {
      if (fileOrimgSave && insideFieldset && fieldsetData && fieldsetPath) {
        //Data added for front when image inside fieldset is saved without other data
        if (isEmpty(changedValues[fieldsetPath[0].parent][fieldsetPath[0].index])) {
          changedValues[fieldsetPath[0].parent][fieldsetPath[0].index] = fieldsetData
        }
      }
      for (const key in changedValues) {
        const value = changedValues[key]
        if (Array.isArray(value)) {
          // Fieldset
          changedValues[key] = value.map(fieldsetObject => {
            if (fieldsetObject && !fieldsetObject._deleted) {
              for (const fieldsetKey in fieldsetObject) {
                const fieldsetValue = fieldsetObject[fieldsetKey]
                if (fieldsetValue && Array.isArray(fieldsetValue.ops)) {
                  fieldsetObject[fieldsetKey] = {
                    ...fieldsetValue,
                    ops: addListingInfo(fieldsetValue.ops)
                  }
                }
              }
            }
            return fieldsetObject
          })
        } else if (value && Array.isArray(value.ops)) {
          changedValues[key] = {
            ...value,
            ops: addListingInfo(value.ops)
          }
        }
      }
      const attribute_data = changedValues
      
      // Check for client-side validation errors BEFORE attempting to save
      // Block save if client-side validation has failed (reduces unnecessary backend requests)
      const { fieldName: savedFieldName } = data.payload || {}
      const visibleErrors = yield select(formErrorListSelector)
      
      if(visibleErrors.length > 0) {
        // Get current field value for error display
        const fieldValue = savedFieldName ? values[savedFieldName] : undefined
        
        yield put(setSavingField(null))
        yield put(saveProjectFailed())

        if (globalThis.navigator?.onLine) {
          yield put(setLastSaved("field_error", time, [savedFieldName], fieldValue ? [fieldValue] : [], false))
          yield put(stopSubmit(EDIT_PROJECT_FORM, {}))
        } else {
          // Network is down: show connection error instead of validation error
          // Same behaviour as other field types that make an API call on blur
          yield put(setLastSaved("error", time, [savedFieldName], fieldValue ? [fieldValue] : [], false))
          yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
        }
        return
      }
      
      try {
        const updatedProject = yield call(
          projectApi.patch,
          { attribute_data },
          { path: { id: currentProjectId } },
          ':id/'
        )
        
        // CRITICAL: Check if backend returned data matches current form values
        // If user continued typing after a failed save, don't overwrite their changes
        // Skip this check for fieldsets: backend adds id/_deleted metadata that causes false mismatch
        let hasUnsavedChanges = false;
        const savedFieldName = fieldName; // Use fieldName from payload
        const isFieldsetField = typeof savedFieldName === 'string' && savedFieldName.endsWith('_fieldset');
        if (savedFieldName && !isFieldsetField) {
          const backendValue = updatedProject.attribute_data[savedFieldName];
          const currentValue = values[savedFieldName];
          
          // Deep comparison for objects (like RichTextEditor Delta)
          const backendStr = typeof backendValue === 'object' ? JSON.stringify(backendValue) : String(backendValue || '');
          const currentStr = typeof currentValue === 'object' ? JSON.stringify(currentValue) : String(currentValue || '');
          
          if (backendStr !== currentStr) {
            hasUnsavedChanges = true;
          }
        }
        
        // Use backend's timestamp from _metadata.updates for consistency with field-level timestamps
        // This ensures Header and field timestamps always match
        let backendTime = time; // fallback to frontend time
        if (updatedProject?._metadata?.updates) {
          // Get the actual field names that were saved (from attribute_data, not fieldName payload)
          // This handles cases where fieldName is a fieldset name but actual saved fields are nested
          const savedFieldNames = attribute_data ? Object.keys(attribute_data) : [];
          
          let fieldUpdate = null;
          
          // Try to find timestamp for any of the saved fields
          for (const savedField of savedFieldNames) {
            if (updatedProject._metadata.updates[savedField]?.timestamp) {
              fieldUpdate = updatedProject._metadata.updates[savedField];
              break;
            }
          }
          
          // If still not found and we have savedFieldName, try that
          if (!fieldUpdate?.timestamp && savedFieldName && updatedProject._metadata.updates[savedFieldName]?.timestamp) {
            fieldUpdate = updatedProject._metadata.updates[savedFieldName];
          }
          
          if (fieldUpdate?.timestamp) {
            backendTime = projectUtils.formatTime(fieldUpdate.timestamp);
          }
        }
  
        yield put(setLastSaved("success", backendTime, [], [], false))

        // Update only project metadata if we have unsaved changes to avoid ovewriting user's current values
        if (hasUnsavedChanges) {
          const currentProject = yield select(currentProjectSelector);
          if (currentProject && updatedProject._metadata) {
            const updatedProjectWithMetadata = {
              ...currentProject,
              _metadata: updatedProject._metadata
            };
            yield put(updateProject(updatedProjectWithMetadata));
          }
        } else {
          yield put(updateProject(updatedProject));
        }
        
        yield put(setSavingField(null))
        yield put(setAllEditFields())


        // Network status: only show transient success if recovering from an error
        const net = yield select(projectNetworkSelector)
        if (net?.status === 'error') {
          yield put({ type: SET_NETWORK_STATUS, payload: { status: 'success', okMessage: i18.t('messages.deadlines-successfully-saved') } })
        }
        else {
          // Ensure state remains clean 'ok' without success banner spam
          yield put({ type: SET_NETWORK_STATUS, payload: { status: 'ok', okMessage: '', errorMessage: '' } })
        }

      } catch (e) {
        // Clear saving field on error
        yield put(setSavingField(null))
        
        const isNetworkErr = e?.code === 'ERR_NETWORK'
        const statusCode = e?.response?.status
        
        // 400 errors are backend validation errors - show in NetworkErrorState but NOT as network errors
        if (e.response?.status === 400) {
          // Extract actual error messages from backend response
          // Backend returns: { fieldName: { fieldName: "error message" } } or { fieldName: "error message" }
          const backendErrors = e.response.data || {};
          const errorFields = Object.keys(backendErrors);
          const errorMessages = errorFields.map(fieldName => {
            const fieldError = backendErrors[fieldName];
            // Handle nested structure: { diaarinumero: { diaarinumero: "message" } }
            if (typeof fieldError === 'object' && fieldError !== null) {
              return fieldError[fieldName] || Object.values(fieldError)[0] || 'Virhe';
            }
            // Handle simple structure: { diaarinumero: "message" }
            return fieldError;
          });
          
          yield put(setLastSaved("field_error", time, errorFields, errorMessages, false))
          yield put(stopSubmit(EDIT_PROJECT_FORM, e.response.data))
          // IMPORTANT: Don't set network.status = 'error' for 400 errors
        } else if (isNetworkErr || !statusCode || statusCode >= 500) {
          // Only real network/server errors trigger connection recovery flow
          // Use the specific field that was being saved, not all changed fields
          const { fieldName: savedFieldName } = data.payload || {}
          const errorFieldName = savedFieldName || Object.keys(attribute_data)[0] || 'unknown'
          const errorFieldValue = savedFieldName ? attribute_data[savedFieldName] : Object.values(attribute_data)[0]
          
          yield put(setLastSaved("error", time, [errorFieldName], [errorFieldValue], false))
          yield put({ type: SET_NETWORK_STATUS, payload: { status: 'error', errorMessage: i18.t('messages.general-save-error') } })
        } else {
          // Other HTTP errors (401, 403, 404, etc.) - treat as general errors without network status change
          // Use the specific field that was being saved, not all changed fields
          const { fieldName: savedFieldName } = data.payload || {}
          const errorFieldName = savedFieldName || Object.keys(attribute_data)[0] || 'unknown'
          const errorFieldValue = savedFieldName ? attribute_data[savedFieldName] : Object.values(attribute_data)[0]
          
          yield put(setLastSaved("error", time, [errorFieldName], [errorFieldValue], false))
        }
      }
    }
    else if (fileOrimgSave) {
      yield put(setAllEditFields())
    }
    else {
      // No changed values — clear spinner that was set before the isEmpty check
      yield put(setSavingField(null))
    }
  }
  yield put(saveProjectSuccessful())
}

function* changeProjectPhase({ payload: phase }) {
  try {
    const saveReady = yield call(saveProjectAction)
    if (saveReady) {
      const currentProjectId = yield select(currentProjectIdSelector)
      const updatedProject = yield call(
        projectApi.patch,
        { phase },
        { path: { id: currentProjectId } },
        ':id/'
      )
      window.scrollTo(0, 0);
      yield put(changeProjectPhaseSuccessful(updatedProject))
    } else {
      yield put(changeProjectPhaseFailure())
    }
  } catch (e) {
    yield put(error(e))
    yield put(changeProjectPhaseFailure())
  }
}

const parseFieldsetPath = (attribute) => {
  let fieldSetIndex = [];
  let currentFieldName = attribute;
  const lastIndex = attribute.lastIndexOf('.');
  if (lastIndex !== -1) {
    const splitted = attribute.split('.');
    splitted.forEach(value => {
      const firstBracket = value.indexOf('[');
      const secondBracket = value.indexOf(']');
      const fieldSet = attribute.substring(0, firstBracket);
      const index = attribute.substring(firstBracket + 1, secondBracket);
      currentFieldName = attribute.substring(lastIndex + 1, attribute.length);
      if (fieldSet !== '' && index !== '') {
        fieldSetIndex.push({ parent: fieldSet, index });
      }
    });
  }
  return { fieldSetIndex, currentFieldName };
};

const getBackendTimeFromMetadata = (updates, attribute, fallbackTime) => {
  if (!updates) return fallbackTime;
  let fieldUpdate = attribute ? updates[attribute] : null;
  if (!fieldUpdate?.timestamp) {
    let mostRecentTimestamp = null;
    for (const key of Object.keys(updates)) {
      const update = updates[key];
      if (update?.timestamp) {
        if (!mostRecentTimestamp || new Date(update.timestamp) > new Date(mostRecentTimestamp)) {
          mostRecentTimestamp = update.timestamp;
          fieldUpdate = update;
        }
      }
    }
  }
  return fieldUpdate?.timestamp ? projectUtils.formatTime(fieldUpdate.timestamp) : fallbackTime;
};

function* projectFileUpload({
  payload: { attribute, file, description, callback, setCancelToken, insideFieldset }
}) {
  const dateVariable = new Date()
  const time = dateVariable.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

  // Set saving field indicator to show loading state in FormField
  yield put(setSavingField(attribute))

  try {
    const currentProjectId = yield select(currentProjectIdSelector)

    let fieldSetIndex = []
    let currentFieldName = attribute

    const lastIndex = attribute.lastIndexOf('.')
    if (lastIndex !== -1) {
      ({ fieldSetIndex, currentFieldName } = parseFieldsetPath(attribute))
    }

    // Create formdata
    const formData = new FormData()
    formData.append('attribute', currentFieldName)
    formData.append('file', file)
    formData.append('description', description)

    if (fieldSetIndex && fieldSetIndex.length > 0) {
      formData.append('fieldset_path', JSON.stringify(fieldSetIndex))
    }

    // Set cancel token
    const CancelToken = axios.CancelToken
    const src = CancelToken.source()
    setCancelToken(src)
    // Upload file
    const res = yield call(
      projectApi.put,
      formData,
      { path: { id: currentProjectId } },
      ':id/files/',
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: callback,
        cancelToken: src.token
      }
    )

    let fieldsetData = false
    let fieldsetPath = false
    if (fieldSetIndex && fieldSetIndex.length > 0) {
      fieldsetData = { "_deleted": false, [res.attribute]: { "description": res.description, "link": res.file } }
      fieldsetPath = res.fieldset_path
    }
    yield put(projectFileUploadSuccessful(res))
    yield put(saveProjectAction(true, insideFieldset, fieldsetData, fieldsetPath))

    // Fetch fresh project data to get updated metadata with timestamps
    const updatedProject = yield call(
      projectApi.get,
      { path: { projectId: currentProjectId } },
      ':projectId/'
    )

    // Update project state to trigger FormField timestamp updates
    yield put(updateProject(updatedProject))

    // Clear saving field indicator
    yield put(setSavingField(null))
    
    // Use backend's timestamp from _metadata.updates for consistency
    const backendTime = getBackendTimeFromMetadata(updatedProject?._metadata?.updates, attribute, time)
    
    yield put(setLastSaved("success", backendTime, [], [], false))
  } catch (e) {
    // Clear saving field indicator on error
    yield put(setSavingField(null))

    if (!axios.isCancel(e)) {
      yield put(error(e))
    }
    yield put(error(e))
    yield put(setLastSaved("error", time, [attribute], ["Kuva/tiedosto"], false))
  }
}

function* projectFileRemove({ payload }) {
  // Set saving field indicator to show loading state in FormField
  yield put(setSavingField(payload))

  try {
    const currentProjectId = yield select(currentProjectIdSelector)
    const attribute_data = {}
    attribute_data[payload] = null
    const dateVariable = new Date()
    const time = dateVariable.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

    yield call(
      projectApi.patch,
      { attribute_data },
      { path: { id: currentProjectId } },
      ':id/'
    )
    yield put(projectFileRemoveSuccessful(payload))
    yield put(saveProjectAction(true, false, false, false))

    // Fetch fresh project data to get updated metadata with timestamps
    const updatedProject = yield call(
      projectApi.get,
      { path: { projectId: currentProjectId } },
      ':projectId/'
    )

    // Update project state to trigger FormField timestamp updates
    yield put(updateProject(updatedProject))

    // Clear saving field indicator
    yield put(setSavingField(null))
    
    // Use backend's timestamp from _metadata.updates for consistency
    const backendTime = getBackendTimeFromMetadata(updatedProject?._metadata?.updates, payload, time)

    yield put(setLastSaved("success", backendTime, [], [], false))
  } catch (e) {
    // Clear saving field indicator on error
    yield put(setSavingField(null))
    yield put(error(e))
  }
}

function* projectSetDeadlinesSaga() {
  try {
    yield put(startSubmit('deadlineModal'))
    const currentProject = yield select(currentProjectSelector)
    const { values } = yield select(deadlineModalSelector)
    const deadlines = [...currentProject.deadlines].map(deadline => ({
      ...deadline,
      start: values[`${deadline.phase_name}-start`],
      deadline: values[`${deadline.phase_name}-deadline`]
    }))
    const res = yield call(
      projectApi.patch,
      { deadlines },
      { path: { id: currentProject.id } },
      ':id/'
    )
    yield put(projectSetDeadlinesSuccessful(res.deadlines))
    yield put(setSubmitSucceeded('deadlineModal'))
  } catch (e) {
    if (e.response?.status === 400) {
      yield put(stopSubmit('deadlineModal', e.response.data))
      yield put(error({ custom: true, message: 'Tarkista päivämäärät!' }))
    } else {
      yield put(error(e))
    }
  }
}

const KAAVAPROSESSI_TO_SUBTYPE_ID = { XS: 1, xs: 1, S: 2, s: 2, M: 3, m: 3, L: 4, l: 4, XL: 5, xl: 5 }

const getOverviewYearRangeQuery = value => {
  let startDate
  let endDate

  if (Array.isArray(value)) {
    startDate = dayjs(new Date(value[0].value, 0, 1)).format('YYYY-MM-DD')
    endDate = dayjs(new Date(value.at(-1).value, 11, 31)).format('YYYY-MM-DD')
  } else {
    startDate = dayjs(new Date(value, 0, 1)).format('YYYY-MM-DD')
    endDate = dayjs(new Date(value, 11, 31)).format('YYYY-MM-DD')
  }

  return {
    start_date: startDate,
    end_date: endDate
  }
}

const getOverviewQueryValue = value => {
  const queryValue = []

  if (Array.isArray(value)) {
    value.forEach(current => queryValue.push(current))
  } else {
    queryValue.push(value)
  }

  return queryValue.length > 0 ? queryValue.toString() : null
}

const getOverviewPersonQueryValue = value => {
  const currentPersonIds = []
  value.forEach(current => currentPersonIds.push(current.id))
  return currentPersonIds.length > 0 ? currentPersonIds.toString() : null
}

const buildOverviewQuery = (payload, customHandlers = {}) => {
  const query = {}

  Object.keys(payload).forEach(key => {
    if (customHandlers[key]) {
      const customQuery = customHandlers[key](payload[key])
      if (customQuery) {
        Object.assign(query, customQuery)
      }
      return
    }

    if (key === 'vuosi') {
      Object.assign(query, getOverviewYearRangeQuery(payload[key]))
      return
    }

    if (key === 'henkilo') {
      const personIds = getOverviewPersonQueryValue(payload[key])
      if (personIds) {
        query[key] = personIds
      }
      return
    }

    const queryValue = getOverviewQueryValue(payload[key])
    if (queryValue) {
      query[key] = queryValue
    }
  })

  return query
}

const buildFloorAreaOverviewQuery = payload => buildOverviewQuery(payload, {
  kaavaprosessi: value => {
    const subtypeIds = Array.isArray(value)
      ? value.map(current => KAAVAPROSESSI_TO_SUBTYPE_ID[current]).filter(Boolean)
      : []

    return subtypeIds.length > 0 ? { subtype_id: subtypeIds.toString() } : null
  },
  yksikko_tai_tiimi: value => {
    const queryValue = getOverviewQueryValue(value)
    return queryValue ? { vastuuyksikko: queryValue } : null
  }
})

function* getProjectsOverviewFloorArea({ payload }) {
  const query = buildFloorAreaOverviewQuery(payload)
  try {
    const floorArea = yield call(overviewFloorAreaApi.get, { query: query })
    yield put(getProjectsOverviewFloorAreaSuccessful(floorArea))
  } catch (e) {
    yield put(error(e))
  }
}
function* getProjectsOverviewBySubtype({ payload }) {
  const query = buildOverviewQuery(payload)
  try {
    const bySubtype = yield call(overviewBySubtypeApi.get, { query: query })
    yield put(getProjectsOverviewBySubtypeSuccessful(bySubtype))
  } catch (e) {
    yield put(error(e))
  }
}
function* getProjectsOverviewFilters() {
  try {
    const filters = yield call(overviewFiltersApi.get)
    yield put(getProjectsOverviewFiltersSuccessful(filters))
  } catch (e) {
    yield put(error(e))
  }
}
function* getExternalDocumentsSaga({ payload: projectId }) {
  try {
    const documents = yield call(externalDocumentsApi.get, { path: { id: projectId } })
    yield put(getExternalDocumentsSuccessful(documents))
  } catch (e) {
    yield put(error(e))
  }
}

function* getProjectOverviewMapDataSaga({ payload }) {
  const query = buildOverviewQuery(payload)

  try {
    const mapData = yield call(overviewMapApi.get, { query: query })
    yield put(getProjectsOverviewMapDataSuccessful(mapData))
  } catch (e) {
    yield put(error(e))
  }
}
function* getProjectsOverviewFloorAreaTargets() {
  try {
    const targets = yield call(overviewFloorAreaTargetApi.get)
    yield put(getProjectsOverviewFloorAreaTargetsSuccessful(targets))
  } catch (e) {
    yield put(error(e))
  }
}
function* getProjectMapLegends() {
  try {
    const legends = yield call(legendApi.get)
    yield put(getMapLegendsSuccessful(legends))
  } catch (e) {
    yield put(error(e))
  }
}
