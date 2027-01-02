#!/usr/bin/env node
/**
 * Builds the Nolef Turns website from the plain files in content/.
 *
 *   node scripts/build-site.mjs [folder]      (default: out)
 *
 * Runs after "next build", which makes the policy pages, sitemap and robots
 * file. It needs nothing installed, so the site itself can also be built alone.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from './site/content.mjs'
import { escapeHtml } from './site/markdown.mjs'
import {
  blogAddress,
  blogList,
  layouts,
  notFoundPage,
  policyPage,
  postPage,
  shell,
} from './site/templates.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Made by "next build" from src/app/, then put in this site's own design. */
const POLICIES = [
  'cookie-policy',
  'donation-policy',
  'vulnerability-disclosure-policy',
  'security-acknowledgements',
]

/** Today in the charity's own time zone, as 2027-01-31. */
const todayInVirginia = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

export function buildSite(out, options = {}) {
  const content = loadContent(ROOT)
  const cname = join(ROOT, 'public/CNAME')
  const domain = existsSync(cname) ? readFileSync(cname, 'utf8').trim() : ''
  const base = (options.base ?? process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '')
  const url = (path) =>
    path.startsWith('/') && !path.startsWith('//')
      ? encodeURI(decodeURI(base + withSlash(path)))
      : path
  const ctx = {
    ...content,
    base,
    url,
    preview: !domain,
    origin: domain ? `https://${domain}` : 'https://freeforcharity.github.io',
    today: options.today ?? todayInVirginia(),
    icons: JSON.parse(readFileSync(join(ROOT, 'scripts/site/icons.json'), 'utf8')),
    repository: process.env.GITHUB_REPOSITORY || 'FreeForCharity/FFC-EX-nolefturns.org',
  }
  const { site, pages, posts } = content
  const made = new Map()
  const save = (address, page) => {
    if (made.has(address)) throw new Error(`Two pages have the address ${address}`)
    made.set(address, page)
    const file = join(out, address, address.endsWith('.html') ? '' : 'index.html')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, page)
  }
  const common = { title: site.pageTitle, description: site.searchDescription }

  cpSync(join(ROOT, 'public'), out, { recursive: true })
  for (const page of pages) {
    const { layout, address, title, description, photo } = page.fields
    const meta = {
      ...common,
      ...(title && { title }),
      ...(description && { description }),
      image: photo,
    }
    if (layout === 'blog') {
      const size = Number(page.fields['posts per page']) || 24
      const total = Math.ceil(posts.length / size)
      for (let n = 1; n <= total; n++)
        save(
          blogAddress(n),
          shell(
            {
              ...meta,
              address: blogAddress(n),
              main: blogList(page, posts.slice((n - 1) * size, n * size), n, total, ctx),
            },
            ctx
          )
        )
      continue
    }
    if (!layouts[layout]) throw new Error(`${page.file}: there is no layout called "${layout}"`)
    save(
      address,
      shell({ ...meta, address, home: layout === 'home', main: layouts[layout](page, ctx) }, ctx)
    )
  }
  for (const post of posts)
    save(
      `/blog/${post.slug}/`,
      shell(
        {
          ...common,
          image: post.fields.photo,
          address: `/blog/${post.slug}/`,
          main: postPage(post, ctx),
        },
        ctx
      )
    )
  for (const name of POLICIES) {
    const file = join(out, name, 'index.html')
    if (!existsSync(file)) continue
    const built = readFileSync(file, 'utf8')
    const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(built)?.[1]
    const heading = /<title>([^<|]+)/.exec(built)?.[1].trim()
    if (!heading || !main)
      throw new Error(`The ${name} page came out of "next build" without a title`)
    const address = `/${name}/`
    save(
      address,
      shell(
        { ...common, title: `${heading} | ${site.name}`, address, main: policyPage(heading, main) },
        ctx
      )
    )
  }
  const missing = shell(
    { ...common, address: '/404.html', hide: true, main: notFoundPage(ctx) },
    ctx
  )
  save('/404.html', missing)
  if (existsSync(join(out, '404'))) save('/404/', missing) // "next build" writes both

  const forwards = [...content.redirects]
  for (const post of posts) {
    const from = `/${post.slug}/`
    if (!made.has(from) && !forwards.some((r) => r.from === from))
      forwards.push({ from, to: `/blog/${post.slug}/` })
  }
  for (const { from, to } of forwards) {
    if (to.startsWith('/') && !made.has(to))
      throw new Error(`content/redirects.txt: ${to} is not a page on this site`)
    const target = escapeHtml(url(to))
    const name = from
      .split('/')
      .filter(Boolean)
      .at(-1)
      .split('-')
      .map((w) => (w === 'of' ? w : w[0].toUpperCase() + w.slice(1)))
      .join(' ')
    save(
      from,
      `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"/><title>${escapeHtml(name)}: this page has moved</title><meta name="robots" content="noindex"/><link rel="canonical" href="${to.startsWith('/') ? ctx.origin : ''}${target}"/><meta http-equiv="refresh" content="0; url=${target}"/></head><body><p>This page has moved. <a href="${target}">Go to the new page</a>.</p></body></html>\n`
    )
  }
  return {
    pages: made.size - forwards.length,
    forwards: forwards.length,
    posts: posts.length,
    events: content.events.length,
  }
}

/** /team -> /team/, leaving files, questions and #places alone. */
function withSlash(path) {
  const [, main, rest] = /^([^?#]*)(.*)$/.exec(path)
  return main.endsWith('/') || /\.[a-z0-9]+$/i.test(main) ? path : `${main}/${rest}`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const n = buildSite(resolve(process.argv[2] ?? 'out'))
    console.log(
      `Built ${n.pages} pages (${n.posts} posts, ${n.events} events) and ${n.forwards} forwarding addresses.`
    )
  } catch (error) {
    console.error(`\nThe website was not built.\n${error.message}\n`)
    process.exit(1)
  }
}
