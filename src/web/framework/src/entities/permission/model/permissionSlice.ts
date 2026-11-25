import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface PermissionState {
  /** Permission keys returned by the login API - the app never assumes any permission by default. */
  permissions: string[]
}

const initialState: PermissionState = {
  permissions: [],
}

const permissionSlice = createSlice({
  name: 'permission',
  initialState,
  reducers: {
    setPermissions(state, action: PayloadAction<string[]>) {
      state.permissions = action.payload
    },
    clearPermissions(state) {
      state.permissions = []
    },
  },
})

export const { setPermissions, clearPermissions } = permissionSlice.actions
export const permissionReducer = permissionSlice.reducer
