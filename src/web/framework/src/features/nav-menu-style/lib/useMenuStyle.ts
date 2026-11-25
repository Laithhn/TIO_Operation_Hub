import { useDispatch, useSelector } from 'react-redux'
import { usePersistedWrite } from '@/shared/lib'
import {
  MENU_STYLE_STORAGE_KEY,
  toggleMenuStyle,
  type MenuStyleState,
} from '../model/menuStyleSlice'

type StateWithMenuStyle = { menuStyle: MenuStyleState }

/**
 * The floating nav menu's Compact ("windowed") vs Expanded layout preference -
 * persisted the same way (via shared/lib's usePersistedWrite) as the theme
 * preference, see features/theme-toggle/lib/useTheme.ts.
 */
export function useMenuStyle() {
  const style = useSelector((state: StateWithMenuStyle) => state.menuStyle.style)
  const dispatch = useDispatch()

  usePersistedWrite(MENU_STYLE_STORAGE_KEY, style)

  return {
    style,
    toggle: () => dispatch(toggleMenuStyle()),
  }
}
