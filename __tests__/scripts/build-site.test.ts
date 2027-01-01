/** @jest-environment node */
// The website is built from content/ by scripts/build-site.mjs. These tests
// build it once and check what a visitor would notice first: missing pages,
// links that go nowhere, pictures that are not there.
import { execFileSync, spawnSync } from 'child_process'
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const ROOT = join(__dirname, '..', '..')
const BASE = '/FFC-EX-nolefturns.org'
let out: string
const pages: { address: string; html: string }[] = []

function walk(dir: string, prefix = ''): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, `${prefix}/${name}`)
    else if (name.endsWith('.html'))
      pages.push({ address: `${prefix}/${name}`, html: readFileSync(full, 'utf8') })
  }
}

beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), 'nolef-'))
  execFileSync('node', ['scripts/build-site.mjs', out], {
    cwd: ROOT,
    env: { ...process.env, NEXT_PUBLIC_BASE_PATH: BASE },
  })
  walk(out)
})
afterAll(() => rmSync(out, { recursive: true, force: true }))

const posts = readdirSync(join(ROOT, 'content/posts'))

it('makes a page for every post and every file in content/pages', () => {
  for (const name of posts) {
    const slug = name.replace(/^\d{4}-\d{2}-\d{2}-|\.md$/g, '')
    expect(existsSync(join(out, 'blog', slug, 'index.html'))).toBe(true)
  }
  for (const name of readdirSync(join(ROOT, 'content/pages'))) {
    const address = /^address: (\S+)/m.exec(
      readFileSync(join(ROOT, 'content/pages', name), 'utf8')
    )?.[1]
    expect(existsSync(join(out, address as string, 'index.html'))).toBe(true)
  }
})

it('has no link or picture on the site that goes nowhere', () => {
  // Made by "next build", which does not run here.
  const fromNext =
    /^\/(manifest\.webmanifest|(cookie-policy|donation-policy|vulnerability-disclosure-policy|security-acknowledgements)\/)$/
  const broken = new Set<string>()
  for (const { address, html } of pages) {
    const found = [
      ...[...html.matchAll(/\s(?:href|src|data)="(\/[^"]*)"/g)].map((m) => m[1]),
      ...[...html.matchAll(/url\((\/[^)]*)\)/g)].map((m) => m[1]),
    ]
    for (const link of found) {
      if (!link.startsWith(`${BASE}/`)) broken.add(`${address}: ${link} misses ${BASE}`)
      const path = decodeURI(link.slice(BASE.length)).replace(/[?#].*$/, '')
      const file = join(out, path, path.endsWith('/') ? 'index.html' : '')
      if (!fromNext.test(path) && !existsSync(file)) broken.add(`${address}: ${link}`)
    }
  }
  expect([...broken]).toEqual([])
})

it('needs nothing from Sanity or from the old host', () => {
  const needed = pages.filter(({ html }) =>
    /(?:src|href|data)="[^"]*(?:sanity\.io|cdn-cgi|_next\/static)/.test(html)
  )
  expect(needed.map((p) => p.address)).toEqual([])
})

it('has one main heading and the FFC footer on every page', () => {
  const wrong = pages
    .filter(({ html }) => !html.includes('http-equiv="refresh"'))
    .filter(
      ({ html }) =>
        (html.match(/<main/g) ?? []).length !== 1 ||
        !/<h1/.test(html) ||
        (html.match(/id="ffc-standard-footer"/g) ?? []).length !== 1
    )
  expect(wrong.map((p) => p.address)).toEqual([])
})

it('keeps the old WordPress address of every post working', () => {
  const page = readFileSync(join(out, 'happy-new-year-2018', 'index.html'), 'utf8')
  expect(page).toContain(`url=${BASE}/blog/happy-new-year-2018/`)
})

describe('a mistake in a file stops the build and says what to fix', () => {
  let copy: string
  beforeAll(() => {
    copy = mkdtempSync(join(tmpdir(), 'nolef-copy-'))
    cpSync(join(ROOT, 'content'), join(copy, 'content'), { recursive: true })
    cpSync(join(ROOT, 'scripts'), join(copy, 'scripts'), { recursive: true })
    symlinkSync(join(ROOT, 'public'), join(copy, 'public'))
  })
  afterAll(() => rmSync(copy, { recursive: true, force: true }))

  const build = (text: string) => {
    const file = join(copy, 'content/events/2027-03-14-open-house.md')
    writeFileSync(file, text)
    const run = spawnSync('node', ['scripts/build-site.mjs', join(copy, 'out')], {
      cwd: copy,
      encoding: 'utf8',
    })
    rmSync(file)
    return run
  }

  it.each([
    [
      'a date that is not real',
      '---\ntitle: A\ndate: March 14\n---\n',
      /"date" must be a real date/,
    ],
    ['no title', '---\ndate: 2027-03-14\n---\n', /please add a line "title: \.\.\."/],
    ['a missing line of dashes', 'title: A\ndate: 2027-03-14\n', /between two lines of ---/],
    [
      'a picture that is not there',
      '---\ntitle: A\ndate: 2027-03-14\nflyer: /media/events/none.jpg\n---\n',
      /there is no file at public\/media\/events\/none\.jpg/,
    ],
  ])('%s', (_name, text, message) => {
    const run = build(text)
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('content/events/2027-03-14-open-house.md')
    expect(run.stderr).toMatch(message)
  })

  it('a correct event builds', () => {
    expect(build('---\ntitle: Open House\ndate: 2027-03-14\n---\n\nCome in.\n').status).toBe(0)
  })
})
