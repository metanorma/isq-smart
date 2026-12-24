export interface Presentation {
  slug: string
  title: string
  titleFr?: string
  venue: string
  venueFr?: string
  date: string
  dateFr?: string
  summary: string
  summaryFr?: string
  slides: string
  pdf: string
  pdfSize: string
  i18nKey?: string
}

export const presentations: Presentation[] = [
  {
    slug: 'isq-tc12',
    title: 'ISQ in SMART',
    titleFr: 'L’ISQ dans SMART',
    venue: 'Community contribution',
    venueFr: 'Contribution communautaire',
    date: 'November 2026',
    dateFr: 'Novembre 2026',
    summary: 'The International System of Quantities as linked data — the dataset, the SMART ontology, the measurement hierarchy, and the measurement intake contract.',
    summaryFr: 'Le Système international des grandeurs en données liées — le jeu de données, l’ontologie SMART, la hiérarchie de mesure et le contrat d’apport de mesures.',
    slides: '/deck/isq-tc12.html',
    pdf: '/deck/isq-tc12.pdf',
    pdfSize: '14 MB',
  },
]
