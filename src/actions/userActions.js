export const FETCH_MY_USER = 'Get my user'
export const FETCH_MY_USER_SUCCESSFUL = 'Get my user successful'
export const FETCH_MY_USER_FAILURE = 'Get my user failure'
export const FETCH_USERS = 'Get users'
export const FETCH_USERS_SUCCESSFUL = 'Get users successful'

export const fetchMyUser = () => ({ type: FETCH_MY_USER })
export const fetchUsers = () => ({ type: FETCH_USERS })

export const fetchUsersSuccessful = users => ({
  type: FETCH_USERS_SUCCESSFUL,
  payload: users
})

export const fetchMyUserSuccessful = user => ({
  type: FETCH_MY_USER_SUCCESSFUL,
  payload: user
})

export const fetchMyUserFailure = error => ({
  type: FETCH_MY_USER_FAILURE,
  payload: error
})
