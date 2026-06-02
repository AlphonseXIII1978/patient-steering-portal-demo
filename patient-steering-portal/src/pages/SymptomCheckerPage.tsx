import { PageHeader } from '../components/ui/PageHeader'
import { SymptomCheckerWizard } from '../components/symptom/SymptomCheckerWizard'
import { JourneyStrip } from '../components/shared/JourneyStrip'
import { useTranslation } from '../lib/i18n'

export function SymptomCheckerPage() {
  const { t } = useTranslation()

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.symptomChecker.title')}
        description={t('pages.symptomChecker.description')}
        badge={t('pages.symptomChecker.badge')}
      />
      <JourneyStrip />
      <SymptomCheckerWizard />
    </div>
  )
}
