/**
 * The small Markdown dialect the files in content/ are written in.
 *
 * Kept to what the site uses, with no packages to install, so a person can
 * learn it from content/README.md in a few minutes:
 *
 *   ## Heading          **bold**   _italic_   <u>underlined</u>   ~~struck~~
 *   - list item         1. numbered item      > quote             ---
 *   [words](address)    ![what the photo shows](/media/posts/photo.jpg)
 *   [button: Words](address)        [video: Title](https://www.youtube.com/embed/ID)
 *   +++ Question        (starts a section that opens when pressed)
 *
 * A single line break stays a line break.
 */

const S = {
  p: 'font-family:var(--font-body);color:var(--coal);font-size:1rem;line-height:1.75;margin-bottom:1.25rem',
  h1: 'font-family:var(--font-headline);color:var(--cobalt);font-size:2.25rem;margin-top:2rem;margin-bottom:1rem;letter-spacing:0.04em',
  h2: 'font-family:var(--font-headline);color:var(--cobalt);font-size:1.75rem;margin-top:2rem;margin-bottom:0.75rem;letter-spacing:0.04em',
  h3: 'font-family:var(--font-subhead);color:var(--cobalt);font-size:1.35rem;margin-top:1.5rem;margin-bottom:0.5rem',
  list: 'font-family:var(--font-body);color:var(--coal);padding-left:1.5rem;margin-bottom:1.25rem;line-height:1.75',
  quote:
    'font-family:var(--font-body);color:var(--coal);border-left:4px solid var(--teal);padding-left:1rem;margin-left:0;margin-right:0;margin-top:1.5rem;margin-bottom:1.5rem;font-style:italic',
  link: 'color:var(--teal);text-decoration:underline;word-break:break-word',
  button:
    'background-color:var(--sunshine);color:var(--coal);padding:0.75rem 1.5rem;border-radius:4px;text-decoration:none;font-family:var(--font-subhead);font-weight:bold;display:inline-block;text-align:center;max-width:100%;word-break:break-word',
  summary:
    'font-family:var(--font-subhead);color:var(--cobalt);font-size:1rem;letter-spacing:0.03em;padding:1rem 1.25rem;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center',
}
export const buttonStyle = S.button

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
export const escapeHtml = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ENTITIES[c])

const isOutside = (href) => /^https?:/i.test(href)

/** Attributes for a link: outside links open in a new tab, as on the live site. */
export function linkAttrs(href, url) {
  const safe = /^(https?:|mailto:|tel:|\/|#|\?)/i.test(href) ? href : '#'
  return `href="${escapeHtml(url(safe))}"${isOutside(safe) ? ' target="_blank" rel="noopener noreferrer"' : ''}`
}

const MARKS = [
  ['**', '<strong style="font-weight:700">', '</strong>'],
  ['~~', '<del>', '</del>'],
  ['_', '<em>', '</em>'],
]

/** Where a mark closes: skips escaped characters and anything inside a link's address. */
function findClose(text, from, mark) {
  for (let i = from; i < text.length; i++) {
    if (text[i] === '\\') i++
    else if (text[i] === ']' && text[i + 1] === '(') i = Math.max(i, text.indexOf(')', i))
    else if (text.startsWith(mark, i) && !/\s/.test(text[i - 1])) {
      if (mark === '_' && /\w/.test(text[i + 1] ?? '')) continue
      return i
    }
  }
  return -1
}

export function inline(text, url) {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '\\' && i + 1 < text.length) {
      out += escapeHtml(text[++i])
      continue
    }
    if (c === '\n') {
      out += '<br/>'
      continue
    }
    if (text.startsWith('<u>', i)) {
      const end = text.indexOf('</u>', i)
      if (end > 0) {
        out += `<span style="text-decoration:underline">${inline(text.slice(i + 3, end), url)}</span>`
        i = end + 3
        continue
      }
    }
    const mark = MARKS.find(([m]) => text.startsWith(m, i) && /\S/.test(text[i + m.length] ?? ' '))
    if (mark && !(mark[0] === '_' && (/\w/.test(text[i - 1] ?? '') || text[i + 1] === '_'))) {
      const end = findClose(text, i + mark[0].length, mark[0])
      if (end > 0) {
        out += mark[1] + inline(text.slice(i + mark[0].length, end), url) + mark[2]
        i = end + mark[0].length - 1
        continue
      }
    }
    if (c === '[') {
      const link = /^\[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)/.exec(text.slice(i))
      if (link) {
        out += `<a ${linkAttrs(link[2], url)} style="${S.link}">${inline(link[1], url)}</a>`
        i += link[0].length - 1
        continue
      }
    }
    out += escapeHtml(c)
  }
  return out
}

/** Turns "- " and "1. " lines, indented for a list inside a list, into nested lists. */
function list(lines, url) {
  const items = lines.map((line) => {
    const m = /^(\s*)(-|\d+\.)\s+(.*)$/.exec(line)
    return { depth: m[1].length, ordered: m[2] !== '-', text: m[3] }
  })
  let at = 0
  const build = (depth) => {
    const tag = items[at].ordered ? 'ol' : 'ul'
    let out = `<${tag} style="${S.list}">`
    while (at < items.length && items[at].depth >= depth) {
      out += `<li style="margin-bottom:0.4rem">${inline(items[at].text, url)}`
      at++
      if (at < items.length && items[at].depth > depth) out += build(items[at].depth)
      out += '</li>'
    }
    return `${out}</${tag}>`
  }
  return build(items[0].depth)
}

export function video(title, src) {
  return `<div style="margin-top:1.5rem;margin-bottom:1.5rem"><iframe src="${escapeHtml(src)}" title="${escapeHtml(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen style="display:block;width:100%;height:auto;aspect-ratio:16 / 9;border:0;border-radius:8px"></iframe></div>`
}

function block(text, url) {
  const one = (re) => re.exec(text)
  let m
  if (/^---+$/.test(text))
    return '<hr style="border:none;border-top:2px solid var(--teal);margin:2rem 0;opacity:0.3"/>'
  if ((m = one(/^(#{1,6})\s+(.*)$/s))) {
    const tag = `h${m[1].length}`
    return `<${tag}${S[tag] ? ` style="${S[tag]}"` : ''}>${inline(m[2], url)}</${tag}>`
  }
  if ((m = one(/^!\[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)$/))) {
    const alt = escapeHtml(m[1].replace(/\\(.)/g, '$1'))
    // The old blog's emoji were tiny pictures; keep them at the size they were drawn.
    if (m[2].startsWith('/media/emoji/'))
      return `<p style="${S.p}"><img src="${url(m[2])}" alt="${alt}" width="32" height="32"/></p>`
    return `<figure style="margin:1.5rem 0;border-radius:8px;overflow:hidden"><img src="${escapeHtml(url(m[2]))}" alt="${alt}" loading="lazy" style="width:100%;height:auto;display:block"/></figure>`
  }
  if ((m = one(/^\[video:\s*((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)$/)))
    return video(m[1].replace(/\\(.)/g, '$1'), m[2])
  if ((m = one(/^\[button:\s*((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)$/)))
    return `<div style="text-align:center;margin-top:2rem;margin-bottom:2rem"><a ${linkAttrs(m[2], url)} style="${S.button}">${inline(m[1], url)}</a></div>`
  const lines = text.split('\n')
  if (lines.every((l) => /^\s*(-|\d+\.)\s+/.test(l))) return list(lines, url)
  if (lines.every((l) => /^>/.test(l)))
    return `<blockquote style="${S.quote}">${inline(lines.map((l) => l.replace(/^>\s?/, '')).join('\n'), url)}</blockquote>`
  return `<p style="${S.p}">${inline(text, url)}</p>`
}

export const splitBlocks = (markdown) =>
  markdown
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)
    .map((b) => b.replace(/^\n+|\s+$/g, ''))
    .filter((b) => b.trim())

export const render = (markdown, url) =>
  splitBlocks(markdown)
    .map((b) => block(b, url))
    .join('\n')

/** "+++ Question" sections, each opening and closing when pressed. */
export function questions(markdown, url) {
  const groups = []
  for (const b of splitBlocks(markdown)) {
    const m = /^\+\+\+\s+(.*)$/s.exec(b)
    if (m) groups.push({ title: m[1], body: [] })
    else if (groups.length) groups.at(-1).body.push(b)
    else throw new Error('this page needs a line starting with "+++ " before its first words')
  }
  return groups
    .map(
      (g) =>
        `<details style="background-color:white;border-radius:6px;border:1px solid var(--mint);overflow:hidden"><summary style="${S.summary}">${inline(g.title, url)}<span aria-hidden="true" style="font-family:var(--font-body);font-size:1.25rem;color:var(--teal);flex-shrink:0;margin-left:1rem">+</span></summary><div style="padding:0 1.25rem 1.25rem;font-family:var(--font-body);color:var(--coal);font-size:0.95rem;line-height:1.7">${g.body.map((b) => block(b, url)).join('\n')}</div></details>`
    )
    .join('\n')
}
