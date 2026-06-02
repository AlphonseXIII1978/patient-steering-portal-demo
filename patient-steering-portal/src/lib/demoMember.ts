export interface DemoMember {
  id: string
  firstName: string
  lastName: string
  city: string
  planLabel: string
}

const DEMO_MEMBER: DemoMember = {
  id: 'EMP-2024-10482',
  firstName: 'Tom',
  lastName: 'Cruise',
  city: 'Paris',
  planLabel: 'Global Health Plus',
}

export function getDemoMember(): DemoMember {
  return DEMO_MEMBER
}
