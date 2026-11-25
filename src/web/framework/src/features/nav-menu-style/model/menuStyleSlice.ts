import { createSlice } from '@reduxjs/toolkit'
import { claimStorageKey, readPersisted } from '@/shared/lib'

export type MenuStyle = 'expanded' | 'windowed'

export const MENU_STYLE_STORAGE_KEY = 'vitip-menu-style'
claimStorageKey(MENU_STYLE_STORAGE_KEY)

function isMenuStyle(value: string): value is MenuStyle {
  return value === 'expanded' || value === 'windowed'
}

function getInitialStyle(): MenuStyle {
  return readPersisted(MENU_STYLE_STORAGE_KEY, isMenuStyle, 'expanded')
}

export interface MenuStyleState {
  style: MenuStyle
}

const initialState: MenuStyleState = {
  style: getInitialStyle(),
}

const menuStyleSlice = createSlice({
  name: 'menuStyle',
  initialState,
  reducers: {
    toggleMenuStyle(state) {
      state.style = state.style === 'expanded' ? 'windowed' : 'expanded'
    },
  },
})

export const { toggleMenuStyle } = menuStyleSlice.actions
export const menuStyleReducer = menuStyleSlice.reducer
