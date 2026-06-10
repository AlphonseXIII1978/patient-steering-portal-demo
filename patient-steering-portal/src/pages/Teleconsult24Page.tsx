import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { MedicalSafetyBanner } from '../components/care/MedicalSafetyBanner'
import { useCareJourney } from '../context/CareJourneyContext'
import { useTranslation } from '../lib/i18n'
import type { TeleconsultChannel, TeleconsultService } from '../types'

const SERVICES: { id: TeleconsultService; icon: string }[] = [
  { id: 'gp', icon: '🩺' },
  { id: 'nurse', icon: '💬' },
  { id: 'pediatrics', icon: '🧸' },
]

const CHANNELS: TeleconsultChannel[] = ['video', 'phone']

function ComparisonTable() {
  const { t } = useTranslation()
  const rows = ['valueProp', 'consultant', 'specialties', 'timeframe', 'channel'] as const

  return (
    <section className="teleconsult-compare" aria-labelledby="teleconsult-compare-heading">
      <h2 id="teleconsult-compare-heading" className="teleconsult-compare__title">
        {t('teleconsult.compareTitle')}
      </h2>
      <div className="teleconsult-compare__grid" role="table">
        <div className="teleconsult-compare__row teleconsult-compare__row--head" role="row">
          <span role="columnheader" className="teleconsult-compare__cell teleconsult-compare__cell--label" />
          <span role="columnheader" className="teleconsult-compare__cell teleconsult-compare__cell--this">
            {t('teleconsult.compareThis')}
          </span>
          <span role="columnheader" className="teleconsult-compare__cell">
            {t('teleconsult.compareOther')}
          </span>
        </div>
        {rows.map((row) => (
          <div key={row} className="teleconsult-compare__row" role="row">
            <span className="teleconsult-compare__cell teleconsult-compare__cell--label" role="rowheader">
              {t(`teleconsult.compare.${row}.label`)}
            </span>
            <span className="teleconsult-compare__cell teleconsult-compare__cell--this" role="cell">
              {t(`teleconsult.compare.${row}.teleconsult`)}
            </span>
            <span className="teleconsult-compare__cell" role="cell">
              {t(`teleconsult.compare.${row}.booking`)}
            </span>
          </div>
        ))}
      </div>
      <Link to="/appointments/book" className="teleconsult-compare__switch">
        {t('teleconsult.switchToBooking')}
      </Link>
    </section>
  )
}

export function Teleconsult24Page() {
  const { t } = useTranslation()
  const { teleconsult, startTeleconsult, endTeleconsult, dismissTeleconsult } =
    useCareJourney()
  const [service, setService] = useState<TeleconsultService>('gp')
  const [channel, setChannel] = useState<TeleconsultChannel>('video')

  const sessionActive =
    teleconsult && (teleconsult.status === 'connecting' || teleconsult.status === 'in_call')

  return (
    <div className="portal-page portal-page--teleconsult">
      <PageHeader
        title={t('pages.teleconsult.title')}
        description={t('pages.teleconsult.description')}
        badge={t('pages.teleconsult.badge')}
      />
      <MedicalSafetyBanner compact />

      {!teleconsult && (
        <>
          <section className="teleconsult-hero" aria-labelledby="teleconsult-connect-heading">
            <div className="teleconsult-hero__badge">{t('teleconsult.availability')}</div>
            <h2 id="teleconsult-connect-heading" className="teleconsult-hero__title">
              {t('teleconsult.connectTitle')}
            </h2>
            <p className="teleconsult-hero__lead">{t('teleconsult.connectLead')}</p>

            <fieldset className="teleconsult-fieldset">
              <legend>{t('teleconsult.serviceLegend')}</legend>
              <div className="teleconsult-options">
                {SERVICES.map(({ id, icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={`teleconsult-option${service === id ? ' teleconsult-option--selected' : ''}`}
                    aria-pressed={service === id}
                    onClick={() => setService(id)}
                  >
                    <span className="teleconsult-option__icon" aria-hidden="true">{icon}</span>
                    <span className="teleconsult-option__label">{t(`teleconsult.service.${id}`)}</span>
                    <span className="teleconsult-option__hint">{t(`teleconsult.serviceHint.${id}`)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="teleconsult-fieldset">
              <legend>{t('teleconsult.channelLegend')}</legend>
              <div className="teleconsult-options teleconsult-options--channels">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`teleconsult-option teleconsult-option--channel${channel === ch ? ' teleconsult-option--selected' : ''}`}
                    aria-pressed={channel === ch}
                    onClick={() => setChannel(ch)}
                  >
                    <span className="teleconsult-option__icon" aria-hidden="true">
                      {ch === 'video' ? '🎥' : '📞'}
                    </span>
                    <span className="teleconsult-option__label">{t(`booking.channel.${ch}`)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              className="btn btn-primary teleconsult-connect-btn"
              onClick={() => startTeleconsult(service, channel)}
            >
              {t('teleconsult.connectCta')}
            </button>
            <p className="teleconsult-hero__note">{t('teleconsult.prescriptionNote')}</p>
          </section>

          <ComparisonTable />
        </>
      )}

      {sessionActive && (
        <section
          className={`teleconsult-session teleconsult-session--${teleconsult.status}`}
          role="status"
          aria-live="polite"
        >
          <div className="teleconsult-session__pulse" aria-hidden="true" />
          <h2 className="teleconsult-session__title">
            {teleconsult.status === 'connecting'
              ? t('teleconsult.connecting', {
                  service: t(`teleconsult.service.${teleconsult.service}`),
                })
              : t('teleconsult.inCall', {
                  service: t(`teleconsult.service.${teleconsult.service}`),
                })}
          </h2>
          <p className="teleconsult-session__meta">
            {t(`booking.channel.${teleconsult.channel}`)} · {t('teleconsult.sessionPrototype')}
          </p>
          {teleconsult.status === 'in_call' && (
            <button type="button" className="btn btn-primary" onClick={endTeleconsult}>
              {t('teleconsult.endCall')}
            </button>
          )}
        </section>
      )}

      {teleconsult?.status === 'completed' && (
        <section className="teleconsult-session teleconsult-session--completed" role="status">
          <h2 className="teleconsult-session__title">{t('teleconsult.completedTitle')}</h2>
          <p className="teleconsult-session__meta">{t('teleconsult.completedLead')}</p>
          <div className="teleconsult-session__actions">
            <Link to="/follow-up" className="btn btn-primary">
              {t('teleconsult.completedFollowUp')}
            </Link>
            <button type="button" className="btn btn-secondary" onClick={dismissTeleconsult}>
              {t('teleconsult.newSession')}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
