import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site.config'

export const dynamic = 'force-static'

const CONTENT = join(process.cwd(), 'content')
const files = (folder: string) =>
  readdirSync(join(CONTENT, folder)).filter((name) => name.endsWith('.md'))

/** Every page people should find: the files in content/, and the policy pages. */
export const routes: readonly { path: string }[] = [
  ...files('pages').map((name) => {
    const address = /^address:\s*(\S+)/m.exec(readFileSync(join(CONTENT, 'pages', name), 'utf8'))
    return address?.[1].replace(/(.)\/$/, '$1') ?? '/'
  }),
  ...files('posts').map((name) => `/blog/${name.replace(/^\d{4}-\d{2}-\d{2}-|\.md$/g, '')}`),
  '/cookie-policy',
  '/donation-policy',
  '/vulnerability-disclosure-policy',
  '/security-acknowledgements',
]
  .sort()
  .map((path) => ({ path }))

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map(({ path }) => ({ url: siteUrl(path) }))
}
