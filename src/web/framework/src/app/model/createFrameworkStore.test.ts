import { describe, expect, it } from 'vitest'
import { createSlice } from '@reduxjs/toolkit'
import { createFrameworkStore } from './createFrameworkStore'

describe('createFrameworkStore', () => {
  it('wires up every framework slice reducer', () => {
    const state = createFrameworkStore().getState()

    expect(Object.keys(state)).toEqual(
      expect.arrayContaining([
        'api',
        'user',
        'menu',
        'permission',
        'theme',
        'focusMode',
        'menuStyle',
      ]),
    )
  })

  it('merges application reducers alongside the framework ones', () => {
    const counter = createSlice({
      name: 'counter',
      initialState: { value: 0 },
      reducers: {
        increment: (state) => {
          state.value += 1
        },
      },
    })

    const appStore = createFrameworkStore({ reducers: { counter: counter.reducer } })
    appStore.dispatch(counter.actions.increment())

    expect(appStore.getState().counter.value).toBe(1)
    expect(appStore.getState().theme).toBeDefined()
  })

  it('runs application middleware in the chain', () => {
    const seen: string[] = []

    const appStore = createFrameworkStore({
      middleware: [
        () => (next) => (action) => {
          seen.push((action as { type: string }).type)
          return next(action)
        },
      ],
    })
    appStore.dispatch({ type: 'probe' })

    // RTK Query's own middleware (always ahead of the application's) dispatches an internal
    // registration action on the first dispatch, so assert on containment rather than the whole list.
    expect(seen).toContain('probe')
  })
})
