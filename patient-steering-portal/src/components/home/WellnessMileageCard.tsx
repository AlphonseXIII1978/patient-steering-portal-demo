import { useMemo } from 'react'
import type { WellnessMileageResult, WellnessMileageTier } from '../../lib/benefitsData'
import { useTranslation } from '../../lib/i18n'
import { WellnessMileageIcon } from './WellnessMileageIcon'

interface WellnessMileageCardProps {
  mileage: WellnessMileageResult
  onOpen: () => void
  variant?: 'default' | 'compact'
}

export function WellnessMileageCard({
  mileage,
  onOpen,
  variant = 'default',
}: WellnessMileageCardProps) {
  const compact = variant === 'compact'
  const { t } = useTranslation()

  const wmTierLabel = (tier: WellnessMileageTier) =>
    t(`home.wellnessMileageTier${tier.charAt(0).toUpperCase()}${tier.slice(1)}`)

  const wmProgressPct = useMemo(() => {
    const base: Record<string, number> = { explorer: 0, silver: 55, gold: 70, platinum: 85 }
    const nextBase: Record<string, number> = { explorer: 55, silver: 70, gold: 85 }
    const { tier, score, nextTier } = mileage
    if (!nextTier) return 100
    const span = nextBase[tier] - base[tier]
    if (span <= 0) return 100
    return Math.min(100, Math.max(0, ((score - base[tier]) / span) * 100))
  }, [mileage])

  const progressLabel =
    mileage.nextTier && mileage.milesToNextTier != null
      ? t('home.wellnessMileageMilesToNext', {
          miles: String(mileage.milesToNextTier),
          tier: wmTierLabel(mileage.nextTier),
        })
      : t('home.wmAtTopTier')

  return (
    <button
      type="button"
      className={`home-wm-card home-wm-card--${mileage.tier}${compact ? ' home-wm-card--compact' : ''}`}
      onClick={onOpen}
      aria-label={t('home.wellnessMileageAria', {
        score: String(mileage.score),
        label: mileage.label,
      })}
    >
      <div className="home-wm-card-shine" aria-hidden="true" />
      <div className="home-wm-card-top">
        <p className="home-wm-card-program">
          {compact ? t('home.wellnessMileage') : t('home.wellnessMileageProgram')}
        </p>
        {!compact && (
          <span
            className="home-wm-streak"
            aria-label={`${mileage.streakWeeks} ${t('home.wmStreakLabel')}`}
          >
            <span aria-hidden="true">🔥</span>
            {mileage.streakWeeks}
          </span>
        )}
        {compact && (
          <span
            className="home-wm-streak home-wm-streak--compact"
            title={`${mileage.streakWeeks} ${t('home.wmStreakLabel')}`}
            aria-label={`${mileage.streakWeeks} ${t('home.wmStreakLabel')}`}
          >
            <span aria-hidden="true">🔥</span>
            {mileage.streakWeeks}
          </span>
        )}
      </div>
      <div className="home-wm-card-body">
        <WellnessMileageIcon
          variant="onDark"
          size={compact ? 28 : 40}
          className="home-wm-card-badge"
        />
        <div className="home-wm-card-stats">
          <p className="home-wm-card-miles">
            {mileage.score.toLocaleString()}
            <span>{t('home.wellnessMileageMilesUnit')}</span>
          </p>
          <span className={`home-wm-card-tier home-wm-card-tier--${mileage.tier}`}>
            {mileage.label}
          </span>
        </div>
      </div>
      <div className="home-wm-progress">
        <div
          className="home-wm-progress-track"
          role="progressbar"
          aria-label={progressLabel}
          aria-valuenow={Math.round(wmProgressPct)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="home-wm-progress-fill" style={{ width: `${wmProgressPct}%` }} />
        </div>
        {!compact &&
          (mileage.nextTier && mileage.milesToNextTier != null ? (
            <span className="home-wm-progress-note">{progressLabel}</span>
          ) : (
            <span className="home-wm-progress-note">{t('home.wmAtTopTier')}</span>
          ))}
      </div>
      <span className="home-wm-card-cta">
        {compact ? t('home.tapForDetails') : t('home.wellnessMileageViewProgram')}
      </span>
    </button>
  )
}
