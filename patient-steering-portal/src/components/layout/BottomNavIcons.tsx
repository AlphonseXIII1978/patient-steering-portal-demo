import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

export function IconHome(props: IconProps) {
  return (
    <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconAppointments(props: IconProps) {
  return (
    <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="12" cy="15" r="1.5" fill="currentColor" />
    </svg>
  )
}

export function IconAssistant(props: IconProps) {
  return (
    <svg {...props} width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 8a7 7 0 0 1 14 0v5a2 2 0 0 1-2 2h-1.5l-2.5 2.5V15H7a2 2 0 0 1-2-2V8z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="10.5" r="1" fill="currentColor" />
      <circle cx="12" cy="10.5" r="1" fill="currentColor" />
      <circle cx="14.5" cy="10.5" r="1" fill="currentColor" />
    </svg>
  )
}

export function IconDigitalHealth(props: IconProps) {
  return (
    <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4a8 8 0 1 0 8 8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path d="M12 8v4M10 14h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M18 4l2-2M20 8h3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

export function IconMore(props: IconProps) {
  return (
    <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

export const BOTTOM_NAV_ROUTES = [
  { id: 'home' as const, to: '/', end: true, Icon: IconHome },
  { id: 'appointments' as const, to: '/appointments', end: false, Icon: IconAppointments },
  { id: 'digitalHealth' as const, to: '/digital-health', end: false, Icon: IconDigitalHealth },
  { id: 'more' as const, to: '/more', end: false, Icon: IconMore },
] as const
