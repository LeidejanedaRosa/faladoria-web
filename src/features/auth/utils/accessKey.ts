import type { SessionUser } from '../services/authApi'

/**
 * What decides which data a person may see: who they are, their role and their cities. Two equal
 * keys see the same data; the name or an expiring password does not change it.
 */
export const accessKey = ({ id, role, assignedCities }: SessionUser) =>
  JSON.stringify([
    id,
    role,
    assignedCities.map(({ city, state }) => `${city}/${state}`).sort(),
  ])
