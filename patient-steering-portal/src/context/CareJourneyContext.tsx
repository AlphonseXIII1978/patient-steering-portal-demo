import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getSeedAppointments } from '../lib/careData'
import type { BookedAppointment, BookingDraft, TriageResult } from '../types'

const STORAGE_KEY = 'eb-patient-journey-v1'

interface StoredState {
  triage: TriageResult | null
  booking: BookingDraft | null
  appointments: BookedAppointment[]
}

interface CareJourneyContextValue {
  triage: TriageResult | null
  setTriage: (result: TriageResult | null) => void
  booking: BookingDraft | null
  setBooking: (draft: BookingDraft | null) => void
  updateBooking: (patch: Partial<BookingDraft>) => void
  appointments: BookedAppointment[]
  addAppointment: (apt: BookedAppointment) => void
  cancelAppointment: (id: string) => void
}

const defaultBooking: BookingDraft = {
  intent: 'online',
  specialtyId: 'general-practice',
  channel: 'video',
  timing: 'asap',
}

function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as StoredState
  } catch {
    /* ignore */
  }
  return {
    triage: null,
    booking: null,
    appointments: getSeedAppointments(),
  }
}

function persist(state: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

const CareJourneyContext = createContext<CareJourneyContextValue | null>(null)

export function CareJourneyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadState())

  const setTriage = useCallback((triage: TriageResult | null) => {
    setState((prev) => {
      const booking: BookingDraft | null = triage
        ? {
            ...defaultBooking,
            specialtyId: triage.specialtyId,
            suggestedSpecialtyId: triage.specialtyId,
            specialtyModified: false,
            channel: triage.recommendedChannels[0] ?? 'video',
          }
        : prev.booking
      const next = { ...prev, triage, booking: triage ? booking : prev.booking }
      persist(next)
      return next
    })
  }, [])

  const setBooking = useCallback((booking: BookingDraft | null) => {
    setState((prev) => {
      const next = { ...prev, booking }
      persist(next)
      return next
    })
  }, [])

  const updateBooking = useCallback((patch: Partial<BookingDraft>) => {
    setState((prev) => {
      const booking = { ...(prev.booking ?? defaultBooking), ...patch }
      const next = { ...prev, booking }
      persist(next)
      return next
    })
  }, [])

  const addAppointment = useCallback((apt: BookedAppointment) => {
    setState((prev) => {
      const next = { ...prev, appointments: [apt, ...prev.appointments] }
      persist(next)
      return next
    })
  }, [])

  const cancelAppointment = useCallback((id: string) => {
    setState((prev) => {
      const next = {
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.appointmentId === id ? { ...a, status: 'cancelled' as const } : a
        ),
      }
      persist(next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      triage: state.triage,
      setTriage,
      booking: state.booking,
      setBooking,
      updateBooking,
      appointments: state.appointments,
      addAppointment,
      cancelAppointment,
    }),
    [state, setTriage, setBooking, updateBooking, addAppointment, cancelAppointment]
  )

  return (
    <CareJourneyContext.Provider value={value}>{children}</CareJourneyContext.Provider>
  )
}

export function useCareJourney() {
  const ctx = useContext(CareJourneyContext)
  if (!ctx) throw new Error('useCareJourney must be used within CareJourneyProvider')
  return ctx
}
