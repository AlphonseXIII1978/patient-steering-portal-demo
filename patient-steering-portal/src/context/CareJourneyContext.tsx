import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { getSeedAppointments } from '../lib/careData'
import type {
  AppointmentFollowUpState,
  BookedAppointment,
  BookingDraft,
  TeleconsultChannel,
  TeleconsultService,
  TeleconsultSession,
  TriageResult,
} from '../types'

const STORAGE_KEY = 'eb-patient-journey-v1'

interface StoredState {
  triage: TriageResult | null
  booking: BookingDraft | null
  appointments: BookedAppointment[]
  followUps: Record<string, AppointmentFollowUpState>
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
  rescheduleAppointment: (
    id: string,
    slot: { date: string; time: string; channel?: BookedAppointment['channel'] }
  ) => void
  /* —— Post-visit follow-up & authorization —— */
  followUps: Record<string, AppointmentFollowUpState>
  requestAuthorization: (appointmentId: string) => void
  updateFollowUp: (
    appointmentId: string,
    patch: Partial<AppointmentFollowUpState>
  ) => void
  /* —— 24h teleconsult (separate product) —— */
  teleconsult: TeleconsultSession | null
  startTeleconsult: (service: TeleconsultService, channel: TeleconsultChannel) => void
  endTeleconsult: () => void
  dismissTeleconsult: () => void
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
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>
      return {
        triage: parsed.triage ?? null,
        booking: parsed.booking ?? null,
        appointments: parsed.appointments ?? getSeedAppointments(),
        followUps: parsed.followUps ?? {},
      }
    }
  } catch {
    /* ignore */
  }
  return {
    triage: null,
    booking: null,
    appointments: getSeedAppointments(),
    followUps: {},
  }
}

function persist(state: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

const TELECONSULT_SERVICE_SPECIALTY: Record<TeleconsultService, string> = {
  gp: 'general-practice',
  nurse: 'general-practice',
  pediatrics: 'pediatrics',
}

const CareJourneyContext = createContext<CareJourneyContextValue | null>(null)

export function CareJourneyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadState())
  const [teleconsult, setTeleconsult] = useState<TeleconsultSession | null>(null)
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [])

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

  const rescheduleAppointment = useCallback(
    (
      id: string,
      slot: { date: string; time: string; channel?: BookedAppointment['channel'] }
    ) => {
      setState((prev) => {
        const next = {
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.appointmentId === id && a.status === 'confirmed'
              ? {
                  ...a,
                  date: slot.date,
                  time: slot.time,
                  channel: slot.channel ?? a.channel,
                  rescheduledFrom: a.rescheduledFrom ?? {
                    date: a.date,
                    time: a.time,
                  },
                }
              : a
          ),
        }
        persist(next)
        return next
      })
    },
    []
  )

  const updateFollowUp = useCallback(
    (appointmentId: string, patch: Partial<AppointmentFollowUpState>) => {
      setState((prev) => {
        const current = prev.followUps[appointmentId] ?? { appointmentId }
        const next = {
          ...prev,
          followUps: {
            ...prev.followUps,
            [appointmentId]: { ...current, ...patch, appointmentId },
          },
        }
        persist(next)
        return next
      })
    },
    []
  )

  const requestAuthorization = useCallback(
    (appointmentId: string) => {
      updateFollowUp(appointmentId, {
        authorizationStatus: 'requested',
        authorizationRequestedAt: new Date().toISOString(),
      })
      // Simulated insurer approval (prototype — no backend)
      const timer = window.setTimeout(() => {
        updateFollowUp(appointmentId, { authorizationStatus: 'approved' })
      }, 2600)
      timersRef.current.push(timer)
    },
    [updateFollowUp]
  )

  const endTeleconsult = useCallback(() => {
    setTeleconsult((session) => {
      if (!session || session.status === 'completed') return session
      const now = new Date()
      const completed: BookedAppointment = {
        appointmentId: `TEL-${now.getTime()}`,
        providerId: 'PRV-TEL-24H',
        providerName: 'EB 24h Teleconsultation',
        specialtyId: TELECONSULT_SERVICE_SPECIALTY[session.service],
        channel: session.channel,
        date: now.toISOString().slice(0, 10),
        time: now.toTimeString().slice(0, 5),
        status: 'completed',
        product: 'teleconsult24',
      }
      addAppointment(completed)
      return { ...session, status: 'completed' }
    })
  }, [addAppointment])

  const startTeleconsult = useCallback(
    (service: TeleconsultService, channel: TeleconsultChannel) => {
      const session: TeleconsultSession = {
        sessionId: `TC-${Date.now()}`,
        service,
        channel,
        status: 'connecting',
        startedAt: new Date().toISOString(),
      }
      setTeleconsult(session)
      const timer = window.setTimeout(() => {
        setTeleconsult((prev) =>
          prev && prev.sessionId === session.sessionId
            ? { ...prev, status: 'in_call' }
            : prev
        )
      }, 1800)
      timersRef.current.push(timer)
    },
    []
  )

  const dismissTeleconsult = useCallback(() => setTeleconsult(null), [])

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
      rescheduleAppointment,
      followUps: state.followUps,
      requestAuthorization,
      updateFollowUp,
      teleconsult,
      startTeleconsult,
      endTeleconsult,
      dismissTeleconsult,
    }),
    [
      state,
      setTriage,
      setBooking,
      updateBooking,
      addAppointment,
      cancelAppointment,
      rescheduleAppointment,
      requestAuthorization,
      updateFollowUp,
      teleconsult,
      startTeleconsult,
      endTeleconsult,
      dismissTeleconsult,
    ]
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
