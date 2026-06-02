import { Navigate } from 'react-router-dom'

/** Legacy route — hub lives at /more */
export function AccountPage() {
  return <Navigate to="/more" replace />
}
