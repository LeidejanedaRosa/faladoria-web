import { useListActions } from '@shared/hooks/useListActions'

import { SERVICE_AREAS_CONTENT } from '../data/serviceAreasContent'
import type { ServiceArea } from '../services/serviceAreasApi'
import { STALE_LIST_CODES } from '../utils/serviceAreaErrorMessage'
import {
  useReactivateServiceArea,
  useRemoveServiceArea,
} from './useServiceAreaMutations'

const { removeDialog, row } = SERVICE_AREAS_CONTENT

export const useServiceAreaActions = () =>
  useListActions<ServiceArea>({
    remove: useRemoveServiceArea(),
    reactivate: useReactivateServiceArea(),
    removedMessage: ({ city, state }) => removeDialog.removed(city, state),
    reactivatedMessage: ({ city, state }) => row.reactivated(city, state),
    staleCodes: STALE_LIST_CODES,
  })
