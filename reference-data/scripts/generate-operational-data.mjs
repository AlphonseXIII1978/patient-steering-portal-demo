#!/usr/bin/env node
/**
 * Generates operational reference data for French EB Employee Portal RAG.
 * Creates 100 JSON files per domain (1000+ files total).
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

const CANONICAL_FAQS = JSON.parse(
  readFileSync(join(ROOT, 'faq/employee-faq.json'), 'utf8')
).faqs

const CANONICAL_CLAIMS = JSON.parse(
  readFileSync(join(ROOT, 'claims/claims-status-mock.json'), 'utf8')
).claims

const CHAT_SCENARIOS = JSON.parse(
  readFileSync(join(ROOT, 'faq/chat-scenarios.json'), 'utf8')
).scenarios

const PRODUCTS = [
  { id: 'FR-EHP-001', name: 'Essentiel Santé', tier: 'Standard' },
  { id: 'FR-EHP-002', name: 'Global Health Plus', tier: 'Premium' },
  { id: 'FR-WEL-001', name: 'Wellness Pack', tier: 'Add-on' },
]

const FAQ_CATEGORIES = [
  'Hospitalization', 'International', 'Enrollment', 'Claims', 'Mental Health',
  'Optical', 'Telemedicine', 'Dental', 'Wellness', 'General', 'Maternity',
  'Pharmacy', 'Preventive', 'Life & Disability', 'Voluntary',
]

const CLAIM_TYPES = ['Optical', 'Dental', 'Mental Health', 'Hospitalization', 'Pharmacy', 'General']
const CLAIM_STATUSES = ['Submitted', 'In Review', 'Pending Documents', 'Approved', 'Paid', 'Rejected']

const FRENCH_CITIES = [
  'Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Bordeaux', 'Lille', 'Rennes',
]

const COUNTRIES = [
  'DE', 'ES', 'IT', 'GB', 'US', 'CH', 'BE', 'NL', 'PT', 'JP', 'AU', 'CA', 'MA', 'TN', 'SN',
]

function pad(n, w = 3) {
  return String(n).padStart(w, '0')
}

function ensureDir(path) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
}

function writeJson(relPath, data) {
  const full = join(ROOT, relPath)
  ensureDir(dirname(full))
  writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8')
}

function writeIndex(relDir, items, idKey = 'id') {
  writeJson(join(relDir, '_index.json'), {
    generatedAt: new Date().toISOString().slice(0, 10),
    count: items.length,
    items: items.map((item) => ({
      id: item[idKey],
      file: `${item[idKey]}.json`,
      ...(item.title ? { title: item.title } : {}),
      ...(item.category ? { category: item.category } : {}),
    })),
  })
}

// ─── 1. FAQ items (100) ───────────────────────────────────────────────
function generateFaqs() {
  const items = []
  const topics = [
    ['private room', 'Hospitalization', 'coverage_check', 'Am I covered for a private hospital room?'],
    ['travel abroad', 'International', 'international', 'Am I covered when traveling abroad?'],
    ['add dependent', 'Enrollment', 'dependent_enrollment', 'How do I add a dependent?'],
    ['submit claim', 'Claims', 'claim_submission', 'How do I submit a reimbursement claim?'],
    ['claim status', 'Claims', 'claim_status', 'How can I check my claim status?'],
    ['psychologist', 'Mental Health', 'mental_health', 'How many psychologist sessions am I entitled to?'],
    ['glasses optical', 'Optical', 'optical', 'When can I claim new glasses?'],
    ['telemedicine', 'Telemedicine', 'telemedicine', 'How do I access telemedicine?'],
    ['orthodontics', 'Dental', 'dental', 'Is orthodontic treatment covered for my child?'],
    ['wellness gym', 'Wellness', 'wellness', 'What wellness benefits are included?'],
    ['tiers payant', 'General', 'copay', 'What is tiers payant?'],
    ['pre-authorization', 'Hospitalization', 'pre_authorization', 'Do I need pre-authorization for hospitalization?'],
    ['maternity leave', 'Maternity', 'maternity', 'What maternity benefits are covered?'],
    ['pharmacy copay', 'Pharmacy', 'pharmacy', 'How are pharmacy costs reimbursed?'],
    ['screening preventive', 'Preventive', 'wellness', 'Is preventive screening covered?'],
  ]

  for (let i = 1; i <= 100; i++) {
    const id = `FAQ-${pad(i, 3)}`
    const canonical = CANONICAL_FAQS.find((f) => f.id === id)
    const base = topics[(i - 1) % topics.length]
    const product = PRODUCTS[i % PRODUCTS.length]
    const category = FAQ_CATEGORIES[i % FAQ_CATEGORIES.length]
    const item = canonical
      ? {
          ...canonical,
          source: canonical.source,
          operationalFile: `faq/items/${id}.json`,
          productIds: [PRODUCTS[1].id],
          relatedBenefitCodes: [`HOSP-${pad(i % 20 + 1, 3)}`],
          chatScenarioIds: CHAT_SCENARIOS.filter((s) => s.faqId === id).map((s) => s.id),
          keywords: base[0].split(' '),
          lastUpdated: '2026-01-15',
        }
      : {
          id,
          intent: base[2],
          category: category,
          question: `${base[3].replace('?', '')} — extended guidance ${i}?`,
          answer: `Under ${product.name}, this benefit is governed by French ANI mutuelle rules and your certificate terms. ` +
            `For ${category.toLowerCase()} inquiries (ref ${id}), coverage typically applies after CPAM primary reimbursement. ` +
            `Specific limits, waiting periods, and network requirements apply. Contact member services for edge cases.`,
          source: `operational-faq/${id}.json`,
          audience: 'Employee',
          country: 'FR',
          language: 'en',
          productIds: [product.id],
          relatedBenefitCodes: [`${category.slice(0, 4).toUpperCase()}-${pad(i % 50)}`],
          chatScenarioIds: [],
          keywords: base[0].split(' ').concat(category.toLowerCase().split(' ')),
          lastUpdated: '2026-01-15',
        }
    writeJson(`faq/items/${id}.json`, item)
    items.push({ id, category: item.category, title: item.question.slice(0, 60) })
  }
  const lookup = {}
  for (let i = 1; i <= 100; i++) {
    const id = `FAQ-${pad(i, 3)}`
    const data = JSON.parse(readFileSync(join(ROOT, `faq/items/${id}.json`), 'utf8'))
    lookup[id] = {
      question: data.question,
      answer: data.answer,
      source: data.source,
      category: data.category,
      intent: data.intent,
      operationalFile: `faq/items/${id}.json`,
    }
  }
  writeJson('faq/items/_lookup.json', lookup)
  writeIndex('faq/items', items)
  return items.length
}

// ─── 2. Claim records (100) ───────────────────────────────────────────
function generateClaims() {
  const items = []
  for (let i = 1; i <= 100; i++) {
    const canonical = i <= CANONICAL_CLAIMS.length ? CANONICAL_CLAIMS[i - 1] : null
    const id = canonical ? canonical.claimId : `CLM-2026-${pad(i, 6)}`
    const type = CLAIM_TYPES[i % CLAIM_TYPES.length]
    const status = CLAIM_STATUSES[i % CLAIM_STATUSES.length]
    const city = FRENCH_CITIES[i % FRENCH_CITIES.length]
    const amount = Math.round((80 + (i * 17.3) % 900) * 100) / 100
    const cpam = Math.round(amount * 0.15 * 100) / 100
    const mutuelle = status === 'Approved' || status === 'Paid' ? Math.round((amount - cpam) * 0.85 * 100) / 100 : null
    const empId = canonical?.employeeId ?? (i <= 3 ? 'EMP-2024-10482' : `EMP-2024-${pad(10000 + (i % 50), 5)}`)

    const item = canonical ?? {
      claimId: id,
      employeeId: empId,
      contractId: i % 3 === 0 ? 'CNT-FR-2026-WEL' : 'CNT-FR-2026-001',
      type,
      typeId: type.toUpperCase().replace(' ', '_'),
      status,
      submittedDate: `2026-${pad((i % 12) + 1, 2)}-${pad((i % 28) + 1, 2)}`,
      processedDate: ['Approved', 'Paid', 'Rejected'].includes(status) ? `2026-${pad((i % 12) + 1, 2)}-${pad((i % 28) + 3, 2)}` : null,
      provider: `${type} Provider ${city} — ${10 + (i % 90)} Rue de la Santé, ${75000 + i % 1000} ${city}`,
      description: `${type} service — reference ${id}`,
      amountClaimed: amount,
      amountCpamReimbursed: cpam,
      amountMutuelleReimbursed: mutuelle,
      memberOutOfPocket: mutuelle != null ? Math.round((amount - cpam - mutuelle) * 100) / 100 : null,
      currency: 'EUR',
      documents: [
        { name: `facture_${id.toLowerCase()}.pdf`, status: status === 'Pending Documents' ? 'Missing' : 'Verified' },
        { name: `decompte_cpam_${id.toLowerCase()}.pdf`, status: status === 'Pending Documents' ? 'Missing' : 'Verified' },
      ],
      pendingDocuments: status === 'Pending Documents'
        ? ['CPAM décompte from ameli.fr', 'Provider invoice (facture)']
        : [],
      timeline: [
        { date: `2026-${pad((i % 12) + 1, 2)}-${pad((i % 28) + 1, 2)}`, event: 'Submitted', note: 'Uploaded via Portal' },
        ...(status !== 'Submitted' ? [{ date: `2026-${pad((i % 12) + 1, 2)}-${pad((i % 28) + 2, 2)}`, event: status, note: `Claim ${status.toLowerCase()}` }] : []),
      ],
      country: 'FR',
      language: 'en',
    }
    if (!canonical) {
      // synthetic item already assigned to `item`
    }
    const finalItem = canonical ?? item
    writeJson(`claims/records/${id}.json`, { ...finalItem, operationalFile: `claims/records/${id}.json` })
    items.push({ id, title: `${finalItem.type} — ${finalItem.status}` })
  }
  writeIndex('claims/records', items, 'id')
  writeJson('claims/claims-status-mock.json', { claims: CANONICAL_CLAIMS })
  writeJson('claims/employees/EMP-2024-10482-claims.json', {
    employeeId: 'EMP-2024-10482',
    claimIds: CANONICAL_CLAIMS.map((c) => c.claimId),
    claims: CANONICAL_CLAIMS,
  })
  return items.length
}

// ─── 3. Coverage benefits (100) ───────────────────────────────────────
function generateCoverageBenefits() {
  const items = []
  const categories = ['Hospitalization', 'Dental', 'Optical', 'Mental Health', 'Maternity', 'Pharmacy', 'Telemedicine', 'Preventive', 'International', 'Wellness']
  for (let i = 1; i <= 100; i++) {
    const id = `BEN-${pad(i, 3)}`
    const product = PRODUCTS[i % 2 === 0 ? 1 : 0]
    const cat = categories[i % categories.length]
    const item = {
      benefitCode: id,
      productId: product.id,
      productName: product.name,
      category: cat,
      benefitName: `${cat} benefit tier ${(i % 5) + 1}`,
      coverage: i % 3 === 0 ? `${100 + (i % 4) * 50}% BRSS` : `€${50 + (i % 20) * 25}`,
      annualLimit: i % 4 === 0 ? `€${500 + i * 10} per member per year` : null,
      frequency: cat === 'Optical' ? 'Every 24 months' : cat === 'Mental Health' ? `${6 + (i % 7)} sessions/year` : null,
      waitingPeriodDays: i % 7 === 0 ? 90 : i % 5 === 0 ? 30 : 0,
      networkRequired: ['Mental Health', 'Dental', 'Optical'].includes(cat) && i % 2 === 0,
      tiersPayantEligible: i % 3 !== 0,
      notes: `French mutuelle supplement on Assurance Maladie base. Subject to medical necessity for ${cat.toLowerCase()}.`,
      country: 'FR',
      effectiveYear: 2026,
      language: 'en',
    }
    writeJson(`coverage/benefits/${id}.json`, item)
    items.push({ id, category: cat, title: item.benefitName })
  }
  writeIndex('coverage/benefits', items)
  return items.length
}

// ─── 4. Provider network (100) ────────────────────────────────────────
function generateProviders() {
  const items = []
  const types = ['GP', 'Dentist', 'Optician', 'Psychologist', 'Hospital', 'Pharmacy', 'Specialist', 'Telemedicine']
  for (let i = 1; i <= 100; i++) {
    const id = `PRV-FR-${pad(i, 5)}`
    const type = types[i % types.length]
    const city = FRENCH_CITIES[i % FRENCH_CITIES.length]
    const item = {
      providerId: id,
      name: `${type} Network Partner ${city} ${i}`,
      type,
      city,
      country: 'FR',
      address: `${i} Avenue de la République, ${75000 + (i % 500)} ${city}`,
      tiersPayant: i % 4 !== 0,
      networkTier: i % 4 === 0 ? 'Non-network' : i % 3 === 0 ? 'Preferred' : 'Standard',
      eligibleProducts: [PRODUCTS[0].id, PRODUCTS[1].id],
      languages: i % 5 === 0 ? ['fr', 'en'] : ['fr'],
      telemedicineEnabled: type === 'Telemedicine' || type === 'GP',
      acceptingNewPatients: i % 6 !== 0,
      phone: `+33 1 ${pad(40 + (i % 50), 2)} ${pad(i % 100, 2)} ${pad(i % 100, 2)} ${pad(i % 100, 2)}`,
      lastVerified: '2026-01-10',
    }
    writeJson(`providers/network/${id}.json`, item)
    items.push({ id, title: item.name })
  }
  writeIndex('providers/network', items, 'id')
  return items.length
}

// ─── 5. Enrollment scenarios (100) ────────────────────────────────────
function generateEnrollment() {
  const items = []
  const events = ['Marriage', 'Birth', 'Adoption', 'PACS', 'Open Enrollment', 'New Hire', 'Divorce', 'Age-out dependent']
  for (let i = 1; i <= 100; i++) {
    const id = `ENR-${pad(i, 4)}`
    const event = events[i % events.length]
    const item = {
      enrollmentId: id,
      eventType: event,
      qualifyingEvent: true,
      deadlineDays: event === 'Open Enrollment' ? 30 : 30,
      portalPath: 'Portal > My Coverage > Add Dependent',
      requiredDocuments: event === 'Birth'
        ? ['Birth certificate (acte de naissance)', 'Social security affiliation proof']
        : event === 'Marriage' || event === 'PACS'
          ? ['Marriage or PACS certificate', 'Proof of cohabitation if requested']
          : ['Event justification document', 'Identity document'],
      premiumImpact: i % 2 === 0 ? 'Employee payroll deduction adjusted next cycle' : 'Employer subsidy may apply for dependents',
      effectiveDateRule: '1st of month following approval',
      eligibleRelationships: ['Spouse', 'PACS partner', 'Child', 'Dependent child under 25'],
      country: 'FR',
      language: 'en',
      faqRef: 'FAQ-003',
    }
    writeJson(`enrollment/scenarios/${id}.json`, item)
    items.push({ id, title: `${event} enrollment` })
  }
  writeIndex('enrollment/scenarios', items, 'id')
  return items.length
}

// ─── 6. Pre-authorization rules (100) ─────────────────────────────────
function generatePreauth() {
  const items = []
  const procedures = ['Elective surgery', 'Private room upgrade', 'MRI scan', 'Hip replacement', 'Cataract surgery', 'Rehabilitation stay', 'Overnight observation']
  for (let i = 1; i <= 100; i++) {
    const id = `PA-${pad(i, 4)}`
    const proc = procedures[i % procedures.length]
    const item = {
      preAuthId: id,
      procedureType: proc,
      required: i % 3 !== 2,
      minStayNights: proc.includes('Overnight') || proc.includes('surgery') ? 2 : 0,
      leadTimeBusinessDays: 5 + (i % 10),
      contactPhone: '+33 1 800 555 0199',
      portalPath: 'Portal > Pre-authorization > New request',
      penaltyIfMissing: i % 3 !== 2 ? 'Reimbursement reduced by 20% for elective stays' : null,
      emergencyExempt: true,
      productIds: [PRODUCTS[1].id],
      country: 'FR',
      language: 'en',
      faqRef: 'FAQ-012',
    }
    writeJson(`preauthorization/rules/${id}.json`, item)
    items.push({ id, title: proc })
  }
  writeIndex('preauthorization/rules', items, 'id')
  return items.length
}

// ─── 7. International country rules (100) ───────────────────────────────
function generateInternational() {
  const items = []
  for (let i = 1; i <= 100; i++) {
    const id = `INT-${pad(i, 3)}`
    const country = COUNTRIES[i % COUNTRIES.length]
    const countryNames = { DE: 'Germany', ES: 'Spain', IT: 'Italy', GB: 'United Kingdom', US: 'United States', CH: 'Switzerland', BE: 'Belgium', NL: 'Netherlands', PT: 'Portugal', JP: 'Japan', AU: 'Australia', CA: 'Canada', MA: 'Morocco', TN: 'Tunisia', SN: 'Senegal' }
    const item = {
      ruleId: id,
      destinationCountry: country,
      destinationName: countryNames[country] || country,
      emergencyMedicalLimit: i % 5 === 0 ? '€100,000 (Top-Up Flexi)' : '€50,000',
      maxTripDays: 90,
      claimDeadlineDays: 60,
      coveredServices: ['Emergency hospitalization', 'Emergency surgery', 'Medical evacuation'],
      exclusions: ['Planned treatment', 'Medical tourism', 'Routine dental except pain relief'],
      assistanceHotline: '+33 1 800 555 0177',
      euEhicNote: ['DE', 'ES', 'IT', 'BE', 'NL', 'PT'].includes(country) ? 'EHIC/GHIC may apply for EU/EEA — mutuelle tops up non-covered portion' : null,
      productId: PRODUCTS[1].id,
      country: 'FR',
      language: 'en',
      faqRef: 'FAQ-002',
    }
    writeJson(`international/countries/${id}.json`, item)
    items.push({ id, title: countryNames[country] || country })
  }
  writeIndex('international/countries', items, 'id')
  return items.length
}

// ─── 8. Wellness programs (100) ───────────────────────────────────────
function generateWellness() {
  const items = []
  const programs = ['Gym subsidy', 'Nutrition coaching', 'Mindfulness app', 'Wellness screening', 'EAP helpline', 'Ergonomic assessment', 'Flu vaccination', 'Health coaching', 'Sleep program', 'Stress workshop']
  for (let i = 1; i <= 100; i++) {
    const id = `WEL-${pad(i, 3)}`
    const prog = programs[i % programs.length]
    const item = {
      programId: id,
      name: `${prog} — offering ${(i % 12) + 1}`,
      category: 'Wellness',
      productId: i % 3 === 0 ? 'FR-WEL-001' : 'FR-EHP-002',
      description: `Voluntary or included wellness program for French employees. ${prog} supports preventive health under mutuelle framework.`,
      accessMethod: i % 2 === 0 ? 'Portal > Services > Wellness' : 'Mobile app > Wellness tab',
      copay: '€0',
      limit: prog === 'Gym subsidy' ? '€40/month' : prog === 'Nutrition coaching' ? '4 sessions/year' : 'Unlimited',
      eligibility: 'Active employees enrolled in eligible plan',
      country: 'FR',
      language: 'en',
      faqRef: 'FAQ-010',
    }
    writeJson(`wellness/programs/${id}.json`, item)
    items.push({ id, title: item.name })
  }
  writeIndex('wellness/programs', items, 'id')
  return items.length
}

// ─── 9. Voluntary top-up scenarios (100) ──────────────────────────────
function generateVoluntary() {
  const items = []
  const options = ['Dental Top-Up Plus', 'Optical Boost', 'Critical Illness', 'Income Protection', 'Travel Medical+', 'Mental Health Extended', 'Dependent Care', 'Maternity Support', 'Private Room Comfort', 'Wellness Pack Add-on']
  for (let i = 1; i <= 100; i++) {
    const id = `TU-${pad(i, 4)}`
    const opt = options[i % options.length]
    const item = {
      scenarioId: id,
      optionName: opt,
      programId: 'TOPUP-FLEXI-FR',
      monthlyPremiumEmployee: Math.round((9 + (i % 30) * 1.1) * 100) / 100,
      employerSubsidyPercent: [0, 0, 25, 50][i % 4],
      waitingPeriodDays: [0, 0, 30, 90, 180][i % 5],
      underwritingRequired: i % 7 === 0,
      compatibleBasePlans: ['FR-EHP-001', 'FR-EHP-002'],
      enrollmentPath: 'Portal > Top-Up Flexi',
      effectiveDateRule: '1st of month following enrollment',
      payrollDeduction: true,
      country: 'FR',
      language: 'en',
      chatScenarioRef: 'SCN-015',
    }
    writeJson(`voluntary/scenarios/${id}.json`, item)
    items.push({ id, title: opt })
  }
  writeIndex('voluntary/scenarios', items, 'id')
  return items.length
}

// ─── 10. Document templates (100) ─────────────────────────────────────
function generateDocuments() {
  const items = []
  const docTypes = ['CPAM décompte', 'Provider invoice (facture)', 'Prescription (ordonnance)', 'Treatment devis', 'Birth certificate', 'Pre-auth form', 'Travel claim form', 'Network attestation']
  for (let i = 1; i <= 100; i++) {
    const id = `DOC-${pad(i, 4)}`
    const doc = docTypes[i % docTypes.length]
    const item = {
      documentId: id,
      documentType: doc,
      claimTypes: CLAIM_TYPES.slice(0, 2 + (i % 4)),
      required: i % 5 !== 0,
      source: doc.includes('CPAM') ? 'ameli.fr > Mes remboursements' : 'Healthcare provider',
      format: ['PDF', 'PDF', 'PDF', 'Photo scan accepted'][i % 4],
      retentionYears: 10,
      validationRules: ['Legible', 'Date within 12 months', 'Member name matches certificate'],
      portalUploadPath: 'Portal > Claims > Upload documents',
      country: 'FR',
      language: 'en',
      faqRef: 'FAQ-004',
    }
    writeJson(`documents/templates/${id}.json`, item)
    items.push({ id, title: doc })
  }
  writeIndex('documents/templates', items, 'id')
  return items.length
}

// ─── Chat operational bundles (15 scenarios) ──────────────────────────
function generateChatOperationalBundles() {
  const bundles = CHAT_SCENARIOS.map((scenario) => {
    const faqId = scenario.faqId
    const related = {
      faq: faqId ? `faq/items/${faqId}.json` : null,
      benefits: [`coverage/benefits/BEN-${pad((CHAT_SCENARIOS.indexOf(scenario) % 10) + 1, 3)}.json`],
      claims: scenario.id.startsWith('FAQ-005') || scenario.id === 'SCN-013'
        ? CANONICAL_CLAIMS.map((c) => `claims/records/${c.claimId}.json`)
        : [],
      providers: [`providers/network/PRV-FR-${pad((CHAT_SCENARIOS.indexOf(scenario) % 20) + 1, 5)}.json`],
      enrollment: scenario.category === 'Enrollment' ? [`enrollment/scenarios/ENR-0001.json`] : [],
      preauth: scenario.widgetType === 'checklist_alert' ? [`preauthorization/rules/PA-0001.json`] : [],
      international: scenario.category === 'International' ? [`international/countries/INT-001.json`] : [],
      wellness: scenario.category === 'Wellness' || scenario.category === 'Services'
        ? [`wellness/programs/WEL-001.json`, `wellness/programs/WEL-002.json`]
        : [],
      voluntary: scenario.widgetType === 'topup_teaser' ? [`voluntary/scenarios/TU-0001.json`] : [],
      documents: scenario.category === 'Claims' ? [`documents/templates/DOC-0001.json`, `documents/templates/DOC-0002.json`] : [],
    }
    return {
      scenarioId: scenario.id,
      label: scenario.label,
      question: scenario.question,
      widgetType: scenario.widgetType,
      category: scenario.category,
      faqId,
      dataPaths: related,
      employeeContext: 'EMP-2024-10482',
      productContext: 'FR-EHP-002',
    }
  })
  writeJson('chat-operational/scenario-bundles/_all.json', { count: bundles.length, bundles })
  bundles.forEach((b) => writeJson(`chat-operational/scenario-bundles/${b.scenarioId}.json`, b))
  return bundles.length
}

// ─── Master manifest ────────────────────────────────────────────────────
function writeMasterManifest(counts) {
  writeJson('metadata/operational-manifest.json', {
    version: '2.0',
    generatedAt: new Date().toISOString(),
    market: 'France',
    language: 'en',
    purpose: 'Operational RAG reference data for 15 chat widget scenarios',
    chatScenarioMapping: {
      'FAQ-001': ['coverage/benefits/BEN-*.json', 'policies/clauses/'],
      'FAQ-002': ['international/countries/'],
      'FAQ-003': ['enrollment/scenarios/'],
      'FAQ-004': ['documents/templates/', 'claims/records/'],
      'FAQ-005': ['claims/records/'],
      'FAQ-006': ['coverage/benefits/', 'providers/network/'],
      'FAQ-007': ['coverage/benefits/', 'claims/records/'],
      'FAQ-008': ['providers/network/', 'wellness/programs/'],
      'FAQ-009': ['coverage/benefits/', 'enrollment/scenarios/'],
      'FAQ-010': ['wellness/programs/'],
      'FAQ-011': ['providers/network/'],
      'FAQ-012': ['preauthorization/rules/'],
      'SCN-013': ['employees/', 'coverage/benefits/'],
      'SCN-014': ['wellness/programs/', 'services/catalog/'],
      'SCN-015': ['voluntary/scenarios/'],
    },
    domains: counts,
    chatOperationalBundles: 15,
    totalFiles: Object.values(counts).reduce((a, b) => a + b, 0),
  })
}

// ─── Run ────────────────────────────────────────────────────────────────
console.log('Generating operational reference data...\n')
const counts = {
  'faq/items': generateFaqs(),
  'claims/records': generateClaims(),
  'coverage/benefits': generateCoverageBenefits(),
  'providers/network': generateProviders(),
  'enrollment/scenarios': generateEnrollment(),
  'preauthorization/rules': generatePreauth(),
  'international/countries': generateInternational(),
  'wellness/programs': generateWellness(),
  'voluntary/scenarios': generateVoluntary(),
  'documents/templates': generateDocuments(),
}
const bundleCount = generateChatOperationalBundles()
writeMasterManifest({ ...counts, 'chat-operational/scenario-bundles': bundleCount })
const total = Object.values(counts).reduce((a, b) => a + b, 0)
console.log('Generated files per domain:')
for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v} (+ _index.json)`)
console.log(`\nTotal data files: ${total}`)
console.log(`Total with indexes: ${total + Object.keys(counts).length + 1} (incl. operational-manifest.json)`)
