import { Button } from './Button'

interface LoadMoreProps {
  label: string
  loadingText: string
  errorMessage: string
  hasFailed: boolean
  isLoading: boolean
  onLoadMore: () => void
}

/** The same button loads and retries, so it never leaves and keeps the focus when a page fails. */
export const LoadMore = ({
  label,
  loadingText,
  errorMessage,
  hasFailed,
  isLoading,
  onLoadMore,
}: LoadMoreProps) => (
  <div className='flex flex-col items-start gap-3'>
    {hasFailed && !isLoading && (
      <p role='alert' className='text-base text-red-800'>
        {errorMessage}
      </p>
    )}
    <Button
      variant='secondary'
      isLoading={isLoading}
      loadingText={loadingText}
      onClick={onLoadMore}
    >
      {label}
    </Button>
  </div>
)
