import { useTranslation } from '../../lib/i18n'

type StatusVariant = 'success' | 'warning' | 'info' | 'neutral' | 'danger'

const VARIANT_MAP: Record<string, StatusVariant> = {
  Active: 'success',
  Approved: 'success',
  Paid: 'success',
  'In Review': 'info',
  Submitted: 'info',
  'Pending Documents': 'warning',
  Denied: 'danger',
  Enrolled: 'success',
  Pending: 'warning',
  'Pending enrollment': 'warning',
  Verified: 'success',
}

interface StatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const { ts } = useTranslation()
  const variant = VARIANT_MAP[status] ?? 'neutral'
  return (
    <span
      className={`status-badge status-badge--${variant} status-badge--${size}`}
      role="status"
    >
      {ts(status)}
    </span>
  )
}
