import type { Locale } from './types'

function getContent(locale: Locale) {
  if (locale === 'fr') return localizedContent.fr
  if (locale === 'ja') return localizedContent.ja
  return localizedContent.en
}

/** French overlays for reference-data content shown in the portal UI */
export const localizedContent: Record<
  Locale,
  {
    products: Record<string, { description?: string; features?: string[] }>
    services: Record<string, { name?: string; description?: string; accessMethod?: string }>
    claimTypes: Record<string, { typeName?: string; description?: string; requiredDocuments?: string[] }>
    workflowSteps: { title: string; description: string }[]
    topUpProgram: { description: string; effectiveDateNote: string }
    glossary: Record<string, string>
    categories: Record<string, string>
    coverageCategories: Record<string, { category: string; description?: string }>
    chatScenarios: Record<string, { label: string; category: string }>
    recommendationReasons: Record<string, string>
  }
> = {
  en: {
    products: {},
    services: {},
    claimTypes: {},
    workflowSteps: [],
    topUpProgram: { description: '', effectiveDateNote: '' },
    glossary: {},
    categories: {},
    coverageCategories: {},
    chatScenarios: {},
    recommendationReasons: {},
  },
  fr: {
    products: {
      'FR-EHP-002': {
        description:
          'Complémentaire santé renforcée pour cadres et expatriés. Chambre individuelle, couverture d\'urgence à l\'étranger et prestations santé mentale étendues.',
        features: [
          'Hospitalisation chambre individuelle (100 % des frais réels jusqu\'à 450 €/jour)',
          'Dentaire — 300 % BRSS incl. orthodontie pour enfants de moins de 18 ans',
          'Optique — forfait monture 350 € + verres progressifs',
          'Santé mentale — 12 séances/an avec psychologue réseau',
          'Urgence internationale — jusqu\'à 50 000 € par voyage',
          'Service de second avis médical',
          'Conciergerie de parcours de soins',
        ],
      },
      'FR-WEL-001': {
        description:
          'Offre bien-être optionnelle : subvention salle de sport, coaching nutrition et programmes de gestion du stress. Complète votre mutuelle.',
        features: [
          'Subvention salle de sport — jusqu\'à 40 €/mois',
          'Coaching nutrition — 4 séances/an',
          'Abonnement premium appli mindfulness',
          'Évaluation ergonomique du poste de travail',
        ],
      },
    },
    services: {
      'SVC-WELL-001': {
        name: 'Bilan de prévention annuel',
        description: 'Bilan de santé complet couvert une fois par an.',
        accessMethod: 'Portail > Services > Réserver en ligne',
      },
      'SVC-MH-001': {
        name: 'Consultations psychologue',
        description: 'Séances avec un psychologue du réseau agréé.',
        accessMethod: 'Portail > Services > Prendre rendez-vous',
      },
      'SVC-WELL-002': {
        name: 'Subvention salle de sport',
        description: 'Remboursement mensuel de votre abonnement fitness.',
        accessMethod: 'Portail > Sinistres > Soumettre une facture',
      },
      'SVC-TEL-001': {
        name: 'Télémédecine 24h/24',
        description: 'Consultation médicale à distance avec un médecin généraliste.',
        accessMethod: 'Application mobile partenaire',
      },
    },
    claimTypes: {
      OPTICAL: {
        typeName: 'Optique',
        description: 'Lunettes, montures et verres prescrits par un ophtalmologiste ou opticien.',
      },
      DENTAL: {
        typeName: 'Dentaire',
        description: 'Soins dentaires, prothèses et orthodontie selon votre contrat.',
      },
      HOSPITALIZATION: {
        typeName: 'Hospitalisation',
        description: 'Frais d\'hospitalisation et d\'interventions chirurgicales.',
      },
      PHARMACY: {
        typeName: 'Pharmacie',
        description: 'Médicaments non remboursés ou complément mutuelle.',
      },
      WELLNESS: {
        typeName: 'Bien-être',
        description: 'Prestations bien-être et prévention éligibles.',
      },
    },
    workflowSteps: [
      {
        title: 'Soins et paiement',
        description: 'Consultez un professionnel de santé et réglez la facture ou le ticket modérateur.',
      },
      {
        title: 'Remboursement Sécurité sociale',
        description: 'L\'Assurance Maladie (CPAM) rembourse sa part. Conservez le décompte ameli.',
      },
      {
        title: 'Soumission mutuelle',
        description: 'Transmettez facture et décompte CPAM via le portail ou l\'appli mobile.',
      },
      {
        title: 'Complément mutuelle',
        description: 'Votre mutuelle verse le complément selon votre contrat, sous réserve d\'instruction.',
      },
    ],
    topUpProgram: {
      description:
        'Personnalisez votre couverture avec des options volontaires à la carte. Choisissez uniquement les garanties dont vous avez besoin.',
      effectiveDateNote:
        'Les garanties souscrites prennent effet le 1er du mois suivant la validation de l\'inscription.',
    },
    glossary: {
      BRSS: 'Base de Remboursement de la Sécurité Sociale — référence pour les remboursements CPAM.',
      Mutuelle: 'Organisme complémentaire santé couvrant le ticket modérateur et les dépassements.',
      'Ticket modérateur': 'Part restant à votre charge après remboursement CPAM.',
      ANI: 'Accord National Interprofessionnel — cadre des garanties minimales en entreprise.',
      CPAM: 'Caisse Primaire d\'Assurance Maladie — organisme de Sécurité sociale.',
      Décompte: 'Relevé de remboursement CPAM détaillant les montants pris en charge.',
    },
    categories: {
      All: 'Tous',
      Telemedicine: 'Télémédecine',
      'Mental Health': 'Santé mentale',
      Preventive: 'Prévention',
      Wellness: 'Bien-être',
      International: 'International',
      'Care Navigation': 'Parcours de soins',
      Optical: 'Optique',
      Dental: 'Dentaire',
      Action: 'Action',
      'Voluntary Benefits': 'Avantages volontaires',
      'Enhanced Coverage': 'Couverture renforcée',
      'Wellness & Prevention': 'Bien-être & prévention',
    },
    coverageCategories: {
      Hospitalization: {
        category: 'Hospitalisation',
        description: 'Soins hospitaliers en complément de l\'Assurance Maladie',
      },
      Dental: { category: 'Dentaire' },
      Optical: { category: 'Optique' },
      'Mental Health': { category: 'Santé mentale' },
      Maternity: { category: 'Maternité' },
      Pharmacy: { category: 'Pharmacie' },
    },
    chatScenarios: {},
    recommendationReasons: {
      wellnessScreening: 'Votre bilan de prévention annuel est à prévoir — pris en charge intégralement.',
      mentalHealth: '{count} séances de psychologue restantes cette année à 0 € de ticket modérateur.',
      gymSubsidy: 'Subvention salle de sport de 40 €/mois disponible avec votre Wellness Pack.',
      telemedicine: 'Accès médecin 24h/24 inclus dans votre contrat — sans ticket modérateur.',
      pendingClaim: 'Le sinistre {claimId} ({type}) nécessite des documents complémentaires.',
      completePending: 'Finaliser le sinistre en attente',
    },
  },
  ja: {
    products: {
      'FR-EHP-002': {
        description:
          '管理職・駐在員向けの充実した補完医療。個室、海外緊急保障、拡大メンタルヘルス給付を含みます。',
        features: [
          '入院個室（実費100%・1日最大450€まで）',
          '歯科 — BRSS 300%（18歳未満の矯正含む）',
          '眼科 — フレーム350€ + 累進レンズ',
          'メンタルヘルス — ネットワーク心理士12セッション/年',
          '海外緊急 — 1旅行あたり最大50,000€',
          'セカンドオピニオンサービス',
          '医療ナビゲーションコンシェルジュ',
        ],
      },
      'FR-WEL-001': {
        description:
          'ジム補助、栄養コーチング、ストレス管理プログラムなどの任意ウェルネスパック。Mutuelle を補完します。',
        features: [
          'ジム補助 — 最大40€/月',
          '栄養コーチング — 4セッション/年',
          'マインドフルネスアプリプレミアム',
          '職場エルゴノミクス評価',
        ],
      },
    },
    services: {
      'SVC-WELL-001': {
        name: '年次健康診断',
        description: '年1回の包括的健康診断が保障されます。',
        accessMethod: 'ポータル > サービス > オンライン予約',
      },
      'SVC-MH-001': {
        name: '心理士カウンセリング',
        description: 'ネットワーク提携心理士とのセッション。',
        accessMethod: 'ポータル > サービス > 予約',
      },
      'SVC-WELL-002': {
        name: 'ジム補助',
        description: 'フィットネス会員費の月次払戻。',
        accessMethod: 'ポータル > 請求 > 領収書を提出',
      },
      'SVC-TEL-001': {
        name: '24時間オンライン診療',
        description: '一般医による遠隔診察。',
        accessMethod: '提携モバイルアプリ',
      },
    },
    claimTypes: {
      OPTICAL: { typeName: '眼科', description: '眼科医・光学師処方のメガネ・レンズ。' },
      DENTAL: { typeName: '歯科', description: '歯科治療、補綴、矯正（契約による）。' },
      HOSPITALIZATION: { typeName: '入院', description: '入院・手術費用。' },
      PHARMACY: { typeName: '薬局', description: '非償還または補完対象の医薬品。' },
      WELLNESS: { typeName: 'ウェルネス', description: '対象の予防・ウェルネス給付。' },
    },
    workflowSteps: [
      { title: '受診・支払', description: '医療機関を受診し、自己負担分を支払います。' },
      { title: 'CPAM 払戻', description: 'Assurance Maladie が所定分を払戻。ameli の明細を保管。' },
      { title: 'Mutuelle 請求', description: 'ポータルまたはアプリから請求書と CPAM 明細を提出。' },
      { title: 'Mutuelle 補填', description: '契約に基づき Mutuelle が補填（審査あり）。' },
    ],
    topUpProgram: {
      description: '任意のトップアップ給付で保障をカスタマイズ。必要な分だけ選択できます。',
      effectiveDateNote: '加入は承認後、翌月1日から有効です。',
    },
    glossary: {
      BRSS: 'BRSS — フランス社保の払戻基準額。',
      Mutuelle: 'Mutuelle — 社保を補完する民間医療保険。',
      'Ticket modérateur': 'Ticket modérateur — CPAM 払戻後の自己負担分。',
      ANI: 'ANI — フランスの雇用主最低保障枠組み。',
      CPAM: 'CPAM — フランス国民健康保険基金。',
      Décompte: 'Décompte — CPAM 払戻明細書。',
    },
    categories: {
      All: 'すべて',
      Telemedicine: 'オンライン診療',
      'Mental Health': 'メンタルヘルス',
      Preventive: '予防',
      Wellness: 'ウェルネス',
      International: '海外',
      'Care Navigation': '医療ナビ',
      Optical: '眼科',
      Dental: '歯科',
      Action: 'アクション',
      'Voluntary Benefits': '任意給付',
      'Enhanced Coverage': '拡大保障',
      'Wellness & Prevention': 'ウェルネス・予防',
    },
    coverageCategories: {
      Hospitalization: { category: '入院', description: 'Assurance Maladie を補完する入院給付' },
      Dental: { category: '歯科' },
      Optical: { category: '眼科' },
      'Mental Health': { category: 'メンタルヘルス' },
      Maternity: { category: '出産' },
      Pharmacy: { category: '薬局' },
    },
    chatScenarios: {},
    recommendationReasons: {
      wellnessScreening: '年次健康診断の予約時期です — 全額保障対象。',
      mentalHealth: '今年残り {count} セッション（心理士・自己負担0€）。',
      gymSubsidy: 'Wellness Pack でジム補助40€/月が利用可能。',
      telemedicine: '24時間オンライン診療が契約に含まれます — 自己負担なし。',
      pendingClaim: '請求 {claimId}（{type}）に追加書類が必要です。',
      completePending: '保留中の請求を完了',
    },
  },
}

export function overlayProduct(
  locale: Locale,
  productId: string,
  base: { description?: string; features?: string[] }
) {
  if (locale === 'en') return base
  const overlay = getContent(locale).products[productId]
  return {
    description: overlay?.description ?? base.description,
    features: overlay?.features ?? base.features,
  }
}

export function overlayService(
  locale: Locale,
  serviceId: string,
  base: { name: string; description?: string; accessMethod?: string }
) {
  if (locale === 'en') return base
  const overlay = getContent(locale).services[serviceId]
  return {
    name: overlay?.name ?? base.name,
    description: overlay?.description ?? base.description,
    accessMethod: overlay?.accessMethod ?? base.accessMethod,
  }
}

export function overlayClaimType(
  locale: Locale,
  typeId: string,
  base: { typeName: string; description?: string; requiredDocuments?: string[] }
) {
  if (locale === 'en') return base
  const overlay = getContent(locale).claimTypes[typeId]
  return {
    typeName: overlay?.typeName ?? base.typeName,
    description: overlay?.description ?? base.description,
    requiredDocuments: overlay?.requiredDocuments ?? base.requiredDocuments,
  }
}

export function getLocalizedGlossary(locale: Locale, enGlossary: Record<string, string>) {
  if (locale === 'en') return enGlossary
  return getContent(locale).glossary
}

export function getLocalizedWorkflowSteps(locale: Locale, enSteps: { title: string; description: string }[]) {
  if (locale === 'en') return enSteps
  const steps = getContent(locale).workflowSteps
  return steps.length > 0 ? steps : enSteps
}

export function getLocalizedTopUpProgram(
  locale: Locale,
  en: { description: string; effectiveDateNote: string }
) {
  if (locale === 'en') return en
  const program = getContent(locale).topUpProgram
  return program.description ? program : en
}

export function translateCategoryName(locale: Locale, category: string) {
  if (locale === 'en') return category
  return getContent(locale).categories[category] ?? category
}

export function translateCoverageCategory(
  locale: Locale,
  category: string,
  description?: string
) {
  if (locale === 'en') return { category, description }
  const overlay = getContent(locale).coverageCategories[category]
  return {
    category: overlay?.category ?? category,
    description: overlay?.description ?? description,
  }
}
