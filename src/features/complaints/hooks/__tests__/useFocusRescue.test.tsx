import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { useFocusRescue } from '../useFocusRescue'

/** The page around the hook: the button that was pressed and the area that stays. */
const setup = (isBusy = false) => {
  const hook = renderHook(({ busy }) => useFocusRescue<HTMLDivElement>(busy), {
    initialProps: { busy: isBusy },
  })
  const button = document.createElement('button')
  const other = document.createElement('button')
  const area = document.createElement('div')
  area.tabIndex = -1
  document.body.append(button, other, area)
  hook.result.current.areaRef.current = area
  button.focus()
  return { button, other, area, ...hook }
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('useFocusRescue', () => {
  it('moves the focus to the area once the pressed button is gone', () => {
    const { button, area, result, rerender } = setup()

    act(() => result.current.watch())
    button.remove()
    rerender({ busy: false })

    expect(area).toHaveFocus()
  })

  it('waits for the request: the button may only go in the redraw after it', () => {
    const { button, area, result, rerender } = setup(true)

    act(() => result.current.watch())
    button.remove()
    rerender({ busy: true })
    expect(area).not.toHaveFocus()

    rerender({ busy: false })
    expect(area).toHaveFocus()
  })

  it('leaves the focus on the button while it is still there', () => {
    const { button, result, rerender } = setup()

    act(() => result.current.watch())
    rerender({ busy: false })

    expect(button).toHaveFocus()
  })

  it('leaves the focus where the person moved it', () => {
    const { button, other, result, rerender } = setup(true)

    act(() => result.current.watch())
    other.focus()
    button.remove()
    rerender({ busy: false })

    expect(other).toHaveFocus()
  })

  it('does nothing when nothing was sent', () => {
    const { button, area, rerender } = setup()

    button.remove()
    rerender({ busy: false })

    expect(area).not.toHaveFocus()
  })
})
