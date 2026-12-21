import type { ComponentProps } from 'react'

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { LoadMore } from '../LoadMore'

const renderLoadMore = (
  props: Partial<ComponentProps<typeof LoadMore>> = {}
) => {
  const onLoadMore = vi.fn()
  render(
    <LoadMore
      label='Carregar mais'
      loadingText='Carregando…'
      errorMessage='Não foi possível carregar mais.'
      hasFailed={false}
      isLoading={false}
      onLoadMore={onLoadMore}
      {...props}
    />
  )
  return onLoadMore
}

describe('LoadMore', () => {
  it('asks for the next page, with no notice while nothing failed', async () => {
    const onLoadMore = renderLoadMore()

    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }))

    expect(onLoadMore).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces a failure and retries on the same button', async () => {
    const onLoadMore = renderLoadMore({ hasFailed: true })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar mais.'
    )
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }))

    expect(onLoadMore).toHaveBeenCalledOnce()
  })

  it('drops the notice while the retry runs', () => {
    renderLoadMore({ hasFailed: true, isLoading: true })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
