import { Navigate } from 'react-router-dom'
import { CareTeamView } from '../components/care/CareTeamView'
import { JourneyStrip } from '../components/shared/JourneyStrip'
import { MedicalSafetyBanner } from '../components/care/MedicalSafetyBanner'
import { PageHeader } from '../components/ui/PageHeader'
import { useCareJourney } from '../context/CareJourneyContext'
import { useTranslation } from '../lib/i18n'

export function CareTeamPage() {
  const { triage } = useCareJourney()
  const { t } = useTranslation()

  if (!triage) {
    return <Navigate to="/symptom-checker" replace />
  }

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.careTeam.title')}
        description={t('pages.careTeam.description')}
        badge={t('pages.careTeam.badge')}
      />
      <MedicalSafetyBanner compact />
      <JourneyStrip />
      <CareTeamView />
    </div>
  )
}
