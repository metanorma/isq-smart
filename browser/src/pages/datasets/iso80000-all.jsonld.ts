import type { APIRoute } from 'astro'
import { buildDatasetJsonLd } from '../../data/datasetExport'

export const GET: APIRoute = async () => {
  const jsonLd = await buildDatasetJsonLd()
  return new Response(JSON.stringify(jsonLd, null, 2), {
    headers: {
      'Content-Type': 'application/ld+json; charset=utf-8',
      'Content-Disposition': 'inline; filename="iso80000-all.jsonld"',
    },
  })
}
