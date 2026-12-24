import type { APIRoute } from 'astro'
import { buildDatasetTurtle } from '../../data/datasetExport'

export const GET: APIRoute = async () => {
  const turtle = await buildDatasetTurtle()
  return new Response(turtle, {
    headers: {
      'Content-Type': 'text/turtle; charset=utf-8',
      'Content-Disposition': 'inline; filename="iso80000-all.ttl"',
    },
  })
}
