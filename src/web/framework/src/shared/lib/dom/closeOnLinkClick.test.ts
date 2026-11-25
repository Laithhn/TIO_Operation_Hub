import { describe, expect, it, vi } from 'vitest'
import { closeOnLinkClick } from './closeOnLinkClick'

function mockEvent(target: HTMLElement) {
  return { target } as unknown as Parameters<ReturnType<typeof closeOnLinkClick>>[0]
}

describe('closeOnLinkClick', () => {
  it('calls close when the click target is inside an <a>', () => {
    const close = vi.fn()
    const anchor = document.createElement('a')
    const span = document.createElement('span')
    anchor.appendChild(span)

    closeOnLinkClick(close)(mockEvent(span))

    expect(close).toHaveBeenCalledTimes(1)
  })

  it('does not call close when the click target is outside any <a>', () => {
    const close = vi.fn()
    const div = document.createElement('div')

    closeOnLinkClick(close)(mockEvent(div))

    expect(close).not.toHaveBeenCalled()
  })
})
