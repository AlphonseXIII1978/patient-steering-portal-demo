import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getDemoEmployee } from '../../lib/benefitsData'
import type { WellnessMileageResult, WellnessMileageTier } from '../../lib/benefitsData'
import { useTranslation } from '../../lib/i18n'
import { WellnessMileageIcon } from './WellnessMileageIcon'

interface WellnessMileageModalProps {
  open: boolean
  onClose: () => void
  mileage: WellnessMileageResult
}

const TIER_ORDER: WellnessMileageTier[] = ['explorer', 'silver', 'gold', 'platinum']

const TIER_RANGES: Record<WellnessMileageTier, string> = {
  explorer: '0–54',
  silver: '55–69',
  gold: '70–84',
  platinum: '85–100',
}

function tierLabelKey(tier: WellnessMileageTier): string {
  return `home.wellnessMileageTier${tier.charAt(0).toUpperCase()}${tier.slice(1)}`
}

export function WellnessMileageModal({ open, onClose, mileage }: WellnessMileageModalProps) {
  const { t } = useTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)
  const employee = getDemoEmployee()

  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const tierIndex = TIER_ORDER.indexOf(mileage.tier)
  const tierThresholds: Record<WellnessMileageTier, number> = {
    explorer: 0,
    silver: 55,
    gold: 70,
    platinum: 85,
  }
  const progressWithinTier =
    mileage.tier === 'platinum'
      ? 100
      : ((mileage.score - tierThresholds[mileage.tier]) /
          (tierThresholds[TIER_ORDER[tierIndex + 1]!] - tierThresholds[mileage.tier])) *
        100

  const completedCount = mileage.challenges.filter((c) => c.done).length

  return (
    <div className="modal-overlay modal-overlay--wm" role="presentation" onClick={onClose}>
      <div
        className="modal modal--wellness-mileage"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wellness-mileage-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wm-passport-header">
          <div className="wm-passport-brand">
            <span className="wm-passport-logo" aria-hidden="true">
              <WellnessMileageIcon variant="onGold" size={44} />
            </span>
            <div>
              <p className="wm-passport-program">{t('home.wellnessMileageProgram')}</p>
              <h2 id="wellness-mileage-modal-title">{t('home.wellnessMileageTagline')}</h2>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="wm-passport-close"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </div>

        <div className="wm-passport-card">
          <div className="wm-passport-card-shine" aria-hidden="true" />
          <div className="wm-passport-card-top">
            <span className="wm-passport-member-label">{t('home.wellnessMileageMember')}</span>
            <span className={`wm-passport-tier wm-passport-tier--${mileage.tier}`}>
              {mileage.label}
            </span>
          </div>
          <div className="wm-passport-card-figures">
            <p className="wm-passport-miles">
              {mileage.score.toLocaleString()}
              <span>{t('home.wellnessMileageMilesUnit')}</span>
            </p>
            <span className="wm-passport-streak">
              <span className="wm-passport-streak-flame" aria-hidden="true">
                🔥
              </span>
              <strong>{mileage.streakWeeks}</strong>
              {t('home.wmStreakLabel')}
            </span>
          </div>
          <p className="wm-passport-member-id">
            {employee.firstName} {employee.lastName} · {employee.employeeId}
          </p>
          {mileage.nextTier && mileage.milesToNextTier != null && (
            <div className="wm-passport-progress">
              <div className="wm-passport-progress-labels">
                <span>{mileage.label}</span>
                <span>
                  {t('home.wellnessMileageMilesToNext', {
                    miles: String(mileage.milesToNextTier),
                    tier: t(tierLabelKey(mileage.nextTier)),
                  })}
                </span>
              </div>
              <div
                className="wm-passport-progress-track"
                role="progressbar"
                aria-valuenow={Math.round(progressWithinTier)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`wm-passport-progress-fill wm-passport-progress-fill--${mileage.tier}`}
                  style={{ width: `${Math.min(100, progressWithinTier)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="wm-passport-body">
          {mileage.nextAction && (
            <Link to={mileage.nextAction.href} className="wm-next-action" onClick={onClose}>
              <div className="wm-next-action-text">
                <span className="wm-next-action-kicker">{t('home.wmNextActionLabel')}</span>
                <strong>{mileage.nextAction.title}</strong>
              </div>
              <span className="wm-next-action-reward">
                {t('home.wmChallengeReward', { miles: String(mileage.nextAction.rewardMiles) })}
              </span>
              <span className="wm-next-action-go" aria-hidden="true">
                →
              </span>
            </Link>
          )}

          <div className="wm-passport-section-head">
            <h3 className="wm-passport-section">{t('home.wmChallengesTitle')}</h3>
            <span className="wm-passport-section-count">
              {completedCount}/{mileage.challenges.length}
            </span>
          </div>
          <p className="wm-passport-desc">{t('home.wmChallengesSub')}</p>
          <ul className="wm-challenge-list">
            {mileage.challenges.map((c) => (
              <li key={c.id} className={`wm-challenge${c.done ? ' wm-challenge--done' : ''}`}>
                <span className="wm-challenge-check" aria-hidden="true">
                  {c.done ? '✓' : '○'}
                </span>
                <div className="wm-challenge-body">
                  <div className="wm-challenge-row">
                    <strong className="wm-challenge-title">{c.title}</strong>
                    <span className="wm-challenge-reward">
                      {c.done
                        ? t('home.wmChallengeDone')
                        : t('home.wmChallengeReward', { miles: String(c.rewardMiles) })}
                    </span>
                  </div>
                  <p className="wm-challenge-desc">{c.desc}</p>
                  {!c.done && (
                    <Link to={c.href} className="wm-challenge-cta" onClick={onClose}>
                      {c.ctaLabel} →
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <h3 className="wm-passport-section">{t('home.wmRewardsTitle')}</h3>
          <p className="wm-passport-desc">{t('home.wmRewardsSub')}</p>
          <ol className="wm-reward-ladder">
            {mileage.tierPerks.map((perk) => {
              const isCurrent = perk.tier === mileage.tier
              const isAchieved = TIER_ORDER.indexOf(perk.tier) <= tierIndex
              const isNext = perk.tier === mileage.nextTier
              return (
                <li
                  key={perk.tier}
                  className={`wm-reward-step wm-reward-step--${perk.tier}${
                    isCurrent ? ' wm-reward-step--current' : ''
                  }${isAchieved ? ' wm-reward-step--achieved' : ''}`}
                >
                  <div className="wm-reward-step-head">
                    <span className="wm-reward-step-badge">{t(tierLabelKey(perk.tier))}</span>
                    <span className="wm-reward-step-range">
                      {TIER_RANGES[perk.tier]} {t('home.wellnessMileageMilesUnit')}
                    </span>
                    {isCurrent && (
                      <span className="wm-reward-step-flag wm-reward-step-flag--now">
                        {t('home.wmPerkCurrent')}
                      </span>
                    )}
                    {isNext && (
                      <span className="wm-reward-step-flag wm-reward-step-flag--next">
                        {t('home.wmPerkNext')}
                      </span>
                    )}
                  </div>
                  <p className="wm-reward-step-perk">{perk.label}</p>
                </li>
              )
            })}
          </ol>

          <p className="wm-passport-footnote">{t('home.wellnessMileageModalNote')}</p>
        </div>

        <footer className="wm-passport-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('common.close')}
          </button>
        </footer>
      </div>
    </div>
  )
}
