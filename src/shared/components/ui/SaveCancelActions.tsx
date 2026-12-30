import { Button } from './Button'

interface SaveCancelActionsProps {
  isSaving: boolean
  onCancel: () => void
  labels: { save: string; saving: string; cancel: string }
}

/** The two buttons that close an edit made in the row itself. */
export const SaveCancelActions = ({
  isSaving,
  onCancel,
  labels,
}: SaveCancelActionsProps) => (
  <div className='flex flex-wrap gap-3'>
    <Button type='submit' isLoading={isSaving} loadingText={labels.saving}>
      {labels.save}
    </Button>
    <Button variant='secondary' onClick={onCancel}>
      {labels.cancel}
    </Button>
  </div>
)
