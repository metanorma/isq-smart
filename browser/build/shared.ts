/**
 * Shared build constants — single source of truth for the build pipeline.
 *
 * Any constant used by more than one build stage lives here so that stages
 * never duplicate values that must stay in sync.
 */

/**
 * Human-readable titles for ISO 80000 & IEC 80000 parts.
 *
 * Used by:
 *   - build-xrefs   (xref map entries for `iso80000-N` / `iec80000-N`)
 *   - build-documents (publication document titles)
 *
 * Part 6 and Part 13 are IEC-published; the rest are ISO-published.
 */
export { PART_TITLES } from '../src/data/partMetadata'
