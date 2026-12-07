import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user: null,
  loading: true,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload
    },
    setAuthLoading(state, action) {
      state.loading = action.payload
    },
    clearAuth(state) {
      state.user = null
      state.loading = false
    },
  },
})

export const { setUser, setAuthLoading, clearAuth } = authSlice.actions
export default authSlice.reducer

