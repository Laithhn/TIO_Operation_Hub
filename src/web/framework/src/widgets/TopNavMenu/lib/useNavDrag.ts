import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

/** Movement (px) before a press on the bar becomes a drag - below it, the press stays a click. */
const DRAG_THRESHOLD_PX = 6

export interface NavDragPreview {
  /** Viewport position of the dragged element's top-left corner. */
  left: number
  top: number
  /** The dragged element's size (from `getSourceRect`, or the pressed element). */
  width: number
  height: number
  /** True while the pointer is over the header - releasing there docks the bar back. */
  overHeader: boolean
}

export type NavDropResult = NavDragPreview

export interface UseNavDragOptions {
  /** The header's viewport rect - the dock-back drop zone. */
  getHeaderRect: () => DOMRect | null
  /** The rect of what actually moves, when the pressed handle is only part of it (the logo
   * dragging the whole nav cluster). Defaults to the pressed element's own rect. */
  getSourceRect?: () => DOMRect | null
  onDrop: (result: NavDropResult) => void
}

/**
 * Pointer-driven dragging for the top nav cluster (logo + pages), started from its logo handle. A press only becomes a drag once it moves
 * past DRAG_THRESHOLD_PX, so a plain click on the handle still does its own job (the logo opens
 * the domain picker); the click that ends a real drag is swallowed (`onClickCapture`).
 * Listens on `window` once a press starts, so the drag survives the bar re-rendering elsewhere
 * (from docked in the header to floating) mid-gesture.
 */
export function useNavDrag({ getHeaderRect, getSourceRect, onDrop }: UseNavDragOptions) {
  const [preview, setPreview] = useState<NavDragPreview | null>(null)
  const suppressClickRef = useRef(false)
  const cleanupRef = useRef<(() => void) | undefined>(undefined)

  useEffect(() => () => cleanupRef.current?.(), [])

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      const rect = getSourceRect?.() ?? event.currentTarget.getBoundingClientRect()
      const startX = event.clientX
      const startY = event.clientY
      const offsetX = startX - rect.left
      const offsetY = startY - rect.top
      let isDragging = false

      function toPreview(pointer: globalThis.PointerEvent): NavDragPreview {
        const headerRect = getHeaderRect()
        return {
          left: pointer.clientX - offsetX,
          top: pointer.clientY - offsetY,
          width: rect.width,
          height: rect.height,
          overHeader: !!headerRect && pointer.clientY <= headerRect.bottom,
        }
      }

      function cleanup() {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancel)
        cleanupRef.current = undefined
      }

      function onMove(pointer: globalThis.PointerEvent) {
        if (!isDragging) {
          const distance = Math.hypot(pointer.clientX - startX, pointer.clientY - startY)
          if (distance < DRAG_THRESHOLD_PX) return
          isDragging = true
        }
        pointer.preventDefault()
        setPreview(toPreview(pointer))
      }

      function onUp(pointer: globalThis.PointerEvent) {
        cleanup()
        if (!isDragging) return
        suppressClickRef.current = true
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 0)
        setPreview(null)
        onDrop(toPreview(pointer))
      }

      function onCancel() {
        cleanup()
        setPreview(null)
      }

      cleanupRef.current?.()
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancel)
      cleanupRef.current = cleanup
    },
    [getHeaderRect, getSourceRect, onDrop],
  )

  const onClickCapture = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current) return
    suppressClickRef.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  return { preview, onPointerDown, onClickCapture }
}
