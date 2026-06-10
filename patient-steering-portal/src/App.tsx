import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { PortalProvider } from './context/PortalContext'
import { CareJourneyProvider } from './context/CareJourneyContext'
import { ConversationProvider } from './context/ConversationContext'
import { ProfileProvider } from './context/ProfileContext'
import { PortalLayout } from './components/layout/PortalLayout'
import { HomePage } from './pages/HomePage'
import { SymptomCheckerPage } from './pages/SymptomCheckerPage'
import { CareRecommendationPage } from './pages/CareRecommendationPage'
import { CareTeamPage } from './pages/CareTeamPage'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { AppointmentBookPage } from './pages/AppointmentBookPage'
import { DigitalHealthPage } from './pages/DigitalHealthPage'
import { MorePage } from './pages/MorePage'
import { AccountPage } from './pages/AccountPage'
import { MyCoveragePage } from './pages/MyCoveragePage'
import { ClaimsPage } from './pages/ClaimsPage'
import { ServicesPage } from './pages/ServicesPage'
import { TopUpFlexiPage } from './pages/TopUpFlexiPage'
import { ContactPage } from './pages/ContactPage'
import { ProfilePage } from './pages/ProfilePage'
import { PlanDetailPage } from './pages/PlanDetailPage'
import { ProviderSearchPage } from './pages/ProviderSearchPage'
import { DigitalHealthProgramPage } from './pages/DigitalHealthProgramPage'
import { FollowUpPage } from './pages/FollowUpPage'
import { Teleconsult24Page } from './pages/Teleconsult24Page'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <PortalProvider>
        <ProfileProvider>
          <CareJourneyProvider>
            <ConversationProvider>
            <Routes>
              <Route element={<PortalLayout />}>
                <Route index element={<HomePage />} />
                <Route path="symptom-checker" element={<SymptomCheckerPage />} />
                <Route path="care-recommendation" element={<CareRecommendationPage />} />
                <Route path="care-team" element={<CareTeamPage />} />
                <Route path="orientation" element={<Navigate to="/care-team" replace />} />
                <Route path="appointments" element={<AppointmentsPage />} />
                <Route path="appointments/book" element={<AppointmentBookPage />} />
                <Route path="teleconsult" element={<Teleconsult24Page />} />
                <Route path="follow-up" element={<FollowUpPage />} />
                <Route path="providers/search" element={<ProviderSearchPage />} />
                <Route path="digital-health" element={<DigitalHealthPage />} />
                <Route path="digital-health/program" element={<DigitalHealthProgramPage />} />
                <Route path="more" element={<MorePage />} />
                <Route path="account" element={<AccountPage />} />
                <Route path="coverage" element={<MyCoveragePage />} />
                <Route path="claims" element={<ClaimsPage />} />
                <Route path="services" element={<ServicesPage />} />
                <Route path="top-up" element={<TopUpFlexiPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="plans/:planSlug" element={<PlanDetailPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
            </ConversationProvider>
          </CareJourneyProvider>
        </ProfileProvider>
      </PortalProvider>
    </BrowserRouter>
  )
}

export default App
