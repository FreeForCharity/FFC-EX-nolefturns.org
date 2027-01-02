/** Reads the plain files in content/ and says, in words, what is wrong with one. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** A file starts with "name: value" lines between two --- lines; the rest is the text. */
export function parseFile(raw, file) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/.exec(text)
  if (!m)
    throw new Error(
      `${file}: the top of the file must be "name: value" lines between two lines of ---`
    )
  const fields = {}
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const at = line.indexOf(':')
    if (at < 1)
      throw new Error(`${file}: this line at the top needs a colon after its name: "${line}"`)
    fields[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim()
  }
  return { fields, body: m[2].trim(), file }
}

const read = (root, path) => parseFile(readFileSync(join(root, path), 'utf8'), path)

const folder = (root, dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => ({ ...read(root, `${dir}/${f}`), name: f.slice(0, -3) }))

function realDate(value, file, name = 'date') {
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(value ?? '')
  const d = ok ? new Date(`${value}T12:00:00Z`) : new Date(NaN)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value)
    throw new Error(
      `${file}: "${name}" must be a real date written like 2027-01-31, not "${value ?? ''}"`
    )
  return value
}

function need(entry, ...names) {
  for (const n of names)
    if (!entry.fields[n]) throw new Error(`${entry.file}: please add a line "${n}: ..." at the top`)
}

export function loadContent(root) {
  const site = JSON.parse(readFileSync(join(root, 'content/site.json'), 'utf8'))
  const announcements = read(root, 'content/announcements.md')
  if (announcements.fields['popup last day'])
    realDate(announcements.fields['popup last day'], announcements.file, 'popup last day')

  const posts = folder(root, 'content/posts').map((p) => {
    need(p, 'title', 'date')
    const slug = p.name.replace(/^\d{4}-\d{2}-\d{2}-/, '')
    if (!/^[a-z0-9_-]+$/.test(slug))
      throw new Error(
        `${p.file}: the file name becomes the address, so use only small letters, numbers and hyphens`
      )
    return { ...p, slug, date: realDate(p.fields.date, p.file) }
  })
  posts.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      Number(a.fields.order ?? 0) - Number(b.fields.order ?? 0) ||
      a.slug.localeCompare(b.slug)
  )
  const seen = new Map()
  for (const p of posts) {
    if (seen.has(p.slug))
      throw new Error(`${p.file} and ${seen.get(p.slug)} would have the same address`)
    seen.set(p.slug, p.file)
  }

  const events = folder(root, 'content/events').map((e) => {
    need(e, 'title', 'date')
    const date = realDate(e.fields.date, e.file)
    const last = e.fields['last day'] ? realDate(e.fields['last day'], e.file, 'last day') : date
    if (last < date) throw new Error(`${e.file}: "last day" is before "date"`)
    return { ...e, date, last }
  })

  const pages = folder(root, 'content/pages').map((p) => {
    need(p, 'layout', 'address', 'heading')
    if (!/^\/([a-z0-9/-]+\/)?$/.test(p.fields.address))
      throw new Error(`${p.file}: "address" must look like /team/`)
    return p
  })

  for (const entry of [announcements, ...posts, ...events, ...pages]) {
    const used = [...entry.body.matchAll(/\]\((\/media\/[^)\s]+)\)/g)].map((m) => m[1])
    for (const n of ['photo', 'flyer', 'flyer to download'])
      if (entry.fields[n]) used.push(entry.fields[n])
    for (const path of used)
      if (path.startsWith('/') && !existsSync(join(root, 'public', path)))
        throw new Error(
          `${entry.file}: there is no file at public${path}. Check the spelling, or upload it there`
        )
  }

  const redirects = readFileSync(join(root, 'content/redirects.txt'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const m = /^(\/\S*)\s+->\s+(\S+)$/.exec(l)
      if (!m)
        throw new Error(`content/redirects.txt: this line must look like "/old/ -> /new/": ${l}`)
      return { from: m[1], to: m[2] }
    })
  return { site, announcements, posts, events, pages, redirects }
}
