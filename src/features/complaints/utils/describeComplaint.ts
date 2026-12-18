import { COMPLAINTS_CONTENT as content } from '../data/complaintsContent'
import type { ComplaintSummary } from '../services/complaintsApi'

/** The curated title once the team classified the case; before that, the person's own words. */
export const titleOf = (complaint: ComplaintSummary) =>
  complaint.curatedData?.title ??
  (complaint.rawMessage ? `“${complaint.rawMessage}”` : '')

/** The curated city, or the one the person informed while the case is still unclassified. */
export const placeOf = (complaint: ComplaintSummary) => {
  const place = complaint.curatedData ?? complaint.informedLocation
  return place ? `${place.city}/${place.state}` : content.noPlace
}

/** Who has the case, as the reader sees it: themself, a colleague, or nobody yet. */
export const assigneeOf = (complaint: ComplaintSummary, viewerId: string) => {
  if (!complaint.assignedTo) return content.nobodyYet
  if (complaint.assignedTo === viewerId) return content.you
  return complaint.assignedToName ?? content.nobodyYet
}
