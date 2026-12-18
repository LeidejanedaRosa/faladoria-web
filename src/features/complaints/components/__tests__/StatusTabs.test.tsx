import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { STATUS_GROUPS, type StatusGroup } from '../../data/statusGroups'
import { StatusTabs } from '../StatusTabs'

const TAB_WIDTH = 150
const BAR_WIDTH = 300

const renderTabs = (active: StatusGroup, onSelect = vi.fn()) => {
  const props = {
    groups: STATUS_GROUPS,
    onSelect,
    counts: {},
    panelId: 'panel',
    tabId: (group: StatusGroup) => `tab-${group.id}`,
  }
  const view = render(<StatusTabs {...props} active={active} />)
  return {
    ...view,
    onSelect,
    rerenderAt: (group: StatusGroup) =>
      view.rerender(<StatusTabs {...props} active={group} />),
  }
}

/**
 * jsdom has no layout: give the bar and each tab the sizes a phone would, so the scrolling
 * rule has something to measure. The bar keeps the scrollLeft it is given.
 */
const fakeLayout = () => {
  const bar = screen.getByRole('tablist')
  let scrollLeft = 0
  Object.defineProperties(bar, {
    clientWidth: { value: BAR_WIDTH },
    scrollLeft: {
      get: () => scrollLeft,
      set: (value: number) => {
        scrollLeft = value
      },
    },
  })
  screen.getAllByRole('tab').forEach((tab, index) =>
    Object.defineProperties(tab, {
      offsetLeft: { value: index * TAB_WIDTH },
      offsetWidth: { value: TAB_WIDTH },
    })
  )
  return bar
}

describe('StatusTabs', () => {
  it('ignores keys that do not move between folders', () => {
    const { onSelect } = renderTabs(STATUS_GROUPS[0])

    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), {
      key: 'a',
    })

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('scrolls the bar right until a folder past its end is whole', () => {
    const { rerenderAt } = renderTabs(STATUS_GROUPS[0])
    const bar = fakeLayout()

    rerenderAt(STATUS_GROUPS[4])

    expect(bar.scrollLeft).toBe(5 * TAB_WIDTH - BAR_WIDTH)
  })

  it('scrolls the bar back left to a folder before its start', () => {
    const { rerenderAt } = renderTabs(STATUS_GROUPS[0])
    const bar = fakeLayout()
    rerenderAt(STATUS_GROUPS[4])

    rerenderAt(STATUS_GROUPS[1])

    expect(bar.scrollLeft).toBe(TAB_WIDTH)
  })

  it('leaves the bar alone when the folder is already in sight', () => {
    const { rerenderAt } = renderTabs(STATUS_GROUPS[0])
    const bar = fakeLayout()

    rerenderAt(STATUS_GROUPS[1])

    expect(bar.scrollLeft).toBe(0)
  })
})
