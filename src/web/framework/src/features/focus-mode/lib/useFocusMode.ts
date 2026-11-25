import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { disableFocusMode, toggleFocusMode, type FocusModeState } from '../model/focusModeSlice'

type StateWithFocusMode = { focusMode: FocusModeState }

/**
 * `isActive` hides AppHeader/SideMenu/AppFooter (see AppLayout/RootLayout) so
 * the page content fills the whole viewport. Exiting via Escape/F11 is wired
 * here rather than only on the toggle button, since the button itself lives
 * in AppHeader and disappears once focus mode hides it - AppLayout/RootLayout
 * keep AppHeader/AppFooter mounted (just visually collapsed) specifically so
 * this effect keeps listening while active.
 */
export function useFocusMode() {
  const isActive = useSelector((state: StateWithFocusMode) => state.focusMode.isActive)
  const dispatch = useDispatch()

  useEffect(() => {
    if (!isActive) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' || event.key === 'F11') {
        // F11 is intercepted (rather than left to the browser's own native
        // fullscreen toggle) so it maps 1:1 onto exiting this app-level mode
        // instead of also flipping real browser fullscreen at the same time.
        event.preventDefault()
        dispatch(disableFocusMode())
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isActive, dispatch])

  return {
    isActive,
    toggle: () => dispatch(toggleFocusMode()),
  }
}
