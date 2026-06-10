/** Maps routes to on-screen labels and assistant linkage copy (i18n keys). */
export interface ScreenMeta {
  id: string
  titleKey: string
  hintKey: string
  journeyStep?: 1 | 2 | 3
}

const ROUTES: { match: (path: string) => boolean; meta: ScreenMeta }[] = [
  {
    match: (p) => p === '/',
    meta: { id: 'home', titleKey: 'conversational.screen.home.title', hintKey: 'conversational.screen.home.hint' },
  },
  {
    match: (p) => p === '/symptom-checker',
    meta: {
      id: 'symptom-checker',
      titleKey: 'conversational.screen.symptoms.title',
      hintKey: 'conversational.screen.symptoms.hint',
      journeyStep: 1,
    },
  },
  {
    match: (p) => p === '/care-recommendation',
    meta: {
      id: 'care-recommendation',
      titleKey: 'conversational.screen.recommendation.title',
      hintKey: 'conversational.screen.recommendation.hint',
      journeyStep: 2,
    },
  },
  {
    match: (p) => p.startsWith('/providers/search'),
    meta: {
      id: 'provider-map',
      titleKey: 'map.screenTitle',
      hintKey: 'map.screenHint',
      journeyStep: 3,
    },
  },
  {
    match: (p) => p.startsWith('/appointments/book'),
    meta: {
      id: 'appointment-book',
      titleKey: 'conversational.screen.booking.title',
      hintKey: 'conversational.screen.booking.hint',
      journeyStep: 3,
    },
  },
  {
    match: (p) => p === '/digital-health/program',
    meta: {
      id: 'prevention-program',
      titleKey: 'digitalHealth.screenTitle',
      hintKey: 'digitalHealth.screenHint',
    },
  },
  {
    match: (p) => p === '/appointments',
    meta: {
      id: 'appointments',
      titleKey: 'conversational.screen.appointments.title',
      hintKey: 'conversational.screen.appointments.hint',
    },
  },
  {
    match: (p) => p === '/teleconsult',
    meta: {
      id: 'teleconsult',
      titleKey: 'conversational.screen.teleconsult.title',
      hintKey: 'conversational.screen.teleconsult.hint',
    },
  },
  {
    match: (p) => p === '/follow-up',
    meta: {
      id: 'follow-up',
      titleKey: 'conversational.screen.followUp.title',
      hintKey: 'conversational.screen.followUp.hint',
    },
  },
  {
    match: (p) => p === '/digital-health',
    meta: {
      id: 'digital-health',
      titleKey: 'conversational.screen.digital.title',
      hintKey: 'conversational.screen.digital.hint',
    },
  },
  {
    match: (p) => p === '/more',
    meta: { id: 'more', titleKey: 'conversational.screen.more.title', hintKey: 'conversational.screen.more.hint' },
  },
  {
    match: (p) => p === '/coverage',
    meta: {
      id: 'coverage',
      titleKey: 'conversational.screen.coverage.title',
      hintKey: 'conversational.screen.coverage.hint',
    },
  },
  {
    match: (p) => p === '/claims',
    meta: { id: 'claims', titleKey: 'conversational.screen.claims.title', hintKey: 'conversational.screen.claims.hint' },
  },
  {
    match: (p) => p === '/services',
    meta: {
      id: 'services',
      titleKey: 'conversational.screen.services.title',
      hintKey: 'conversational.screen.services.hint',
    },
  },
]

const FALLBACK: ScreenMeta = {
  id: 'generic',
  titleKey: 'conversational.screen.generic.title',
  hintKey: 'conversational.screen.generic.hint',
}

export function getScreenMeta(pathname: string): ScreenMeta {
  return ROUTES.find((r) => r.match(pathname))?.meta ?? FALLBACK
}
