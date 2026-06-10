import { Navigate } from 'react-router-dom'

/** Legacy route — booking is step 1 after symptom check */
export function CareRecommendationPage() {
  return <Navigate to="/appointments/book" replace />
}
