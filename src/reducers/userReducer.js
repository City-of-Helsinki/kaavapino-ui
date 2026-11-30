import {
  FETCH_MY_USER,
  FETCH_MY_USER_SUCCESSFUL,
  FETCH_MY_USER_FAILURE,
  FETCH_USERS_SUCCESSFUL
} from '../actions/userActions'

export const initialState = {
  myUser: null,
  myUserLoading: false,
  users: []
}

export const reducer = (state = initialState, action) => {
  switch (action.type) {
    case FETCH_MY_USER: {
      return {
        ...state,
        myUserLoading: true
      }
    }
    case FETCH_MY_USER_SUCCESSFUL: {
      return {
        ...state,
        myUser: action.payload,
        myUserLoading: false
      }
    }
    case FETCH_MY_USER_FAILURE: {
      return {
        ...state,
        myUserLoading: false
      }
    }
    case FETCH_USERS_SUCCESSFUL: {
      return {
        ...state,
        users: action.payload
      }
    }

    default: {
      return state
    }
  }
}
