import { createSlice } from '@reduxjs/toolkit'

export interface FocusModeState {
  isActive: boolean
}

const initialState: FocusModeState = {
  isActive: false,
}

const focusModeSlice = createSlice({
  name: 'focusMode',
  initialState,
  reducers: {
    disableFocusMode(state) {
      state.isActive = false
    },
    toggleFocusMode(state) {
      state.isActive = !state.isActive
    },
  },
})

export const { disableFocusMode, toggleFocusMode } = focusModeSlice.actions
export const focusModeReducer = focusModeSlice.reducer
