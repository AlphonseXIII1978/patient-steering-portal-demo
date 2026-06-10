import { useMemo } from 'react'
import type { Employee } from '../../types'
import type { WellnessMileageResult } from '../../lib/benefitsData'
import { useTranslation } from '../../lib/i18n'
import { formatMutuelleCardNumber } from './MutuelleCardVisual'
import { WellnessMileageIcon } from './WellnessMileageIcon'

function wmProgressPct(mileage: WellnessMileageResult): number {
  const base: Record<string, number> = { explorer: 0, silver: 55, gold: 70, platinum: 85 }
  const nextBase: Record<string, number> = { explorer: 55, silver: 70, gold: 85 }
  const { tier, score, nextTier } = mileage
  if (!nextTier) return 100
  const span = nextBase[tier] - base[tier]
  if (span <= 0) return 100
  return Math.min(100, Math.max(0, ((score - base[tier]) / span) * 100))
}

interface HeroBenefitChipsProps {
  mileage: WellnessMileageResult
  employee: Employee
  onMileageOpen: () => void
  onMedicalOpen: () => void
}

export function HeroBenefitChips({
  mileage,
  employee,
  onMileageOpen,
  onMedicalOpen,
}: HeroBenefitChipsProps) {
  const { t } = useTranslation()
  const progress = useMemo(() => wmProgressPct(mileage), [mileage])
  const digits = formatMutuelleCardNumber(employee.mutuelleCardNumber).replace(/\s/g, '')
  const suffix = digits.slice(-4) || '2345'

  return (
    <div className="home-hero-cards" role="group" aria-label={t('home.benefitsOverview')}>
      <button
        type="button"
        className="home-hero-card home-hero-card--med"
        onClick={onMedicalOpen}
        aria-label={t('home.medicalCardAria', { suffix })}
      >
        <span className="home-hero-card__shine" aria-hidden="true" />
        <span className="home-hero-card__head">
          <span className="home-hero-card__brand">
            <span className="home-hero-card__eb" aria-hidden="true">
              EB
            </span>
            <span className="home-hero-card__kicker home-hero-card__kicker--med">
              {t('home.medCardShort')}
            </span>
          </span>
          <span className="home-hero-card__tp">{t('home.tiersPayantShort')}</span>
        </span>
        <span className="home-hero-card__pan">
          <span className="home-hero-card__pan-dots" aria-hidden="true">
            ····
          </span>
          <span className="home-hero-card__pan-last">{suffix}</span>
        </span>
        <span className="home-hero-card__foot">
          <span>{t('home.viewFullCard')}</span>
          <span className="home-hero-card__arrow" aria-hidden="true">
            →
          </span>
        </span>
      </button>

      <button
        type="button"
        className={`home-hero-card home-hero-card--wm home-hero-card--${mileage.tier}`}
        onClick={onMileageOpen}
        aria-label={t('home.wellnessMileageAria', {
          score: String(mileage.score),
          label: mileage.label,
        })}
      >
        <span className="home-hero-card__shine" aria-hidden="true" />
        <span className="home-hero-card__head">
          <span className="home-hero-card__brand">
            <WellnessMileageIcon variant="onDark" size={26} />
            <span className="home-hero-card__kicker">{t('home.wellnessMileage')}</span>
          </span>
          <span
            className="home-hero-card__streak"
            title={`${mileage.streakWeeks} ${t('home.wmStreakLabel')}`}
          >
            <span aria-hidden="true">🔥</span>
            {mileage.streakWeeks}
          </span>
        </span>
        <span className="home-hero-card__metrics">
          <span className="home-hero-card__score">
            {mileage.score.toLocaleString()}
            <span className="home-hero-card__unit">{t('home.wellnessMileageMilesUnit')}</span>
          </span>
          <span className={`home-hero-card__tier home-hero-card__tier--${mileage.tier}`}>
            {mileage.label}
          </span>
        </span>
        <span
          className="home-hero-card__track"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span className="home-hero-card__fill" style={{ width: `${progress}%` }} />
        </span>
      </button>
    </div>
  )
}
