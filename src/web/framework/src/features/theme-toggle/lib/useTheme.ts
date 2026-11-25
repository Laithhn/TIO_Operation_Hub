import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { usePersistedWrite } from '@/shared/lib'
import { setMode, THEME_STORAGE_KEY, toggleMode, type ThemeState } from '../model/themeSlice'

type StateWithTheme = { theme: ThemeState }

export function useTheme() {
  const mode = useSelector((state: StateWithTheme) => state.theme.mode)
  const dispatch = useDispatch()

  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

  usePersistedWrite(THEME_STORAGE_KEY, mode)

  return {
    mode,
    setMode: (next: 'light' | 'dark') => dispatch(setMode(next)),
    toggle: () => dispatch(toggleMode()),
  }
}
