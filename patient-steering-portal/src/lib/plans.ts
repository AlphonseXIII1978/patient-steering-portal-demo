export type PlanSlug = 'global-health-plus' | 'wellness-pack'

const SLUG_TO_PRODUCT: Record<PlanSlug, string> = {
  'global-health-plus': 'FR-EHP-002',
  'wellness-pack': 'FR-WEL-001',
}

const PRODUCT_TO_SLUG: Record<string, PlanSlug> = {
  'FR-EHP-002': 'global-health-plus',
  'FR-WEL-001': 'wellness-pack',
}

export function isPlanSlug(value: string): value is PlanSlug {
  return value in SLUG_TO_PRODUCT
}

export function getProductIdForSlug(slug: PlanSlug): string {
  return SLUG_TO_PRODUCT[slug]
}

export function getSlugForProductId(productId: string): PlanSlug | null {
  return PRODUCT_TO_SLUG[productId] ?? null
}

export function planDetailPath(slug: PlanSlug): string {
  return `/plans/${slug}`
}
