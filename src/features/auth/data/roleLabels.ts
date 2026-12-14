import type { UserRole } from '../services/authApi'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administração',
  assistant: 'Assistente',
  manager: 'Gestão de saúde',
}
