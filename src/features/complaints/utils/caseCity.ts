import type { ComplaintSummary, ServedCity } from '../services/complaintsApi'

/** Where the case is handled: the city moderation set, else the one the person named. The API
 * checks who may hold the case against this same city. */
export const caseCityOf = ({
  curatedData,
  informedLocation,
}: ComplaintSummary): ServedCity | undefined => {
  const place = curatedData ?? informedLocation
  return place && { city: place.city, state: place.state }
}
