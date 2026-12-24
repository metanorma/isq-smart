/** Canonical URL/IRI slug for a unit name. Shared by build stages and RDF serializers. */
export function unitSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}
