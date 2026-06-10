import type { Provider } from '../types'

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function isNationwideProvider(p: Provider): boolean {
  return (
    p.tier === 'digital' ||
    p.tier === 'urgent' ||
    /online|hotline|téléconsult|teleconsult/i.test(p.address)
  )
}

export function distanceKmForProvider(
  p: Provider,
  home: { lat: number; lng: number }
): number {
  if (isNationwideProvider(p)) return 0
  if (p.lat == null || p.lng == null) return 999
  return Math.round(haversineKm(home.lat, home.lng, p.lat, p.lng) * 10) / 10
}

/** Map pin coordinates — digital/near-home providers cluster at member location */
export function mapCoordsForProvider(
  p: Provider,
  home: { lat: number; lng: number },
  indexAmongNationwide: number
): { lat: number; lng: number } {
  if (isNationwideProvider(p)) {
    const ring = indexAmongNationwide % 4
    const offsets = [
      { lat: 0.014, lng: 0.01 },
      { lat: 0.008, lng: -0.012 },
      { lat: -0.01, lng: 0.014 },
      { lat: -0.014, lng: -0.008 },
    ]
    const o = offsets[ring]
    return { lat: home.lat + o.lat, lng: home.lng + o.lng }
  }
  if (p.lat == null || p.lng == null) return home
  const dist = haversineKm(home.lat, home.lng, p.lat, p.lng)
  if (dist < 0.6) {
    return { lat: p.lat + 0.007, lng: p.lng + 0.005 }
  }
  return { lat: p.lat, lng: p.lng }
}

export type MapPinKind = 'home' | 'digital' | 'local'

/** Stable overlay positions so pins stay readable on the OSM embed */
export function overlayPositionForPin(
  kind: MapPinKind,
  index: number
): { left: string; top: string } {
  if (kind === 'home') return { left: '50%', top: '56%' }
  if (kind === 'digital') {
    const spots = [
      { left: 68, top: 28 },
      { left: 74, top: 42 },
      { left: 62, top: 36 },
    ]
    const s = spots[index % spots.length]
    return { left: `${s.left}%`, top: `${s.top}%` }
  }
  const spots = [
    { left: 34, top: 66 },
    { left: 40, top: 50 },
    { left: 28, top: 44 },
    { left: 52, top: 72 },
  ]
  const s = spots[index % spots.length]
  return { left: `${s.left}%`, top: `${s.top}%` }
}

/** Google Maps embed — same pattern as advisor contact map in this project */
export function streetMapEmbedUrl(home: { lat: number; lng: number }, locale = 'en'): string {
  const lang = locale.startsWith('fr') ? 'fr' : 'en'
  const q = `${home.lat},${home.lng}`
  return `https://maps.google.com/maps?q=${q}&hl=${lang}&z=15&output=embed`
}
