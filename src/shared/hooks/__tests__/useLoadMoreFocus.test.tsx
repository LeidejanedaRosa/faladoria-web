import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useLoadMoreFocus } from '../useLoadMoreFocus'

interface ListProps {
  items: string[]
  isFetchingNextPage?: boolean
  hasNextPage?: boolean
  withEndMessage?: boolean
}

const List = ({
  items,
  isFetchingNextPage = false,
  hasNextPage = false,
  withEndMessage = false,
}: ListProps) => {
  const { listRef, endRef, onLoadMore } = useLoadMoreFocus<HTMLUListElement>({
    count: items.length,
    isFetchingNextPage,
    hasNextPage,
  })
  return (
    <>
      <button type='button'>Outro</button>
      <ul ref={listRef} tabIndex={-1}>
        {items.map(item => (
          <li key={item} tabIndex={-1}>
            {item}
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <button type='button' onClick={() => onLoadMore(items.length)}>
          Mais
        </button>
      )}
      {withEndMessage && !hasNextPage && (
        <p ref={endRef} tabIndex={-1}>
          Fim
        </p>
      )}
    </>
  )
}

/** Presses "Mais" on a one-item list and leaves the next page loading. */
const startLoading = () => {
  const { rerender } = render(<List items={['a']} hasNextPage />)
  const button = screen.getByRole('button', { name: 'Mais' })
  button.focus()
  button.click()
  rerender(<List items={['a']} hasNextPage isFetchingNextPage />)
  return rerender
}

describe('useLoadMoreFocus', () => {
  it('moves focus to the first new item when the button leaves with the last page', () => {
    const rerender = startLoading()

    rerender(<List items={['a', 'b', 'c']} />)

    expect(screen.getByText('b')).toHaveFocus()
  })

  it('moves focus to the end message when the last page brings nothing', () => {
    const rerender = startLoading()

    rerender(<List items={['a']} withEndMessage />)

    expect(screen.getByText('Fim')).toHaveFocus()
  })

  it('falls back to the list when there is no end message', () => {
    const rerender = startLoading()

    rerender(<List items={['a']} />)

    expect(screen.getByRole('list')).toHaveFocus()
  })

  it('moves focus to the first new item while there are more pages too', () => {
    const rerender = startLoading()

    rerender(<List items={['a', 'b']} hasNextPage />)

    expect(screen.getByText('b')).toHaveFocus()
  })

  it('leaves focus where the person moved while the page was loading', () => {
    const rerender = startLoading()
    screen.getByRole('button', { name: 'Outro' }).focus()

    rerender(<List items={['a', 'b']} />)

    expect(screen.getByRole('button', { name: 'Outro' })).toHaveFocus()
  })
})
