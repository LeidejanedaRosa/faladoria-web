import { useState } from 'react'

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { useRecoveryFocus } from '../useRecoveryFocus'

type Outcome = 'loaded' | 'failed' | 'gone'

/** A screen whose retry ends in `outcome`. The target wraps everything, as on the panel home. */
const Screen = ({ outcome }: { outcome: Outcome }) => {
  const [state, setState] = useState<Outcome>('failed')
  const { targetRef, isRetrying, retry } = useRecoveryFocus<HTMLDivElement>(
    async () => {
      setState(outcome)
      return { isSuccess: outcome === 'loaded' }
    }
  )

  return (
    <div ref={targetRef} tabIndex={-1} data-testid='target'>
      {isRetrying || state === 'failed' ? (
        <button type='button' onClick={() => void retry()}>
          {isRetrying ? 'Retrying' : 'Retry'}
        </button>
      ) : (
        <p>{state}</p>
      )}
    </div>
  )
}

const retryUntil = async (outcome: Outcome) => {
  render(<Screen outcome={outcome} />)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
}

describe('useRecoveryFocus', () => {
  it('moves the focus to the content a retry brought', async () => {
    await retryUntil('loaded')

    expect(await screen.findByText('loaded')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('target')).toHaveFocus())
  })

  it('leaves the focus on the button when the retry fails and can be tried again', async () => {
    await retryUntil('failed')

    expect(await screen.findByRole('button', { name: 'Retry' })).toHaveFocus()
  })

  it('moves the focus to the explanation when a failure takes the button away', async () => {
    await retryUntil('gone')

    expect(await screen.findByText('gone')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('target')).toHaveFocus())
  })

  it('does the same when the click did not focus the button, as in Safari', async () => {
    render(<Screen outcome='gone' />)
    // fireEvent, unlike userEvent, leaves the focus where it was: on the body.
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('gone')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('target')).toHaveFocus())
  })
})
