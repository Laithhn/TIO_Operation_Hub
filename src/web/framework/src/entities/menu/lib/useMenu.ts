import { useSelector } from 'react-redux'
import type { MenuState } from '../model/menuSlice'

type StateWithMenu = { menu: MenuState }

export function useMenu() {
  return useSelector((state: StateWithMenu) => state.menu.items)
}
