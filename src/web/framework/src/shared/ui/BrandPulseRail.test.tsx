import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from '@/shared/i18n'
import { BrandPulseRail, type BrandPulseRailItem } from './BrandPulseRail'

const ITEMS: BrandPulseRailItem[] = [
  { id: 'devices', label: 'Devices', icon: 'radar', onSelect: vi.fn() },
  { id: 'alerts', label: 'Alerts', icon: 'triangle-alert' },
  { id: 'reports', label: 'Reports', href: '/reports' },
]

function renderRail(props: Partial<React.ComponentProps<typeof BrandPulseRail>> = {}) {
  return render(<BrandPulseRail mode="dark" items={ITEMS} {...props} />)
}

function fireCapAnimationEnd(animationName: string) {
  // jsdom runs no CSS, so animationend never fires on its own - fire it by hand with the same
  // shape React's synthetic onAnimationEnd reads (animationName straight off the event), which
  // exercises the exact production guard. Two jsdom-specific wrinkles, both confirmed by
  // instrumenting EventTarget.prototype.addEventListener during a render:
  //  1. jsdom has no native `AnimationEvent` constructor, and a plain `Event`'s constructor
  //     silently drops unknown init-dict keys per spec, so `new Event('animationend', {
  //     animationName })` does NOT actually set the property - it must be assigned afterward.
  //  2. Because `window.AnimationEvent` is absent, React DOM's own vendor-prefix feature
  //     detection (react-dom-client.development.js's `"AnimationEvent" in window` check) falls
  //     back to jsdom's `WebkitAnimation` CSSOM alias and registers its native listener for
  //     `webkitAnimationEnd` (exact casing), not `animationend`. This is purely a jsdom artifact
  //     - every real browser defines `AnimationEvent`, so production always gets the plain,
  //     unprefixed `animationend` React expects. Firing the vendor-prefixed name here is what
  //     makes the synthetic onAnimationEnd handler actually run in this test environment.
  const cap = screen.getByTestId('brand-pulse-rail-cap')
  act(() => {
    cap.dispatchEvent(
      Object.assign(new Event('webkitAnimationEnd', { bubbles: true }), { animationName }),
    )
  })
}

afterEach(async () => {
  await act(() => i18n.changeLanguage('en'))
})

describe('BrandPulseRail', () => {
  it('renders closed by default, with the rail inert', () => {
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('list', { name: 'Quick actions' })).toHaveAttribute('inert')
  })

  it('resolves aria-controls to a real element in the DOM', () => {
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    const controlsId = trigger.getAttribute('aria-controls')
    expect(controlsId).toBeTruthy()
    expect(document.getElementById(controlsId!)).toBe(
      screen.getByRole('list', { name: 'Quick actions' }),
    )
  })

  it('opens on click', async () => {
    const user = userEvent.setup()
    renderRail()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    const trigger = screen.getByRole('button', { name: 'Open menu' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('list', { name: 'Quick actions' })).not.toHaveAttribute('inert')
  })

  it('opens on mouse hover, and closes when the mouse leaves a hover-opened rail', () => {
    renderRail()
    const wrapper = screen.getByRole('button', { name: 'Open menu' }).parentElement!

    fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' })
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )

    fireEvent.pointerLeave(wrapper, { pointerType: 'mouse' })
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('a click-opened rail survives a mouse-leave (pinning contract)', async () => {
    const user = userEvent.setup()
    renderRail()
    const wrapper = screen.getByRole('button', { name: 'Open menu' }).parentElement!

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    fireEvent.pointerLeave(wrapper, { pointerType: 'mouse' })

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('does not open on a touch pointerenter, and a subsequent tap still opens it', async () => {
    const user = userEvent.setup()
    renderRail()
    const wrapper = screen.getByRole('button', { name: 'Open menu' }).parentElement!

    fireEvent.pointerEnter(wrapper, { pointerType: 'touch' })
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('Escape closes the rail and refocuses the trigger', async () => {
    const user = userEvent.setup()
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })

  it('does not flash the camera until the cap has finished its entrance animation', async () => {
    const user = userEvent.setup()
    renderRail()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(document.querySelector('[data-rail-flash]')).not.toBeInTheDocument()
    fireCapAnimationEnd('brand-rail-item-in')
    expect(document.querySelector('[data-rail-flash]')).toBeInTheDocument()
  })

  it('never flashes from the closing keyframe reaching its end', async () => {
    const user = userEvent.setup()
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    await user.click(trigger)
    fireCapAnimationEnd('brand-rail-item-in')
    await user.click(trigger)

    fireCapAnimationEnd('brand-rail-item-out')
    expect(document.querySelector('[data-rail-flash]')).not.toBeInTheDocument()
  })

  it('re-flashes (with a fresh element) on a second open', async () => {
    const user = userEvent.setup()
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })

    await user.click(trigger)
    fireCapAnimationEnd('brand-rail-item-in')
    const firstFlash = document.querySelector('[data-rail-flash]')
    expect(firstFlash).toBeInTheDocument()

    await user.click(trigger) // close
    await user.click(trigger) // open again
    fireCapAnimationEnd('brand-rail-item-in')
    const secondFlash = document.querySelector('[data-rail-flash]')

    expect(secondFlash).toBeInTheDocument()
    expect(secondFlash).not.toBe(firstFlash)
  })

  it('fires onSelect and closes the rail when a button item is activated', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    renderRail({ items: [{ id: 'devices', label: 'Devices', onSelect }] })

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(screen.getByRole('button', { name: 'Devices' }))

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('renders an href item as a real link', async () => {
    const user = userEvent.setup()
    renderRail()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports')
  })

  it('picks the RTL-mirrored keyframe for Arabic', async () => {
    await act(() => i18n.changeLanguage('ar'))
    const user = userEvent.setup()
    renderRail()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(screen.getByTestId('brand-pulse-rail-cap').style.animation).toContain(
      'brand-rail-item-in-rtl',
    )
  })

  it('suppresses all animation and never deadlocks the flash under prefers-reduced-motion', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query === '(prefers-reduced-motion: reduce)',
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    )

    const user = userEvent.setup()
    renderRail()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('brand-pulse-rail-cap').style.animation).toBe('')
    // No animationEnd will ever fire under reduced motion - the rail must not be waiting on one.
    expect(document.querySelector('[data-rail-flash]')).not.toBeInTheDocument()

    vi.restoreAllMocks()
  })
})
