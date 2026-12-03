import { takeLatest, put, all, call } from 'redux-saga/effects'
import { FETCH_USERS, fetchUsersSuccessful, FETCH_MY_USER, fetchMyUserSuccessful, fetchMyUserFailure } from '../actions/userActions'
import { error } from '../actions/apiActions'
import { userApi } from '../utils/api'

export default function* userSaga() {
  yield all([
    takeLatest(FETCH_MY_USER, fetchMyUser),
    takeLatest(FETCH_USERS, fetchUsers)
  ])
}

function* fetchMyUser() {
  try {
    const user = yield call(userApi.get, {}, "me")
    yield put(fetchMyUserSuccessful(user))
  } catch (e) {
    yield all([
      put(fetchMyUserFailure(e)),
      put(error(e))
    ])
  }
}

function* fetchUsers() {
  try {
    const users = yield call(userApi.get)
    yield put(fetchUsersSuccessful(users))
  } catch (e) {
    yield put(error(e))
  }
}
