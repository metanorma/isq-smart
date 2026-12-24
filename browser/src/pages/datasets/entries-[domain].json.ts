import type { APIRoute, GetStaticPaths } from 'astro'
import { buildEntryBrowserIndex } from '../../data/entryBrowserIndex'

export const getStaticPaths: GetStaticPaths = () => [
  { params: { domain: 'quantities' } },
  { params: { domain: 'math' } },
]

export const GET: APIRoute = ({ params }) => {
  const domain = params.domain === 'math' ? 'math' : 'quantities'
  const index = buildEntryBrowserIndex(domain)
  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `inline; filename="entries-${domain}.json"`,
    },
  })
}
