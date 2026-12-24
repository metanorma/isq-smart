// Single source of truth for part/domain/document metadata used by both the UI
// catalog and the build pipeline.

import type { DomainInfo } from './types'
import { basePartKey as getBasePart } from './partKey'

export interface PartDocumentMeta {
  partKey: string
  shortTitle: string
  shortTitleFr?: string
  publisher: 'ISO' | 'IEC'
  edition: string
  scope: string
  highlights: string[]
  note?: string
  storeUrl: string
  hasDocumentPage?: boolean
}

export interface PartDocument extends PartDocumentMeta {
  title: string
}

export interface PartSection {
  partKey: string
  parentDocument: string
  title: string
  titleFr?: string
  description: string
  descriptionFr?: string
  icon: string
  accent: string
}

export const DOMAINS: readonly DomainInfo[] = [
  {
    key: 'quantities',
    label: 'Quantities',
    description: 'Physical quantities, their definitions, symbols, and measurement units across Parts 3–13.',
    path: '/quantities',
    icon: '📐',
  },
  {
    key: 'math',
    label: 'Mathematical Notation',
    description: 'Mathematical signs, symbols, and operators defined in Part 2.',
    path: '/math',
    icon: '𝝨',
  },
]

export type PartMetadata = PartDocument

const RAW_PART_DOCUMENTS: readonly PartDocumentMeta[] = [
  { partKey: '1', shortTitle: 'General', shortTitleFr: 'Généralités', publisher: 'ISO', edition: '', scope: 'General information and definitions for the ISO 80000 & IEC 80000 series.', highlights: [], storeUrl: 'https://www.iso.org/standard/64972.html', hasDocumentPage: false },
  { partKey: '2',  shortTitle: 'Mathematics', shortTitleFr: 'Mathématiques',        publisher: 'ISO', edition: '2019 (2nd)', scope: 'Specifies mathematical symbols, explains their meanings, and gives verbal equivalents and applications. Covers symbols used across natural sciences and technology — from basic variables and functions through set theory, logic, calculus, vectors, tensors, and special functions.', highlights: ['Organized into 16 tables by topic area — each table provides the symbol, its meaning, and how it may be read aloud', 'Entries are for identification and communication, not complete mathematical definitions', 'Covers classical logic, axiomatic set theory, combinatorics, calculus, coordinate systems, and transforms', 'Replaces the first edition (2009) with clarifications on font types, scalars, vectors, and tensors'], storeUrl: 'https://www.iso.org/standard/64973.html' },
  { partKey: '3',  shortTitle: 'Space and time', shortTitleFr: 'Espace et temps',                        publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of space and time — the foundational dimensions of the ISQ. Covers length, area, volume, angle, curvature, duration, frequency, velocity, acceleration, and related quantities.', highlights: ['Defines base quantities length and time, along with their derived quantities', 'Covers both plane and solid angles, including the radian and steradian as units of dimension one', 'Includes conversion factors between common units (e.g., degree to radian, km/h to m/s)', 'Second edition simplifies the table and makes definitions more physically precise'], storeUrl: 'https://www.iso.org/standard/64974.html' },
  { partKey: '4',  shortTitle: 'Mechanics', shortTitleFr: 'Mécanique',                              publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of mechanics — mass, force, pressure, energy, power, momentum, and related quantities that describe the motion and equilibrium of physical bodies.', highlights: ['Defines base quantity mass and its extensive network of derived mechanical quantities', 'Covers both Newtonian (classical) and relativistic momentum and energy', 'Distinguishes between weight (a force) and mass — a common source of confusion', 'Includes pressure, stress, viscosity, and surface tension alongside energy and power'], storeUrl: 'https://www.iso.org/standard/64975.html' },
  { partKey: '5',  shortTitle: 'Thermodynamics', shortTitleFr: 'Thermodynamique',                         publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of thermodynamics — temperature, heat, entropy, enthalpy, and related quantities describing thermal energy and its transformations.', highlights: ['Defines the base quantity thermodynamic temperature and its derived quantity Celsius temperature', 'Covers extensive and specific thermodynamic properties — entropy, enthalpy, Gibbs energy, Helmholtz energy', 'Includes heat transfer coefficients, thermal conductivity, and thermal resistance', 'Connects to Part 4 (mechanics) through pressure-volume work and to Part 9 (chemistry) through chemical thermodynamics'], storeUrl: 'https://www.iso.org/standard/64976.html' },
  { partKey: '6',  shortTitle: 'Electromagnetism', shortTitleFr: 'Électromagnétisme',                       publisher: 'IEC', edition: '2022 (2nd)', scope: "Names, symbols, and definitions for quantities and units of electromagnetism. Based on classical electromagnetism (Maxwell's equations) without reference to quantum field theories.", highlights: ['One of two IEC-published parts — developed by IEC/TC 25 in close cooperation with ISO/TC 12', 'Covers electric and magnetic fields, charge, current, voltage, resistance, capacitance, inductance, and electromagnetic waves', 'Second edition adds the elementary charge as a defined item and introduces induced voltage', 'Explains conventions for sinusoidal quantities, complex representations (phasors), and RMS values', 'Describes the unit hierarchy: SI units first, then accepted non-SI, then deprecated CGS units in informative annexes'], note: 'Conforms to the International Electrotechnical Vocabulary (IEC 60050) for terminology.', storeUrl: 'https://webstore.iec.ch/publication/60010' },
  { partKey: '7',  shortTitle: 'Light', shortTitleFr: 'Lumière',                    publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of light and optical radiation in the wavelength range of approximately 1 nm to 1 mm — bridging radiometric, photometric, and photon-based measurements.', highlights: ['Distinguishes three categories of quantities: radiometric (all EM radiation), photometric (visible light, weighted by human vision), and photon (particle count based)', 'Uses subscript conventions: "e" for energetic/radiometric, "v" for visible/photometric, "p" for photon quantities', 'Covers spectral quantities — derivatives with respect to wavelength, frequency, or wavenumber — and their mathematical interrelations', 'Explains the three visual regimes: photopic (daylight), scotopic (night), and mesopic (intermediate), each with different luminous efficiency functions', 'Retains the steradian in photometry and radiometry for practical convenience'], note: 'Cross-references Part 10 for ionizing radiation quantities. The spectral luminous efficacy values are based on CIE standards from 1924 (photopic) and 1951 (scotopic).', storeUrl: 'https://www.iso.org/standard/64977.html' },
  { partKey: '8',  shortTitle: 'Acoustics', shortTitleFr: 'Acoustique',                              publisher: 'ISO', edition: '2020',       scope: 'Names, symbols, definitions, and units for quantities of acoustics — sound pressure, intensity, power, impedance, and related quantities describing sound generation, propagation, and reception.', highlights: ['Covers sound pressure, particle velocity, sound intensity, sound power, and acoustic impedance', 'Includes logarithmic quantities (sound pressure level, sound power level) expressed in decibels', 'Addresses both airborne and structure-borne sound'], storeUrl: 'https://www.iso.org/standard/64978.html' },
  { partKey: '9',  shortTitle: 'Physical chemistry and molecular physics', shortTitleFr: 'Chimie physique et physique moléculaire', publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of physical chemistry and molecular physics — concentration, activity, reaction rates, transport properties, and molecular characteristics.', highlights: ['Uses specialized subscript and notation conventions: substance symbols as subscripts, state indicators in parentheses (s, l, g), asterisk for pure substances, plimsoll sign for standard states', 'Covers extensive and intensive thermodynamic properties alongside kinetic and transport quantities', 'Includes atomic and molecular properties — atomic number, mass number, relative atomic mass, electric dipole moment', 'Summation conventions ensure consistency across mixture and solution chemistry'], storeUrl: 'https://www.iso.org/standard/64979.html' },
  { partKey: '10', shortTitle: 'Atomic and nuclear physics', shortTitleFr: 'Physique atomique et nucléaire',             publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities used in atomic and nuclear physics — particle energies, cross sections, decay rates, radiation dosimetry, and nuclear reaction parameters.', highlights: ['Numerical values of fundamental constants sourced from CODATA recommended values — users advised to check for updates', 'Defines the electronvolt (eV) as the energy gained by an electron crossing a 1 V potential difference in vacuum', 'Discusses the important distinction between stochastic quantities (following probability distributions) and non-stochastic quantities (based on expected values)', 'Second edition aligns definitions with ICRU Report 85a and makes remarks more physically precise'], storeUrl: 'https://www.iso.org/standard/64980.html' },
  { partKey: '11', shortTitle: 'Characteristic numbers', shortTitleFr: 'Nombres caractéristiques',                 publisher: 'ISO', edition: '2019',       scope: 'Names, symbols, and definitions for characteristic numbers (dimensionless quantities) used in the description of transport and transfer phenomena — Reynolds, Mach, Prandtl, Nusselt, and many more.', highlights: ['Characteristic numbers are quantities of dimension one that describe behavior of natural and technical processes or reveal similarities between different processes', 'Often expressed as ratios of forces, energy, or characteristic times', 'The same equation can define different numbers when applied to different physical processes', 'Organized by process type: dynamic similarity, heat and mass transfer, magnetohydrodynamics, radiation transfer, and turbulence', 'Includes only the most commonly used numbers — alternative forms (inversions, squared versions) are generally deprecated'], storeUrl: 'https://www.iso.org/standard/64982.html' },
  { partKey: '12', shortTitle: 'Condensed matter physics', shortTitleFr: 'Physique de la matière condensée',               publisher: 'ISO', edition: '2019 (2nd)', scope: 'Names, symbols, definitions, and units for quantities of condensed matter physics — electrical and thermal conductivity, magnetic properties, lattice parameters, and solid-state phenomena.', highlights: ['Covers quantities describing the electronic, magnetic, thermal, and structural properties of solids and liquids', 'Includes lattice parameters, Debye temperature, effective mass, carrier density, and mobility', 'Addresses both crystalline and non-crystalline materials'], storeUrl: 'https://www.iso.org/standard/64980.html' },
  { partKey: '13', shortTitle: 'Information science', shortTitleFr: 'Science de l’information',      publisher: 'IEC', edition: '2025 (2nd)', scope: 'Names, symbols, and definitions for quantities and units used in information science and technology — information content, entropy, transfer rates, storage capacity, and prefixes for binary multiples.', highlights: ['One of two IEC-published parts — explicitly bilingual (English and French)', 'Defines binary prefixes: kibi (Ki), mebi (Mi), gibi (Gi), tebi (Ti), pebi (Pi), exbi (Ei), zebi (Zi), yobi (Yi)', 'Second edition adds robi (Ri) for 2⁹⁰ and quebi (Qi) for 2¹⁰⁰, matching the new SI prefixes ronna and quetta adopted at the 2022 CGPM', 'Succeeds subclauses 3.8 and 3.9 of IEC 60027-2:2005, the earlier standard for letter symbols in electrical technology'], storeUrl: 'https://webstore.iec.ch/publication/87379' },
]

type RawPartSection = Omit<PartSection, 'title'> & { title?: string; titleFr?: string }

const RAW_PART_SECTIONS: readonly RawPartSection[] = [
  { partKey: '3', parentDocument: '3', description: 'Length, area, volume, angle, time', descriptionFr: 'Longueur, aire, volume, angle, temps', icon: '⏱', accent: 'sky' },
  { partKey: '4', parentDocument: '4', description: 'Mass, force, pressure, energy, power', descriptionFr: 'Masse, force, pression, énergie, puissance', icon: '⚙', accent: 'slate' },
  { partKey: '5', parentDocument: '5', description: 'Temperature, heat, entropy', descriptionFr: 'Température, chaleur, entropie', icon: '🌡', accent: 'orange' },
  { partKey: '6', parentDocument: '6', description: 'Electric and magnetic quantities', descriptionFr: 'Grandeurs électriques et magnétiques', icon: '⚡', accent: 'amber' },
  { partKey: '7', parentDocument: '7', description: 'Photometric and radiometric quantities', descriptionFr: 'Grandeurs photométriques et radiométriques', icon: '☀', accent: 'yellow' },
  { partKey: '8', parentDocument: '8', description: 'Sound pressure, intensity, power', descriptionFr: 'Pression acoustique, intensité, puissance', icon: '🔊', accent: 'teal' },
  { partKey: '9', parentDocument: '9', description: 'Atomic and molecular physics', descriptionFr: 'Physique atomique et moléculaire', icon: '⚗', accent: 'emerald' },
  { partKey: '10', parentDocument: '10', description: 'Nuclear reactions, ionizing radiation', descriptionFr: 'Réactions nucléaires, rayonnement ionisant', icon: '⚛', accent: 'cyan' },
  { partKey: '11', parentDocument: '11', description: 'Dimensionless numbers for transport phenomena', descriptionFr: 'Nombres sans dimension pour les phénomènes de transport', icon: 'π', accent: 'indigo' },
  { partKey: '12', parentDocument: '12', description: 'Solid state physics quantities', descriptionFr: 'Grandeurs de l’état solide', icon: '💎', accent: 'rose' },
  { partKey: '13', parentDocument: '13', description: 'Information content and entropy', descriptionFr: 'Contenu informationnel et entropie', icon: 'ℹ', accent: 'blue' },
  { partKey: '2-5', parentDocument: '2', title: 'Variables & Functions', titleFr: 'Variables et fonctions', description: 'Variables, functions, and operators', descriptionFr: 'Variables, fonctions et opérateurs', icon: '𝝨', accent: 'violet' },
  { partKey: '2-6', parentDocument: '2', title: 'Elementary Geometry', titleFr: 'Géométrie élémentaire', description: 'Elementary and miscellaneous geometry', descriptionFr: 'Géométrie élémentaire et diverse', icon: '𝝨', accent: 'violet' },
  { partKey: '2-7', parentDocument: '2', title: 'Sets', titleFr: 'Ensembles', description: 'Set theory notation', descriptionFr: 'Notation de la théorie des ensembles', icon: '𝝨', accent: 'violet' },
  { partKey: '2-8', parentDocument: '2', title: 'Classical Logic', titleFr: 'Logique classique', description: 'Classical logic notation', descriptionFr: 'Notation de la logique classique', icon: '𝝨', accent: 'violet' },
  { partKey: '2-9', parentDocument: '2', title: 'Axiomatic Set Theory', titleFr: 'Théorie axiomatique des ensembles', description: 'Axiomatic theory of sets', descriptionFr: 'Théorie axiomatique des ensembles', icon: '𝝨', accent: 'violet' },
  { partKey: '2-10', parentDocument: '2', title: 'Numbers & Functions', titleFr: 'Nombres et fonctions', description: 'Numbers, functions, and special sets', descriptionFr: 'Nombres, fonctions et ensembles spéciaux', icon: '𝝨', accent: 'violet' },
  { partKey: '2-11', parentDocument: '2', title: 'Special Functions', titleFr: 'Fonctions spéciales', description: 'Constants and special functions', descriptionFr: 'Constantes et fonctions spéciales', icon: '𝝨', accent: 'violet' },
  { partKey: '2-12', parentDocument: '2', title: 'Number Theory', titleFr: 'Théorie des nombres', description: 'Primes, composites, divisibility', descriptionFr: 'Nombres premiers, composés, divisibilité', icon: '𝝨', accent: 'violet' },
  { partKey: '2-13', parentDocument: '2', title: 'Combinatorics', titleFr: 'Combinatoire', description: 'Sums, products, factorials, binomials', descriptionFr: 'Sommes, produits, factorielles, binômes', icon: '𝝨', accent: 'violet' },
  { partKey: '2-14', parentDocument: '2', title: 'Functions', titleFr: 'Fonctions', description: 'Function notation and operations', descriptionFr: 'Notation et opérations sur les fonctions', icon: '𝝨', accent: 'violet' },
  { partKey: '2-15', parentDocument: '2', title: 'Combinatorial Analysis', titleFr: 'Analyse combinatoire', description: 'Combinatorial analysis notation', descriptionFr: 'Notation de l’analyse combinatoire', icon: '𝝨', accent: 'violet' },
  { partKey: '2-16', parentDocument: '2', title: 'Calculus', titleFr: 'Calcul infinitésimal', description: 'Limits, derivatives, and integrals', descriptionFr: 'Limites, dérivées et intégrales', icon: '𝝨', accent: 'violet' },
  { partKey: '2-17', parentDocument: '2', title: 'Vectors & Matrices', titleFr: 'Vecteurs et matrices', description: 'Vector and matrix notation', descriptionFr: 'Notation vectorielle et matricielle', icon: '𝝨', accent: 'violet' },
  { partKey: '2-18', parentDocument: '2', title: 'Coordinates & Tensors', titleFr: 'Coordonnées et tenseurs', description: 'Coordinate systems and tensors', descriptionFr: 'Systèmes de coordonnées et tenseurs', icon: '𝝨', accent: 'violet' },
  { partKey: '2-19', parentDocument: '2', title: 'Transforms & Operators', titleFr: 'Transformées et opérateurs', description: 'Transforms and operators notation', descriptionFr: 'Notation des transformées et opérateurs', icon: '𝝨', accent: 'violet' },
  { partKey: '2-20', parentDocument: '2', title: 'Special Functions II', titleFr: 'Fonctions spéciales II', description: 'Additional special functions', descriptionFr: 'Fonctions spéciales supplémentaires', icon: '𝝨', accent: 'violet' },
]

export const PART_SECTIONS: readonly PartSection[] = RAW_PART_SECTIONS.map(section => {
  const parentDocument = RAW_PART_DOCUMENTS.find(doc => doc.partKey === section.parentDocument)
  const isBaseSection = section.partKey === section.parentDocument
  return {
    ...section,
    title: section.title ?? parentDocument?.shortTitle ?? '',
    titleFr: section.titleFr ?? (isBaseSection ? parentDocument?.shortTitleFr : undefined),
  }
})

export const PART_DOCUMENTS: readonly PartDocument[] = RAW_PART_DOCUMENTS.map(doc => ({
  ...doc,
  title: doc.shortTitle,
}))

export const PART_TITLES: Readonly<Record<string, string>> = Object.fromEntries(
  PART_DOCUMENTS.map(doc => [doc.partKey, doc.shortTitle]),
)

const PART_DOCUMENT_MAP = new Map(PART_DOCUMENTS.map(doc => [doc.partKey, doc]))

export function publisherOf(partKey: string): 'ISO' | 'IEC' {
  const doc = PART_DOCUMENT_MAP.get(getBasePart(partKey))
  return doc?.publisher ?? 'ISO'
}

export function partDocumentTitle(partKey: string): string | undefined {
  return PART_DOCUMENT_MAP.get(getBasePart(partKey))?.shortTitle
}


export interface PartDocumentFr {
  scope: string
  highlights: string[]
  note?: string
}

export const PART_DOCUMENT_FR: Readonly<Record<string, PartDocumentFr>> = {
  '1': {
    scope: 'Informations générales et définitions pour la série ISO 80000 & CEI 80000.',
    highlights: [],
  },
  '2': {
    scope: 'Spécifie les symboles mathématiques, explique leur signification et fournit leurs équivalents verbaux et applications. Couvre les symboles utilisés en sciences naturelles et en technique — des variables et fonctions de base à la théorie des ensembles, la logique, le calcul, les vecteurs, les tenseurs et les fonctions spéciales.',
    highlights: [
      'Organisé en 16 tableaux thématiques — chaque tableau donne le symbole, sa signification et sa lecture orale',
      'Les entrées servent à l’identification et à la communication, et non à des définitions mathématiques complètes',
      'Couvre la logique classique, la théorie axiomatique des ensembles, la combinatoire, le calcul, les systèmes de coordonnées et les transformées',
      'Remplace la première édition (2009) avec des précisions sur les types de police, les scalaires, les vecteurs et les tenseurs',
    ],
  },
  '3': {
    scope: 'Noms, symboles, définitions et unités des grandeurs d’espace et de temps — les dimensions fondamentales de l’ISQ. Couvre longueur, aire, volume, angle, courbure, durée, fréquence, vitesse, accélération et grandeurs associées.',
    highlights: [
      'Définit les grandeurs de base longueur et temps, ainsi que leurs grandeurs dérivées',
      'Couvre les angles plans et solides, y compris le radian et le stéradian comme unités de dimension un',
      'Inclut des facteurs de conversion entre unités courantes (p. ex. degré en radian, km/h en m/s)',
      'La deuxième édition simplifie le tableau et rend les définitions plus précises physiquement',
    ],
  },
  '4': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de mécanique — masse, force, pression, énergie, puissance, quantité de mouvement et grandeurs associées décrivant le mouvement et l’équilibre des corps physiques.',
    highlights: [
      'Définit la grandeur de base masse et son réseau étendu de grandeurs mécaniques dérivées',
      'Couvre la quantité de mouvement et l’énergie newtoniennes (classiques) et relativistes',
      'Distingue le poids (une force) de la masse — source fréquente de confusion',
      'Inclut pression, contrainte, viscosité et tension superficielle aux côtés de l’énergie et de la puissance',
    ],
  },
  '5': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de thermodynamique — température, chaleur, entropie, enthalpie et grandeurs associées décrivant l’énergie thermique et ses transformations.',
    highlights: [
      'Définit la grandeur de base température thermodynamique et sa grandeur dérivée température Celsius',
      'Couvre les propriétés thermodynamiques extensives et spécifiques — entropie, enthalpie, énergie de Gibbs, énergie de Helmholtz',
      'Inclut les coefficients de transfert thermique, la conductivité thermique et la résistance thermique',
      'Se relie à la partie 4 (mécanique) par le travail pression-volume et à la partie 9 (chimie) par la thermodynamique chimique',
    ],
  },
  '6': {
    scope: 'Noms, symboles et définitions des grandeurs et unités de l’électromagnétisme. Fondé sur l’électromagnétisme classique (équations de Maxwell) sans référence aux théories quantiques des champs.',
    highlights: [
      'L’une des deux parties publiées par la CEI — élaborée par IEC/TC 25 en étroite coopération avec ISO/TC 12',
      'Couvre champs électriques et magnétiques, charge, courant, tension, résistance, capacitance, inductance et ondes électromagnétiques',
      'La deuxième édition ajoute la charge élémentaire comme élément défini et introduit la tension induite',
      'Explique les conventions pour les grandeurs sinusoïdales, les représentations complexes (phaseurs) et les valeurs efficaces',
      'Décrit la hiérarchie des unités : unités SI d’abord, puis unités non-SI acceptées, puis unités CGS dépréciées en annexes informatives',
    ],
    note: 'Conforme au Vocabulaire électrotechnique international (CEI 60050) pour la terminologie.',
  },
  '7': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de la lumière et du rayonnement optique dans la gamme de longueurs d’onde d’environ 1 nm à 1 mm — faisant le lien entre mesures radiométriques, photométriques et photoniques.',
    highlights: [
      'Distingue trois catégories de grandeurs : radiométriques (tout rayonnement EM), photométriques (lumière visible pondérée par la vision humaine) et photoniques (basées sur le nombre de particules)',
      'Utilise des conventions d’indice : « e » pour énergétique/radiométrique, « v » pour visible/photométrique, « p » pour grandeurs photoniques',
      'Couvre les grandeurs spectrales — dérivées par rapport à la longueur d’onde, la fréquence ou le nombre d’onde — et leurs interrelations mathématiques',
      'Explique les trois régimes visuels : photopique (jour), scotopique (nuit) et mésopique (intermédiaire), chacun avec des fonctions d’efficacité lumineuse différentes',
      'Conserve le stéradian en photométrie et radiométrie par commodité pratique',
    ],
    note: 'Renvoie à la partie 10 pour les grandeurs de rayonnement ionisant. Les valeurs d’efficacité lumineuse spectrale reposent sur les normes CIE de 1924 (photopique) et 1951 (scotopique).',
  },
  '8': {
    scope: 'Noms, symboles, définitions et unités des grandeurs d’acoustique — pression acoustique, intensité, puissance, impédance et grandeurs associées décrivant la génération, la propagation et la réception du son.',
    highlights: [
      'Couvre pression acoustique, vitesse particulaire, intensité acoustique, puissance acoustique et impédance acoustique',
      'Inclut les grandeurs logarithmiques (niveau de pression acoustique, niveau de puissance acoustique) exprimées en décibels',
      'Traite du son aérien et du son transmis par les structures',
    ],
  },
  '9': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de chimie physique et de physique moléculaire — concentration, activité, vitesses de réaction, propriétés de transport et caractéristiques moléculaires.',
    highlights: [
      'Utilise des conventions d’indices et de notation spécialisées : symboles de substance en indice, indicateurs d’état entre parenthèses (s, l, g), astérisque pour les substances pures, signe plimsoll pour les états standard',
      'Couvre les propriétés thermodynamiques extensives et intensives aux côtés des grandeurs cinétiques et de transport',
      'Inclut les propriétés atomiques et moléculaires — numéro atomique, nombre de masse, masse atomique relative, moment dipolaire électrique',
      'Les conventions de sommation assurent la cohérence entre chimie des mélanges et des solutions',
    ],
  },
  '10': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de physique atomique et nucléaire — énergies de particules, sections efficaces, taux de désintégration, dosimétrie des rayonnements et paramètres des réactions nucléaires.',
    highlights: [
      'Valeurs numériques des constantes fondamentales issues des valeurs recommandées CODATA — les utilisateurs sont invités à vérifier les mises à jour',
      'Définit l’électronvolt (eV) comme l’énergie acquise par un électron franchissant une différence de potentiel de 1 V dans le vide',
      'Traite de la distinction importante entre grandeurs stochastiques (suivant des distributions de probabilité) et grandeurs non stochastiques (basées sur des valeurs attendues)',
      'La deuxième édition aligne les définitions sur le rapport ICRU 85a et rend les remarques physiquement plus précises',
    ],
  },
  '11': {
    scope: 'Noms, symboles et définitions des nombres caractéristiques (grandeurs sans dimension) utilisés pour décrire les phénomènes de transport et de transfert — Reynolds, Mach, Prandtl, Nusselt et bien d’autres.',
    highlights: [
      'Les nombres caractéristiques sont des grandeurs de dimension un qui décrivent le comportement de processus naturels et techniques ou révèlent des similitudes entre processus différents',
      'Souvent exprimés comme rapports de forces, d’énergies ou de temps caractéristiques',
      'La même équation peut définir des nombres différents selon le processus physique auquel elle s’applique',
      'Organisé par type de processus : similitude dynamique, transfert de chaleur et de masse, magnétohydrodynamique, transfert radiatif et turbulence',
      'Ne contient que les nombres les plus couramment utilisés — les formes alternatives (inverses, versions au carré) sont généralement dépréciées',
    ],
  },
  '12': {
    scope: 'Noms, symboles, définitions et unités des grandeurs de physique de la matière condensée — conductivité électrique et thermique, propriétés magnétiques, paramètres de réseau et phénomènes de l’état solide.',
    highlights: [
      'Couvre les grandeurs décrivant les propriétés électroniques, magnétiques, thermiques et structurales des solides et des liquides',
      'Inclut paramètres de réseau, température de Debye, masse effective, densité de porteurs et mobilité',
      'Traite des matériaux cristallins et non cristallins',
    ],
  },
  '13': {
    scope: 'Noms, symboles, définitions et unités des grandeurs et unités utilisées en science et technologie de l’information — contenu informationnel, entropie, débits, capacité de stockage et préfixes binaires.',
    highlights: [
      'L’une des deux parties publiées par la CEI — explicitement bilingue (anglais et français)',
      'Définit les préfixes binaires : kibi (Ki), mebi (Mi), gibi (Gi), tebi (Ti), pebi (Pi), exbi (Ei), zebi (Zi), yobi (Yi)',
      'La deuxième édition ajoute robi (Ri) pour 2⁹⁰ et quebi (Qi) pour 2¹⁰⁰, alignés sur les nouveaux préfixes SI ronna et quetta adoptés à la CGPM 2022',
      'Succède aux sous-articles 3.8 et 3.9 de la CEI 60027-2:2005, norme antérieure pour les symboles littéraux en électrotechnique',
    ],
  },
}
