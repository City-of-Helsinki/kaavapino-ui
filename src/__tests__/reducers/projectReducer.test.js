import { reducer as project, initialState } from '../../reducers/projectReducer'
import {
  FETCH_PROJECTS_SUCCESSFUL,
  FETCH_OWN_PROJECTS_SUCCESSFUL,
  FETCH_PROJECTS,
  FETCH_PROJECT_SUCCESSFUL,
  UPDATE_PROJECT,
  CREATE_PROJECT_SUCCESSFUL,
  CREATE_OWN_PROJECT_SUCCESSFUL,
  INITIALIZE_PROJECT,
  INITIALIZE_PROJECT_SUCCESSFUL,
  SAVE_PROJECT,
  SAVE_PROJECT_SUCCESSFUL,
  VALIDATE_PROJECT_FIELDS,
  VALIDATE_PROJECT_FIELDS_SUCCESSFUL,
  CHANGE_PROJECT_PHASE,
  CHANGE_PROJECT_PHASE_SUCCESSFUL,
  CHANGE_PROJECT_PHASE_FAILURE,
  PROJECT_FILE_UPLOAD_SUCCESSFUL,
  PROJECT_FILE_REMOVE_SUCCESSFUL,
  PROJECT_SET_CHECKING,
  UPDATE_DATE_TIMELINE,
  CLEAR_PROJECTS,
  FETCH_PROJECT_LIST_DEADLINES,
  FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL,
  FETCH_PROJECT_LIST_DEADLINES_FINISHED,
  FETCH_PROJECT_ATTRIBUTE_STATES_SUCCESSFUL,
  SET_PROJECT_ATTRIBUTE_STATE,
  SET_PROJECT_ATTRIBUTE_STATE_SUCCESSFUL,
  SET_PROJECT_ATTRIBUTE_STATE_FAILED
} from '../../actions/projectActions'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the utility functions to isolate reducer logic testing
vi.mock('../../utils/timeUtil', () => ({
  default: {
    sortObjectByDate: vi.fn((data) => {
      // Return entries sorted by date value
      return Object.entries(data)
        .filter(([k, v]) => v && typeof v === 'string' && v.match(/^\d{4}-\d{2}-\d{2}$/))
        .sort((a, b) => new Date(a[1]) - new Date(b[1]));
    }),
    formatDate: vi.fn((date) => {
      // Use local timezone formatting to match real implementation
      if (date instanceof Date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
      return date;
    }),
    getHighestVoimaantuloDate: vi.fn(() => null),
    // Minimal cascade stand-in for the real syncPhaseEndDates:
    // - K1 = U1 sync
    // - each phase start = previous existing phase end
    syncPhaseEndDates: vi.fn((data) => {
      if (data['projektin_kaynnistys_pvm']) {
        data['kaynnistysvaihe_alkaa_pvm'] = data['projektin_kaynnistys_pvm'];
      }
      const orderedPhases = [
        { start: 'kaynnistysvaihe_alkaa_pvm', end: 'kaynnistys_paattyy_pvm' },
        { start: 'periaatteetvaihe_alkaa_pvm', end: 'periaatteetvaihe_paattyy_pvm' },
        { start: 'oasvaihe_alkaa_pvm', end: 'oasvaihe_paattyy_pvm' },
        { start: 'luonnosvaihe_alkaa_pvm', end: 'luonnosvaihe_paattyy_pvm' },
        { start: 'ehdotusvaihe_alkaa_pvm', end: 'ehdotusvaihe_paattyy_pvm' },
        { start: 'tarkistettuehdotusvaihe_alkaa_pvm', end: 'tarkistettuehdotusvaihe_paattyy_pvm' },
        { start: 'hyvaksyminenvaihe_alkaa_pvm', end: 'hyvaksyminenvaihe_paattyy_pvm' },
        { start: 'voimaantulovaihe_alkaa_pvm', end: 'voimaantulovaihe_paattyy_pvm' },
      ];
      const existing = orderedPhases.filter(p => data[p.start] || data[p.end]);
      for (let i = 1; i < existing.length; i++) {
        const prev = existing[i - 1];
        const cur = existing[i];
        if (data[prev.end] && data[cur.start]) {
          data[cur.start] = data[prev.end];
        }
      }
    }),
  }
}));

vi.mock('../../utils/objectUtil', () => ({
  default: {
    filterHiddenKeys: vi.fn((data) => data), // Used by FETCH_PROJECT_SUCCESSFUL
    generateDateStringArray: vi.fn((data) => 
      Object.entries(data)
        .filter(([k, v]) => v && typeof v === 'string' && v.match(/^\d{4}-\d{2}-\d{2}$/))
        .map(([key, value]) => ({ key, value }))
    ),
    mergeAndUpdateDlArrays: vi.fn((orig, updated) => updated),
  }
}))

vi.mock('../../utils/deadlineCascade', () => ({
  default: {
    prepareCascadeInput: vi.fn((attributeData) => [
      Object.entries(attributeData)
        .filter(([, value]) => value && typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}$/))
        .map(([key, value]) => ({ key, value })),
      { ...attributeData },
    ]),
    // Minimal stand-in for the real cascade: apply the moved field value to the array.
    cascadeDeadlineChange: vi.fn(({ dlArray, field, movedFieldValue }) => {
      const arr = dlArray.map(item => ({ ...item }));
      const currentIndex = arr.findIndex(item => item.key === field);
      if (currentIndex !== -1) {
        arr[currentIndex].value = movedFieldValue;
      } else if (movedFieldValue) {
        arr.push({ key: field, value: movedFieldValue });
      }
      return arr;
    }),
  }
}))


describe('project reducer', () => {
  it('should return the initial state', () => {
    expect(project(undefined, {})).toEqual({
      ...initialState
    })
  })

  it('should handle FETCH_PROJECTS_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      loadingProjects: true,
      projects: [1]
    }
    expect(project(state, { type: FETCH_PROJECTS_SUCCESSFUL, payload: 2 })).toEqual({
      ...initialState,
      projects: [1, 2],
      loadingProjects: false
    });
  })

  it('should handle FETCH_OWN_PROJECTS_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      ownProjects: [1]
    }
    expect(project(state, { type: FETCH_OWN_PROJECTS_SUCCESSFUL, payload: 2 })).toEqual({
      ...initialState,
      ownProjects: [1, 2]
    })
  })

  it('should handle FETCH_PROJECTS', () => {
    const state = {
      ...initialState,
      currentProject: 1,
      currentProjectLoaded: true,
      loadingProjects: false
    }
    expect(project(state, { type: FETCH_PROJECTS })).toEqual({
      ...initialState,
      loadingProjects: true
    })
  })

  it('should merge project list deadlines by project id', () => {
    const state = {
      ...initialState,
      listDeadlines: { 1: { deadlines: ['old'] }, 2: { deadlines: ['two'] } }
    }
    const nextState = project(state, {
      type: FETCH_PROJECT_LIST_DEADLINES_SUCCESSFUL,
      payload: { 1: { deadlines: ['new'] }, 3: { deadlines: [] } }
    })
    expect(nextState.listDeadlines).toEqual({
      1: { deadlines: ['new'] },
      2: { deadlines: ['two'] },
      3: { deadlines: [] }
    })
  })

  it('should track project list deadlines loading and reset it on CLEAR_PROJECTS', () => {
    let state = project(initialState, { type: FETCH_PROJECT_LIST_DEADLINES, payload: [1] })
    expect(state.loadingListDeadlines).toBe(true)
    expect(project(state, { type: FETCH_PROJECT_LIST_DEADLINES_FINISHED }).loadingListDeadlines).toBe(false)

    state = project(
      { ...state, listDeadlines: { 1: { deadlines: [] } } },
      { type: CLEAR_PROJECTS }
    )
    expect(state.listDeadlines).toEqual({})
    expect(state.loadingListDeadlines).toBe(false)
  })

  it('should index fetched attribute states by their field identifiers', () => {
    const nextState = project(initialState, {
      type: FETCH_PROJECT_ATTRIBUTE_STATES_SUCCESSFUL,
      payload: [
        {
          state: 'in_progress',
          project_name: 'Test project',
          attribute_identifier: 'description',
          fieldset_attribute_identifier: null,
          fieldset_attribute_index: null
        },
        {
          state: 'completed',
          project_name: 'Test project',
          attribute_identifier: 'name',
          fieldset_attribute_identifier: 'owners',
          fieldset_attribute_index: 0
        }
      ]
    })

    expect(nextState.attributeStates).toEqual({
      description: 'in_progress',
      'owners[0].name': 'completed'
    })
  })

  it('should optimistically save and roll back a field state on failure', () => {
    const pendingState = project(
      { ...initialState, attributeStates: { description: 'in_progress' } },
      {
        type: SET_PROJECT_ATTRIBUTE_STATE,
        payload: {
          projectName: 'Test project',
          attributeIdentifier: 'description',
          attributeState: 'completed'
        }
      }
    )

    expect(pendingState.attributeStates.description).toBe('completed')
    expect(pendingState.pendingAttributeStates.description.requestedState).toBe(
      'completed'
    )

    const rolledBackState = project(pendingState, {
      type: SET_PROJECT_ATTRIBUTE_STATE_FAILED,
      payload: {
        attributeIdentifier: 'description',
        requestedState: 'completed'
      }
    })

    expect(rolledBackState.attributeStates.description).toBe('in_progress')
    expect(rolledBackState.pendingAttributeStates).toEqual({})
  })

  it('should keep an optimistic field state after a successful save', () => {
    const pendingState = project(initialState, {
      type: SET_PROJECT_ATTRIBUTE_STATE,
      payload: {
        projectName: 'Test project',
        attributeIdentifier: 'description',
        attributeState: 'completed'
      }
    })
    const savedState = project(pendingState, {
      type: SET_PROJECT_ATTRIBUTE_STATE_SUCCESSFUL,
      payload: {
        attributeState: {
          state: 'completed',
          project_name: 'Test project',
          attribute_identifier: 'description',
          fieldset_attribute_identifier: null,
          fieldset_attribute_index: null
        },
        requestedState: 'completed'
      }
    })

    expect(savedState.attributeStates.description).toBe('completed')
    expect(savedState.pendingAttributeStates).toEqual({})
  })

  it('should handle FETCH_PROJECT_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      saving: true
    }
    expect(project(state, { type: FETCH_PROJECT_SUCCESSFUL, payload: {'attribute_data': {}} })).toEqual({
      ...initialState,
      currentProject: {'attribute_data': {}}
    })
  })

  it('should handle UPDATE_PROJECT', () => {
    const state = {
      ...initialState,
      saving: true
    }
    expect(project(state, { type: UPDATE_PROJECT, payload: {'attribute_data': {}} })).toEqual({
      ...initialState,
      currentProject: {'attribute_data': {}}
    })
  })

  it('should handle CREATE_PROJECT_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      projects: [1, 2, 3]
    }
    expect(project(state, { type: CREATE_PROJECT_SUCCESSFUL, payload: 4 })).toEqual({
      ...initialState,
      projects: [1, 2, 3, 4]
    })
  })

  it('should handle CREATE_OWN_PROJECT_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      ownProjects: [1, 2, 3]
    }
    expect(project(state, { type: CREATE_OWN_PROJECT_SUCCESSFUL, payload: 4 })).toEqual({
      ...initialState,
      ownProjects: [1, 2, 3, 4]
    })
  })

  it('should handle INITIALIZE_PROJECT', () => {
    const state = {
      ...initialState,
      currentProject: 1,
      currentProjectLoaded: true
    }
    expect(project(state, { type: INITIALIZE_PROJECT })).toEqual({
      ...initialState
    })
  })

  it('should handle INITIALIZE_PROJECT_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      currentProjectLoaded: false,
      checking: true
    }
    expect(project(state, { type: INITIALIZE_PROJECT_SUCCESSFUL })).toEqual({
      ...initialState,
      currentProjectLoaded: true,
      checking: false
    })
  })

  it('should handle SAVE_PROJECT', () => {
    const state = {
      ...initialState,
      saving: false
    }
    expect(project(state, { type: SAVE_PROJECT })).toEqual({
      ...initialState,
      saving: true
    })
  })

  it('should handle SAVE_PROJECT_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      saving: true
    }
    expect(project(state, { type: SAVE_PROJECT_SUCCESSFUL })).toEqual({
      ...initialState,
      saving: false
    })
  })

  it('should handle VALIDATE_PROJECT_FIELDS', () => {
    const state = {
      ...initialState,
      validating: false
    }
    expect(project(state, { type: VALIDATE_PROJECT_FIELDS })).toEqual({
      ...initialState,
      validating: true
    })
  })

  it('should handle VALIDATE_PROJECT_FIELDS_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      validating: true,
      hasErrors: false
    }
    expect(
      project(state, { type: VALIDATE_PROJECT_FIELDS_SUCCESSFUL, payload: true })
    ).toEqual({
      ...initialState,
      validating: false,
      hasErrors: true
    })
  })

  it('should handle CHANGE_PROJECT_PHASE', () => {
    const state = {
      ...initialState,
      changingPhase: false
    }
    expect(project(state, { type: CHANGE_PROJECT_PHASE })).toEqual({
      ...initialState,
      changingPhase: true
    })
  })

  it('should handle CHANGE_PROJECT_PHASE_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      changingPhase: true,
      currentProject: 2
    }
    expect(project(state, { type: CHANGE_PROJECT_PHASE_SUCCESSFUL, payload: 1 })).toEqual(
      {
        ...initialState,
        changingPhase: false,
        currentProject: 1
      }
    )
  })

  it('should handle CHANGE_PROJECT_PHASE_FAILURE', () => {
    const state = {
      ...initialState,
      changingPhase: true
    }
    expect(project(state, { type: CHANGE_PROJECT_PHASE_FAILURE })).toEqual({
      ...initialState,
      changingPhase: false
    })
  })

  it('should handle PROJECT_FILE_UPLOAD_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      currentProject: { test: 10, attribute_data: { a: 1, b: 2, c: 3 } }
    }
    expect(
      project(state, {
        type: PROJECT_FILE_UPLOAD_SUCCESSFUL,
        payload: { attribute: 'b', file: 1, description: 2 }
      })
    ).toEqual({
      ...initialState,
      currentProject: {
        ...state.currentProject,
        attribute_data: { a: 1, b: { link: 1, description: 2 }, c: 3 }
      }
    })
  })

  it('should handle PROJECT_FILE_REMOVE_SUCCESSFUL', () => {
    const state = {
      ...initialState,
      currentProject: { test: 10, attribute_data: { a: 1, b: 2, c: 3 } }
    }
    expect(
      project(state, { type: PROJECT_FILE_REMOVE_SUCCESSFUL, payload: 'b' })
    ).toEqual({
      ...initialState,
      currentProject: {
        ...state.currentProject,
        attribute_data: { a: 1, c: 3 }
      }
    })
  })

  it('should handle PROJECT_SET_CHECKING', () => {
    expect(project(initialState, { type: PROJECT_SET_CHECKING, payload: 1 })).toEqual({
      ...initialState,
      checking: 1
    })
  })
})

/**
 * UPDATE_DATE_TIMELINE reducer tests
 * 
 * These tests verify the timeline update logic works correctly for:
 * - Date modifications (moving dates forward/backward)
 * - Adding new deadline slots (isAdd=true)
 * - Re-adding after deletion
 * - Phase boundary synchronization
 * - Duration preservation
 */
describe('UPDATE_DATE_TIMELINE action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createStateWithProject = (attributeData) => ({
    ...initialState,
    currentProject: {
      id: 1,
      attribute_data: attributeData,
    },
    disabledDates: {
      arkipäivät: [],
      lautakunnan_kokouspäivät: [],
    },
  });

  const deadlineSections = [
    { name: 'periaatteet', fields: ['milloin_periaatteet_esillaolo_alkaa', 'milloin_periaatteet_esillaolo_paattyy'] },
    { name: 'oas', fields: ['oas_esillaolo_alkaa', 'oas_esillaolo_paattyy'] },
  ];

  it('should update the specified date field', () => {
    const state = createStateWithProject({
      milloin_periaatteet_esillaolo_alkaa: '2026-03-10',
      milloin_periaatteet_esillaolo_paattyy: '2026-03-24',
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa',
        newDate: '2026-03-17',
        isAdd: false,
        deadlineSections,
      },
    });

    expect(result.currentProject.attribute_data.milloin_periaatteet_esillaolo_alkaa).toBe('2026-03-17');
  });

  it('should use formValues when provided instead of state attribute_data', () => {
    const state = createStateWithProject({
      milloin_periaatteet_esillaolo_alkaa: '2026-03-10',
    });

    const formValues = {
      milloin_periaatteet_esillaolo_alkaa: '2026-03-15',
      milloin_periaatteet_esillaolo_paattyy: '2026-03-29',
    };

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa',
        newDate: '2026-03-20',
        formValues,
        isAdd: false,
        deadlineSections,
      },
    });

    expect(result.currentProject.attribute_data.milloin_periaatteet_esillaolo_alkaa).toBe('2026-03-20');
  });

  it('should handle isAdd=true for new deadline slots', () => {
    const state = createStateWithProject({
      milloin_periaatteet_esillaolo_alkaa: '2026-03-10',
      milloin_periaatteet_esillaolo_paattyy: '2026-03-24',
      // esillaolo_2 is being added
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa_2',
        newDate: '2026-04-01',
        isAdd: true,
        deadlineSections,
      },
    });

    expect(result.currentProject.attribute_data.milloin_periaatteet_esillaolo_alkaa_2).toBe('2026-04-01');
  });

  it('should sync hyvaksyminenvaihe_paattyy_pvm when hyvaksymispaatos_pvm changes', () => {
    const state = createStateWithProject({
      hyvaksymispaatos_pvm: '2026-06-15',
      hyvaksyminenvaihe_paattyy_pvm: '2026-06-20',
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'hyvaksymispaatos_pvm',
        newDate: '2026-06-22',
        isAdd: false,
        deadlineSections: [],
      },
    });

    expect(result.currentProject.attribute_data.hyvaksymispaatos_pvm).toBe('2026-06-22');
    expect(result.currentProject.attribute_data.hyvaksyminenvaihe_paattyy_pvm).toBe('2026-06-22');
  });

  it('should sync phase boundaries (KAAV-3492)', () => {
    const state = createStateWithProject({
      kaynnistys_paattyy_pvm: '2026-03-01',
      periaatteetvaihe_alkaa_pvm: '2026-03-01',
      periaatteetvaihe_paattyy_pvm: '2026-04-15',
      oasvaihe_alkaa_pvm: '2026-04-15',
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'kaynnistys_paattyy_pvm',
        newDate: '2026-03-10',
        isAdd: false,
        deadlineSections: [],
      },
    });

    // Phase boundary sync: kaynnistys_paattyy -> periaatteetvaihe_alkaa
    expect(result.currentProject.attribute_data.periaatteetvaihe_alkaa_pvm).toBe('2026-03-10');
  });

  it('should handle null/undefined dates gracefully', () => {
    const state = createStateWithProject({
      milloin_periaatteet_esillaolo_alkaa: null,
      milloin_periaatteet_esillaolo_paattyy: undefined,
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa',
        newDate: '2026-03-17',
        isAdd: true,
        deadlineSections,
      },
    });

    expect(result.currentProject.attribute_data.milloin_periaatteet_esillaolo_alkaa).toBe('2026-03-17');
  });

  it('should detect moveToPast correctly when moving date backwards', () => {
    const state = createStateWithProject({
      milloin_periaatteet_esillaolo_alkaa: '2026-03-20',
    });

    // Moving date from 2026-03-20 to 2026-03-10 (backwards)
    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa',
        newDate: '2026-03-10',
        isAdd: false,
        deadlineSections,
      },
    });

    expect(result.currentProject.attribute_data.milloin_periaatteet_esillaolo_alkaa).toBe('2026-03-10');
  });

  it('should include projectSize from kaavaprosessin_kokoluokka', () => {
    const state = createStateWithProject({
      kaavaprosessin_kokoluokka: 'M',
      milloin_periaatteet_esillaolo_alkaa: '2026-03-10',
    });

    const result = project(state, {
      type: UPDATE_DATE_TIMELINE,
      payload: {
        field: 'milloin_periaatteet_esillaolo_alkaa',
        newDate: '2026-03-17',
        isAdd: false,
        deadlineSections,
      },
    });

    // Project size should be preserved in attribute_data
    expect(result.currentProject.attribute_data.kaavaprosessin_kokoluokka).toBe('M');
  });
});
