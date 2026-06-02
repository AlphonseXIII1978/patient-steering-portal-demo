import { useMemo } from 'react'
import type { Provider } from '../../types'
import { getMemberProfile } from '../../lib/careData'
import {
  isNationwideProvider,
  streetMapEmbedUrl,
  overlayPositionForPin,
  type MapPinKind,
} from '../../lib/careGeo'
import { useTranslation } from '../../lib/i18n'

interface AlanMapViewProps {
  providers: Provider[]
  selectedId?: string
  onSelect: (providerId: string) => void
}

export function AlanMapView({ providers, selectedId, onSelect }: AlanMapViewProps) {
  const { t, locale } = useTranslation()
  const member = getMemberProfile()
  const home = member.steeringPreferences.homeGeo ?? { lat: 48.8698, lng: 2.3312 }
  const maxMapKm = member.steeringPreferences.maxTravelKm + 5

  const visible = useMemo(
    () =>
      providers.filter(
        (p) =>
          p.lat != null &&
          p.lng != null &&
          (isNationwideProvider(p) || p.distanceKm <= maxMapKm)
      ),
    [providers, maxMapKm]
  )

  const embedUrl = useMemo(
    () => streetMapEmbedUrl(home, locale),
    [home.lat, home.lng, locale]
  )

  const pinLayouts = useMemo(() => {
    let digitalIdx = 0
    let localIdx = 0
    return visible.map((p) => {
      const kind: MapPinKind = isNationwideProvider(p) ? 'digital' : 'local'
      const index = kind === 'digital' ? digitalIdx++ : localIdx++
      return { provider: p, pos: overlayPositionForPin(kind, index) }
    })
  }, [visible])

  const homePos = overlayPositionForPin('home', 0)

  if (visible.length === 0) {
    return (
      <p className="alan-map-empty" role="status">
        {t('map.empty')}
      </p>
    )
  }

  return (
    <div className="alan-map">
      <div className="alan-map-stage">
        <iframe
          className="alan-map-frame"
          title={t('map.canvasAria')}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="alan-map-overlay" aria-hidden="true">
          <div className="alan-map-shade" />
        </div>
        <div className="alan-map-pins" role="group" aria-label={t('map.canvasAria')}>
          <span className="alan-map-you" style={homePos} title={t('map.you')}>
            <span className="alan-map-you-dot" aria-hidden="true" />
            <span className="alan-map-you-label">{t('map.youShort')}</span>
          </span>
          {pinLayouts.map(({ provider: p, pos }) => (
            <button
              key={p.providerId}
              type="button"
              className={`alan-map-pin${selectedId === p.providerId ? ' alan-map-pin--active' : ''}${p.promoted ? ' alan-map-pin--preferred' : ''}${isNationwideProvider(p) ? ' alan-map-pin--digital' : ''}`}
              style={pos}
              title={p.name}
              aria-pressed={selectedId === p.providerId}
              onClick={() => onSelect(p.providerId)}
            >
              <span className="alan-map-pin-dot" aria-hidden="true" />
              <span className="alan-map-pin-label">{p.reimbursementPct ?? 80}%</span>
            </button>
          ))}
        </div>
        <p className="alan-map-legend">{t('map.legendReimb')}</p>
      </div>

      <ul className="alan-map-list">
        {visible.map((p) => {
          const slot = p.slots[0]
          const distanceLabel = isNationwideProvider(p)
            ? t('map.nationwide')
            : `${p.distanceKm} km`
          const tierLabel = p.promoted ? t('map.preferred') : t('map.network')
          return (
            <li key={p.providerId}>
              <button
                type="button"
                className={`alan-map-card${selectedId === p.providerId ? ' alan-map-card--active' : ''}`}
                onClick={() => onSelect(p.providerId)}
              >
                <div className="alan-map-card-head">
                  <strong>{p.name}</strong>
                  <span className="alan-map-reimb">{p.reimbursementPct ?? 80}%</span>
                </div>
                <span className="alan-map-meta">
                  {[distanceLabel, `${p.rating}★`, tierLabel].join(' · ')}
                </span>
                {slot ? (
                  <span className="alan-map-slot">
                    {t('map.nextSlot')}: {slot.date} {slot.time}
                  </span>
                ) : (
                  <span className="alan-map-slot alan-map-slot--muted">{t('map.phoneOnly')}</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
