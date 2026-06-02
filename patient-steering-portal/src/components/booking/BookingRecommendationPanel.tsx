import preferredNetworkJson from '@reference-data/providers/preferred-network.json'
import { useCareJourney } from '../../context/CareJourneyContext'
import { usePortal } from '../../context/PortalContext'
import { useTranslation } from '../../lib/i18n'
import type { BookingChannel, BookingDraft, TriageResult } from '../../types'

interface BookingRecommendationPanelProps {
  draft: BookingDraft
  triage?: TriageResult | null
  compact?: boolean
}

export function BookingRecommendationPanel({
  draft,
  triage,
  compact = false,
}: BookingRecommendationPanelProps) {
  const { updateBooking } = useCareJourney()
  const { locale } = usePortal()
  const { t } = useTranslation()

  const specialties = (
    preferredNetworkJson as { specialties: { id: string; labels: Record<string, string> }[] }
  ).specialties

  const modified =
    draft.specialtyModified ||
    (draft.suggestedSpecialtyId != null && draft.specialtyId !== draft.suggestedSpecialtyId)

  return (
    <section
      className={`doctolib-search${compact ? ' doctolib-search--compact' : ''}`}
      aria-labelledby="doctolib-search-heading"
    >
      <div className="doctolib-search__head">
        <h3 id="doctolib-search-heading" className="doctolib-search__title">
          {t('booking.doctolib.searchTitle')}
        </h3>
        {triage && (
          <p className="doctolib-search__lead">{t('booking.doctolib.fromSymptoms')}</p>
        )}
        {modified && (
          <span className="doctolib-search__badge">{t('booking.doctolib.modified')}</span>
        )}
      </div>

      {triage && !compact && (
        <p
          className="doctolib-search__summary prose"
          dangerouslySetInnerHTML={{
            __html: triage.summary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'),
          }}
        />
      )}

      <div className="doctolib-search__fields">
        <label className="wizard-field doctolib-field">
          <span>{t('booking.specialty')}</span>
          <select
            value={draft.specialtyId}
            onChange={(e) => {
              const specialtyId = e.target.value
              updateBooking({
                specialtyId,
                providerId: undefined,
                slotId: undefined,
                specialtyModified:
                  draft.suggestedSpecialtyId != null
                    ? specialtyId !== draft.suggestedSpecialtyId
                    : true,
              })
            }}
          >
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>
                {s.labels[locale] ?? s.labels.en}
              </option>
            ))}
          </select>
          {triage && (
            <span className="doctolib-field__hint">
              {t('booking.doctolib.suggested')}: {triage.specialtyLabel}
            </span>
          )}
        </label>

        <label className="wizard-field doctolib-field">
          <span>{t('booking.channelLabel')}</span>
          <select
            value={draft.channel}
            onChange={(e) =>
              updateBooking({
                channel: e.target.value as BookingChannel,
                providerId: undefined,
                slotId: undefined,
              })
            }
          >
            <option value="f2f">{t('booking.channel.f2f')}</option>
            <option value="video">{t('booking.channel.video')}</option>
            <option value="phone">{t('booking.channel.phone')}</option>
          </select>
        </label>

        <label className="wizard-field doctolib-field">
          <span>{t('booking.timing')}</span>
          <select
            value={draft.timing}
            onChange={(e) =>
              updateBooking({
                timing: e.target.value as 'asap' | 'specific',
                preferredDate: undefined,
                providerId: undefined,
                slotId: undefined,
              })
            }
          >
            <option value="asap">{t('booking.timingAsap')}</option>
            <option value="specific">{t('booking.timingSpecific')}</option>
          </select>
        </label>

        {draft.timing === 'specific' && (
          <label className="wizard-field doctolib-field">
            <span>{t('booking.doctolib.preferredDate')}</span>
            <input
              type="date"
              value={draft.preferredDate ?? ''}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) =>
                updateBooking({
                  preferredDate: e.target.value || undefined,
                  providerId: undefined,
                  slotId: undefined,
                })
              }
            />
          </label>
        )}
      </div>

      <div className="doctolib-search__mode">
        <span className="doctolib-search__mode-label">{t('booking.doctolib.mode')}</span>
        <div className="doctolib-mode-toggle" role="group" aria-label={t('booking.doctolib.mode')}>
          <button
            type="button"
            className={`doctolib-mode-btn${draft.intent === 'online' ? ' doctolib-mode-btn--active' : ''}`}
            onClick={() =>
              updateBooking({ intent: 'online', providerId: undefined, slotId: undefined })
            }
          >
            {t('booking.intentOnline')}
          </button>
          <button
            type="button"
            className={`doctolib-mode-btn${draft.intent === 'network_phone' ? ' doctolib-mode-btn--active' : ''}`}
            onClick={() =>
              updateBooking({
                intent: 'network_phone',
                providerId: undefined,
                slotId: undefined,
              })
            }
          >
            {t('booking.intentPhone')}
          </button>
        </div>
      </div>
    </section>
  )
}
