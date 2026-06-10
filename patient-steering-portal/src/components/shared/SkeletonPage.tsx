import type { ReactNode } from 'react'
import { useTranslation } from '../../lib/i18n'
import { PageHeader } from '../ui/PageHeader'

interface SkeletonPageProps {
  pageKey:
    | 'symptomChecker'
    | 'careRecommendation'
    | 'appointments'
    | 'appointmentBook'
    | 'digitalHealth'
    | 'account'
  children?: ReactNode
}

export function SkeletonPage({ pageKey, children }: SkeletonPageProps) {
  const { t } = useTranslation()
  const base = `pages.${pageKey}`

  return (
    <div className="portal-page">
      <PageHeader
        title={t(`${base}.title`)}
        description={t(`${base}.description`)}
        badge={t(`${base}.badge`)}
      />
      <div className="skeleton-page-body">
        {children ?? (
          <div className="skeleton-placeholder" role="status">
            <p className="skeleton-placeholder-text">{t('common.comingSoon')}</p>
            <p className="skeleton-placeholder-note">{t('common.prototypeNote')}</p>
          </div>
        )}
      </div>
    </div>
  )
}
