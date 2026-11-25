import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { MenuNode } from './types'

export interface MenuState {
  items: MenuNode[]
}

const initialState: MenuState = {
  items: [],
}

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setMenu(state, action: PayloadAction<MenuNode[]>) {
      state.items = action.payload
    },
    clearMenu(state) {
      state.items = []
    },
  },
})

export const { setMenu, clearMenu } = menuSlice.actions
export const menuReducer = menuSlice.reducer
