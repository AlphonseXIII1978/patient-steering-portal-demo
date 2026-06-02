import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getDemoEmployee, getPrimaryContract } from '../lib/benefitsData'

const STORAGE_KEY = 'eb-portal-profile-v1'

export interface ProfileAddress {
  street: string
  postalCode: string
  city: string
  country: string
}

export interface ProfileDependent {
  dependentId: string
  firstName: string
  lastName: string
  relationship: string
  dateOfBirth: string
  status: string
}

export interface EmployeeProfile {
  firstName: string
  lastName: string
  email: string
  phone: string
  mobile: string
  address: ProfileAddress
  dependents: ProfileDependent[]
}

function buildDefaultProfile(): EmployeeProfile {
  const employee = getDemoEmployee()
  const primary = getPrimaryContract()
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: '+33 1 45 55 62 44',
    mobile: '+33 6 24 18 73 90',
    address: {
      street: '5 Avenue Anatole France',
      postalCode: '75007',
      city: 'Paris',
      country: 'France',
    },
    dependents: (primary.dependents ?? []).map((dep) => ({
      dependentId: dep.dependentId,
      firstName: dep.firstName,
      lastName: dep.lastName,
      relationship: dep.relationship,
      dateOfBirth: dep.dateOfBirth ?? '',
      status: dep.status,
    })),
  }
}

function loadProfile(): EmployeeProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as EmployeeProfile
      if (parsed.firstName && parsed.address) return parsed
    }
  } catch {
    /* ignore */
  }
  return buildDefaultProfile()
}

function saveProfile(profile: EmployeeProfile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    /* ignore */
  }
}

interface ProfileContextValue {
  profile: EmployeeProfile
  employeeMeta: ReturnType<typeof getDemoEmployee>
  updateProfile: (patch: Partial<Omit<EmployeeProfile, 'dependents' | 'address'>>) => void
  updateAddress: (patch: Partial<ProfileAddress>) => void
  addDependent: (dependent: Omit<ProfileDependent, 'dependentId' | 'status'>) => void
  removeDependent: (dependentId: string) => void
  resetProfile: () => void
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<EmployeeProfile>(() => loadProfile())
  const employeeMeta = useMemo(() => getDemoEmployee(), [])

  const persist = useCallback((next: EmployeeProfile) => {
    setProfile(next)
    saveProfile(next)
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<Omit<EmployeeProfile, 'dependents' | 'address'>>) => {
      persist({ ...profile, ...patch })
    },
    [persist, profile]
  )

  const updateAddress = useCallback(
    (patch: Partial<ProfileAddress>) => {
      persist({ ...profile, address: { ...profile.address, ...patch } })
    },
    [persist, profile]
  )

  const addDependent = useCallback(
    (dependent: Omit<ProfileDependent, 'dependentId' | 'status'>) => {
      const newDep: ProfileDependent = {
        ...dependent,
        dependentId: `DEP-${Date.now()}`,
        status: 'Pending enrollment',
      }
      persist({ ...profile, dependents: [...profile.dependents, newDep] })
    },
    [persist, profile]
  )

  const removeDependent = useCallback(
    (dependentId: string) => {
      persist({
        ...profile,
        dependents: profile.dependents.filter((d) => d.dependentId !== dependentId),
      })
    },
    [persist, profile]
  )

  const resetProfile = useCallback(() => {
    const defaults = buildDefaultProfile()
    persist(defaults)
  }, [persist])

  return (
    <ProfileContext.Provider
      value={{
        profile,
        employeeMeta,
        updateProfile,
        updateAddress,
        addDependent,
        removeDependent,
        resetProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used within ProfileProvider')
  return ctx
}
