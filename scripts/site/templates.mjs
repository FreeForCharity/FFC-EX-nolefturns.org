/**
 * The look of each kind of page. The markup, class names and styles are the
 * live nolefturns.org's own, so a page built here matches the page it copies.
 * Words never live here: they come from content/.
 */
import {
  buttonStyle,
  escapeHtml as e,
  inline,
  linkAttrs,
  questions,
  render,
  splitBlocks,
} from './markdown.mjs'

const DARK =
  'padding:var(--section-pad-y) var(--section-pad-x);background-color:var(--cobalt);color:white;text-align:center'
const LIGHT = 'padding:var(--section-pad-y) var(--section-pad-x);background-color:var(--slate)'
const TEAL =
  'padding:var(--section-pad-y) var(--section-pad-x);background-color:var(--teal);text-align:center'
const ARTICLE = (edge) =>
  `background-color:white;border-radius:8px;padding:clamp(1.5rem, 4vw, 3rem);max-width:780px;margin:0 auto;border-top:4px solid var(--${edge});box-shadow:0 4px 14px rgba(23, 32, 56, 0.06)`
const PAGE_TITLE =
  'font-family:var(--font-headline);font-size:3rem;letter-spacing:0.1em;margin-bottom:1rem'
const PLAIN_TITLE =
  'font-family:var(--font-headline);color:white;font-size:clamp(1.75rem, 4vw, 2.75rem);letter-spacing:0.04em;line-height:1.25;max-width:800px;margin:0 auto'
const INTRO =
  'font-family:var(--font-body);font-size:1.1rem;color:var(--mint);max-width:600px;margin:0 auto;line-height:1.7'
const YELLOW =
  'background-color:var(--sunshine);color:var(--coal);text-decoration:none;font-family:var(--font-subhead);font-weight:bold'

const section = (style, body, more = '') =>
  `<section class="section-shell" style="${style}"${more}>${body}</section>`

function hero(page) {
  const { heading, intro } = page.fields
  return section(
    DARK,
    `<h1 class="page-title" style="${PAGE_TITLE}">${e(heading)}</h1>${intro ? `<p style="${INTRO}">${e(intro)}</p>` : ''}`
  )
}

function closing(page, ctx) {
  const f = page.fields
  if (!f['closing heading']) return ''
  const small = f['closing small text']
  let end = ''
  if (f['closing button'])
    end = `<a ${linkAttrs(f['closing link'], ctx.url)} style="${YELLOW};padding:0.75rem 2rem;border-radius:4px;display:inline-block">${e(f['closing button'])}</a>`
  if (f['closing email'])
    end = `<p style="font-family:var(--font-subhead);color:var(--sunshine);font-size:1.1rem"><a href="mailto:${e(f['closing email'])}" style="color:inherit">${e(f['closing email'])}</a></p>`
  return section(
    TEAL,
    `<h2 style="font-family:var(--font-headline);color:white;font-size:2rem;margin-bottom:1rem">${e(f['closing heading'])}</h2><p style="font-family:var(--font-body);color:white;margin-bottom:${small || f['closing email'] ? '0.5rem' : '2rem'};line-height:1.7">${e(f['closing text'])}</p>${small ? `<p style="font-family:var(--font-body);color:white;margin-bottom:2rem;font-size:0.95rem">${e(small)}</p>` : ''}${end}`
  )
}

const initials = (name) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')

/** "## Heading" groups, with any "name: value" lines under each heading read as facts. */
function groups(page) {
  const out = []
  for (const b of splitBlocks(page.body)) {
    const h = /^##\s+(.*)$/.exec(b)
    if (h) out.push({ title: h[1], facts: {}, blocks: [] })
    else if (!out.length) throw new Error(`${page.file}: start with a line like "## Name"`)
    else if (b.split('\n').every((l) => /^[a-z][a-z ]*:\s/.test(l)))
      for (const l of b.split('\n'))
        out.at(-1).facts[l.slice(0, l.indexOf(':'))] = l.slice(l.indexOf(':') + 1).trim()
    else out.at(-1).blocks.push(b)
  }
  return out
}

const LONG_DATE = { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
export const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', LONG_DATE)

export const layouts = {
  article: (page, ctx) =>
    section(DARK, `<h1 style="${PLAIN_TITLE}">${e(page.fields.heading)}</h1>`) +
    section(LIGHT, `<article style="${ARTICLE('cobalt')}">${render(page.body, ctx.url)}</article>`),

  founder: (page, ctx) =>
    section(
      DARK.replace(';text-align:center', ''),
      `<div style="max-width:900px;margin:0 auto;display:flex;gap:3rem;align-items:center;flex-wrap:wrap"><div role="img" aria-label="Photo of Sheba Williams" style="width:180px;height:180px;border-radius:50%;flex-shrink:0;background-image:url(${ctx.url(page.fields.photo)});background-size:cover;background-position:center;border:4px solid rgba(255,255,255,0.2)"></div><div style="flex:1;min-width:220px"><h1 style="font-family:var(--font-headline);font-size:clamp(1.75rem, 4vw, 2.75rem);letter-spacing:0.04em;color:white;margin-bottom:0.75rem;line-height:1.2">${e(page.fields.heading)}</h1><p style="font-family:var(--font-subhead);font-size:0.95rem;color:var(--mint);letter-spacing:0.07em">${e(page.fields.intro)}</p></div></div>`
    ) +
    section(LIGHT, `<article style="${ARTICLE('cobalt')}">${render(page.body, ctx.url)}</article>`),

  questions: (page, ctx) =>
    hero(page) +
    section(
      LIGHT,
      `<div style="max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:0.5rem">${questions(page.body, ctx.url)}</div>`
    ) +
    closing(page, ctx),

  /** Programs: a plain sentence, or a card for each "## Program name". */
  cards: (page, ctx) => {
    const cards = /^## /m.test(page.body)
      ? groups(page)
          .map(
            (g) =>
              `<div style="background-color:white;border-radius:8px;padding:2rem;border-top:4px solid var(--teal)"><h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.15rem;margin-bottom:0.75rem">${inline(g.title, ctx.url)}</h3>${render(g.blocks.join('\n\n'), ctx.url)}</div>`
          )
          .join('')
      : `<p style="font-family:var(--font-body);color:var(--coal);text-align:center">${inline(page.body, ctx.url)}</p>`
    return (
      hero(page) +
      section(
        LIGHT,
        `<div class="responsive-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(300px, 1fr));gap:2rem;max-width:1100px;margin:0 auto">${cards}</div>`
      ) +
      closing(page, ctx)
    )
  },

  volunteer: (page, ctx) =>
    hero(page) +
    section(
      LIGHT,
      `<div style="max-width:800px;margin:0 auto"><div style="background-color:white;border-radius:8px;padding:clamp(1.5rem, 4vw, 2.5rem)">${render(page.body, ctx.url)}</div></div>`
    ) +
    closing(page, ctx),

  resources: (page, ctx) =>
    hero(page) +
    section(
      LIGHT,
      `<div class="responsive-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(300px, 1fr));gap:2rem;max-width:1100px;margin:0 auto">${groups(
        page
      )
        .map((g) => {
          const links = [
            ...g.blocks.join('\n').matchAll(/^- \[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)$/gm),
          ]
          return `<div style="background-color:white;border-radius:8px;padding:2rem;border-top:4px solid var(--cobalt)"><h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.1rem;margin-bottom:1.25rem">${inline(g.title, ctx.url)}</h3><ul style="list-style:none;padding:0">${links
            .map(
              (l) =>
                `<li style="margin-bottom:0.75rem"><a ${linkAttrs(l[2], ctx.url)} style="font-family:var(--font-body);color:var(--teal);text-decoration:none;font-size:0.95rem">→ ${inline(l[1], ctx.url)}</a></li>`
            )
            .join('')}</ul></div>`
        })
        .join('')}</div>`
    ) +
    closing(page, ctx),

  team: (page, ctx) =>
    hero(page) +
    section(
      LIGHT,
      `<div class="responsive-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:2rem;max-width:1100px;margin:0 auto">${groups(
        page
      )
        .map(
          (p) =>
            `<div style="background-color:white;border-radius:8px;padding:2rem;border-top:4px solid var(--teal);text-align:center;display:flex;flex-direction:column;align-items:center">${face(p, ctx, 140, 'margin-bottom:1.25rem;background-color:var(--mint);color:var(--cobalt);font-size:2.5rem', p.title[0])}<h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.15rem;margin-bottom:0.75rem;letter-spacing:0.04em">${e(p.title)}</h3><p style="font-family:var(--font-body);color:var(--coal);font-size:0.9rem;line-height:1.55">${e(p.facts.role)}</p></div>`
        )
        .join('')}</div>`
    ) +
    closing(page, ctx),

  media: (page, ctx) => {
    const [, press, videos] = /^# Press\n([\s\S]*?)\n# Videos\n([\s\S]*)$/m.exec(page.body) ?? []
    if (!press) throw new Error(`${page.file}: keep the "# Press" and "# Videos" headings`)
    const rows = press
      .trim()
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => {
        const m = /^- (.*?) \| (.*?) \| \[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)$/.exec(l)
        if (!m)
          throw new Error(
            `${page.file}: write press lines like "- October 2026 | Newspaper | [Headline](https://address)". This one differs: ${l}`
          )
        return `<div class="stack-on-mobile" style="background-color:white;border-radius:8px;padding:1.5rem 2rem;display:flex;justify-content:space-between;align-items:center"><div><p style="font-family:var(--font-subhead);color:var(--teal);font-size:0.85rem;margin-bottom:0.4rem">${e([m[2], m[1]].filter(Boolean).join(' — '))}</p><h3 style="font-family:var(--font-body);color:var(--coal);font-size:1rem;line-height:1.5">${inline(m[3], ctx.url)}</h3></div><a ${linkAttrs(m[4], ctx.url)} class="media-press-cta" style="margin-left:2rem;background-color:var(--cobalt);color:white;padding:0.5rem 1rem;border-radius:4px;text-decoration:none;font-family:var(--font-subhead);font-size:0.85rem;white-space:nowrap">Read →</a></div>`
      })
    const films = groups({ ...page, body: videos }).map(
      (v) =>
        `<div><div style="border-radius:8px;overflow:hidden;margin-bottom:1rem;aspect-ratio:16/9;background-color:var(--coal)">${player(v.facts.video, v.title)}</div><h3 style="font-family:var(--font-subhead);color:var(--cobalt);margin-bottom:0.4rem">${e(v.title)}</h3><p style="font-family:var(--font-body);color:var(--coal);font-size:0.9rem;line-height:1.6">${inline(v.blocks.join('\n'), ctx.url)}</p></div>`
    )
    const fold = (name, body) =>
      `<div style="max-width:900px;margin:0 auto"><details class="media-collapsible"><summary style="font-family:var(--font-headline);color:var(--cobalt);font-size:2rem;letter-spacing:0.05em;padding-bottom:0.75rem;border-bottom:3px solid var(--teal);cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;margin-bottom:2rem"><span>${name}</span><span class="media-collapsible-arrow" aria-hidden="true" style="font-size:1.25rem;transition:transform 0.2s">▸</span></summary>${body}</details></div>`
    return (
      hero(page) +
      section(
        LIGHT,
        fold(
          'PRESS',
          `<div style="display:flex;flex-direction:column;gap:1.25rem">${rows.join('')}</div>`
        )
      ) +
      section(
        LIGHT.replace('var(--slate)', 'white'),
        fold(
          'VIDEO',
          `<div class="media-video-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(min(380px, 100%), 1fr));gap:2rem">${films.join('')}</div>`
        )
      ) +
      closing(page, ctx)
    )
  },

  events: (page, ctx) => {
    const today = ctx.today
    const soon = ctx.events
      .filter((v) => v.last >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
    const past = ctx.events
      .filter((v) => v.last < today)
      .sort((a, b) => b.date.localeCompare(a.date) || b.last.localeCompare(a.last))
    const h2 = (text, edge) =>
      `<h2 style="font-family:var(--font-headline);color:var(--cobalt);font-size:1.75rem;letter-spacing:0.06em;margin-bottom:2rem;padding-bottom:0.75rem;border-bottom:3px solid var(--${edge})">${text}</h2>`
    return (
      hero(page) +
      section(
        LIGHT,
        `<div style="max-width:800px;margin:0 auto">${h2('UPCOMING EVENTS', 'teal')}<p id="no-events"${soon.length ? ' hidden' : ''} style="font-family:var(--font-body);color:var(--coal);text-align:center">${e(page.fields['none coming up'])}</p><div id="upcoming-events" style="display:flex;flex-direction:column;gap:1.5rem">${soon.map((v) => eventCard(v, ctx)).join('')}</div></div>`
      ) +
      section(
        LIGHT.replace('var(--slate)', 'white'),
        `<div style="max-width:800px;margin:0 auto">${h2('PAST EVENTS', 'mint')}<div id="past-events" style="display:flex;flex-direction:column;gap:1.5rem;opacity:0.8">${past.map((v) => eventCard(v, ctx)).join('')}</div></div>`
      )
    )
  },

  apply: (page, ctx) => {
    const { email, phone } = ctx.site
    const options = groups(page).map((g, i) => {
      const words = g.blocks[0]
      return `<label class="apply-choice" style="background-color:white;border:2px solid transparent;border-radius:8px;padding:1.25rem 1.5rem;text-align:left;cursor:pointer;display:flex;align-items:flex-start;gap:1rem;box-shadow:0 2px 8px rgba(23,32,56,0.07)"><input type="radio" name="situation" value="${i}"${g.facts.form ? ` data-form="${e(g.facts.form)}"` : ` data-note="apply-note-${i}"`} style="width:20px;height:20px;flex-shrink:0;margin-top:2px;accent-color:var(--cobalt)"/><span><span style="font-family:var(--font-subhead);color:var(--cobalt);font-size:0.95rem;letter-spacing:0.03em;display:block;margin-bottom:0.25rem">${e(g.title)}</span><span style="font-family:var(--font-body);color:var(--coal);font-size:0.9rem;line-height:1.5">${inline(words, ctx.url)}</span></span></label>`
    })
    const notes = groups(page).map((g, i) =>
      g.facts.form
        ? `<noscript><p style="font-family:var(--font-body);margin-bottom:0.5rem"><a ${linkAttrs(g.facts.form, ctx.url)}>${e(g.title)} application</a></p></noscript>`
        : `<div id="apply-note-${i}" hidden style="background-color:white;border-radius:8px;padding:1.5rem 1.75rem;border-left:4px solid var(--teal);box-shadow:0 2px 8px rgba(23,32,56,0.07)"><p style="font-family:var(--font-body);color:var(--coal);font-size:0.95rem;line-height:1.7;margin:0 0 1rem">${inline(g.blocks.slice(1).join('\n'), ctx.url)}</p><p style="margin:0"><a href="mailto:${e(email)}" style="font-family:var(--font-subhead);color:var(--teal);text-decoration:none;font-size:0.9rem;letter-spacing:0.04em;border-bottom:1px solid var(--teal);padding-bottom:0.1rem;margin-right:1.5rem">${e(email)}</a><a href="tel:+1${phone.replace(/\D/g, '')}" style="font-family:var(--font-subhead);color:var(--cobalt);text-decoration:none;font-size:0.9rem;letter-spacing:0.04em;border-bottom:1px solid var(--cobalt);padding-bottom:0.1rem">${e(phone)}</a></p></div>`
    )
    return (
      hero(page) +
      section(
        LIGHT,
        `<div id="apply" style="max-width:640px;margin:0 auto"><div role="radiogroup" aria-label="Your situation" style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:2rem">${options.join('')}</div>${notes.join('')}<button type="button" id="apply-continue" disabled style="width:100%;background-color:var(--cobalt);color:white;padding:0.9rem;border:none;border-radius:4px;font-family:var(--font-subhead);font-size:1rem;font-weight:bold;letter-spacing:0.05em">CONTINUE →</button><p id="apply-help" style="font-family:var(--font-body);font-size:0.8rem;color:var(--coal);text-align:center;margin-top:1.25rem;line-height:1.6">Not sure which applies to you? <a href="mailto:${e(email)}" style="color:var(--teal);text-decoration:none">Contact us</a></p></div>`
      )
    )
  },

  home: (page, ctx) => {
    const f = page.fields
    const letters = [...f.heading]
      .map(
        (c, i) =>
          `<span class="hero-kinetic-letter" aria-hidden="true" style="animation-delay:${i * 55}ms${c === ' ' ? ';display:inline-block;width:0.48em' : ''}">${c === ' ' ? '&nbsp;' : e(c)}</span>`
      )
      .join('')
    const deco = [
      'gradient',
      'mesh',
      'shape hero-kinetic-shape-a',
      'shape hero-kinetic-shape-b',
      'shape hero-kinetic-shape-c',
      'shape hero-kinetic-shape-d',
      'ring hero-kinetic-ring-a',
      'ring hero-kinetic-ring-b',
    ]
      .map((d) => `<div class="hero-kinetic-${d}" aria-hidden="true"></div>`)
      .join('')
    const button = (n, more = '') =>
      `<a ${linkAttrs(f[`box ${n} link`], ctx.url).replace(/ target.*$/, '')} style="${YELLOW};padding:0.5rem 1.25rem;border-radius:4px;display:inline-block${more}">${e(f[`box ${n} button`])}</a>`
    const box = (n) =>
      `<div class="feature-card" style="background-color:var(--cobalt);padding:3rem 2rem;text-align:center;color:white;display:flex;flex-direction:column;justify-content:center;min-height:420px"><h2 style="font-family:var(--font-headline);font-size:1.5rem;margin-bottom:1rem">${e(f[`box ${n} heading`])}</h2><p style="font-family:var(--font-body);line-height:1.7;margin-bottom:1.5rem">${e(f[`box ${n} text`])}</p>${button(n, ';align-self:center')}</div>`
    const team = groups(ctx.pages.find((p) => p.fields.layout === 'team')).filter((p) =>
      /^yes$/i.test(p.facts['home page'] ?? '')
    )
    return `<section class="hero-kinetic">${deco}<div class="hero-kinetic-content"><h1 class="page-title hero-kinetic-title" aria-label="${e(f.heading)}" style="font-family:var(--font-headline)">${letters}</h1><p class="hero-kinetic-tagline" style="font-family:var(--font-subhead)">${e(f.tagline)}</p><p class="hero-kinetic-body" style="font-family:var(--font-body)">${e(f.intro)}</p></div></section><section class="three-up-grid home-features" style="display:grid;grid-template-columns:repeat(3, 1fr)">${box(1)}<div class="feature-card who-we-are-carousel" style="background-color:var(--cobalt);padding:2rem 1.5rem;text-align:center;color:white;display:flex;flex-direction:column;position:relative;min-height:420px"><div style="position:absolute;inset:0;overflow:hidden">${carousel(page, ctx)}</div><div aria-hidden="true" style="position:absolute;inset:0;background:linear-gradient(to bottom, rgba(26,41,86,0.7) 0%, rgba(26,41,86,0.2) 35%, rgba(26,41,86,0.2) 65%, rgba(26,41,86,0.85) 100%);pointer-events:none"></div><div style="position:relative;z-index:2;display:flex;flex-direction:column;height:100%;pointer-events:none"><h2 style="font-family:var(--font-headline);font-size:1.5rem;margin-bottom:0.75rem;text-shadow:0 1px 4px rgba(0,0,0,0.5)">${e(f['box 2 heading'])}</h2><p style="font-family:var(--font-body);line-height:1.6;margin-bottom:1.5rem;text-shadow:0 1px 3px rgba(0,0,0,0.5)">${e(f['box 2 text'])}</p><div style="margin-top:auto;pointer-events:auto">${button(2)}</div></div></div>${box(3)}</section><section class="home-team" style="background-color:var(--slate);padding:4rem 2rem;text-align:center"><h2 style="font-family:var(--font-headline);font-size:2rem;color:var(--cobalt);margin-bottom:3rem;letter-spacing:0.05em">MEET THE TEAM</h2><div class="home-team-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:2rem;max-width:1000px;margin:0 auto;align-items:start">${team
      .map(
        (p) =>
          `<div class="team-card" style="display:flex;flex-direction:column;align-items:center;gap:0.75rem">${face(p, ctx, 120, 'background-color:var(--teal);color:white;font-size:2rem;letter-spacing:0.05em', initials(p.title))}<h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.05rem;margin:0">${e(p.title)}</h3><p style="font-family:var(--font-body);color:var(--coal);font-size:0.875rem;line-height:1.5;margin:0;max-width:220px">${e(p.facts.role)}</p></div>`
      )
      .join(
        ''
      )}</div><a href="${ctx.url('/team/')}" style="display:inline-block;margin-top:3rem;font-family:var(--font-subhead);color:var(--cobalt);font-size:0.95rem;letter-spacing:0.08em;text-decoration:none;border-bottom:2px solid var(--teal);padding-bottom:0.25rem">MEET OUR FULL TEAM →</a></section>`
  },
}

/** A round photo, or the person's initials in the same circle while there is none. */
function face(person, ctx, size, style, letters) {
  const photo = person.facts.photo
  return `<div aria-hidden="true" style="width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:var(--font-headline);${style}${photo ? `;background-image:url(${ctx.url(photo)});background-size:cover;background-position:center` : ''}">${photo ? '' : e(letters)}</div>`
}

const player = (src, title) =>
  `<iframe width="100%" height="100%" src="${e(src)}" title="${e(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" style="display:block;border:0"></iframe>`

function eventCard(v, ctx) {
  const d = new Date(`${v.date}T12:00:00Z`)
  const part = (o) => d.toLocaleDateString('en-US', { ...o, timeZone: 'UTC' }).toUpperCase()
  const first = Number(v.date.slice(8))
  const days = v.last === v.date ? `${first}` : `${first}–${Number(v.last.slice(8))}`
  const { title, time, place, flyer } = v.fields
  const where = [time, place].filter(Boolean).join(' — ')
  let show = ''
  if (flyer) {
    const src = ctx.url(flyer)
    show = flyer.endsWith('.pdf')
      ? `<object data="${src}" type="application/pdf" aria-label="Flyer for ${e(title)}" style="display:block;width:100%;height:480px;border:0;margin-top:1rem;border-radius:8px"><p style="font-family:var(--font-body);color:var(--coal);font-size:0.9rem;margin-top:1rem">Preview unavailable on this device — use the download link below.</p></object>`
      : `<img src="${src}" alt="Flyer for ${e(title)}" loading="lazy" style="display:block;width:100%;height:auto;margin-top:1rem;border-radius:8px"/>`
    show += `<a href="${ctx.url(v.fields['flyer to download'] || flyer)}" download style="display:inline-block;margin-top:1rem;font-family:var(--font-subhead);font-size:0.8rem;letter-spacing:0.06em;color:var(--teal);text-decoration:none;border-bottom:1px solid var(--teal);padding-bottom:0.15rem">DOWNLOAD FLYER ↓</a>`
  }
  const film = v.fields.video
    ? `<div style="margin-top:1.25rem;border-radius:8px;overflow:hidden;aspect-ratio:16/9;background-color:var(--coal)">${player(v.fields.video, v.fields['video title'] || title)}</div>`
    : ''
  return `<div class="event-card" data-last-day="${v.last}" style="background-color:white;border-radius:8px;padding:2rem;display:grid;grid-template-columns:80px 1fr;gap:1.5rem;align-items:start"><div style="background-color:var(--cobalt);border-radius:8px;padding:0.75rem;text-align:center;color:white"><div style="font-family:var(--font-subhead);font-size:0.75rem;letter-spacing:0.1em">${part({ weekday: 'short' })}</div><div style="font-family:var(--font-headline);font-size:1.5rem">${days}</div><div style="font-family:var(--font-body);font-size:0.75rem;color:var(--mint)">${part({ month: 'short' })}</div></div><div><h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.1rem;margin-bottom:0.5rem">${e(title)}</h3>${where ? `<p style="font-family:var(--font-body);color:var(--teal);font-size:0.9rem;margin-bottom:0.5rem;overflow-wrap:anywhere">${e(where)}</p>` : ''}${v.body ? `<p style="font-family:var(--font-body);color:var(--coal);line-height:1.7;font-size:0.95rem;white-space:pre-line;overflow-wrap:anywhere">${inline(v.body, ctx.url).replaceAll('<br/>', '\n')}</p>` : ''}${show}${film}</div></div>`
}

function carousel(page, ctx) {
  const photos = [...page.body.matchAll(/!\[((?:\\.|[^\]\\])*)\]\(([^()\s]+)\)/g)]
  const arrow = (side, label, sign) =>
    `<button type="button" data-move="${sign}" aria-label="${label} photo" style="position:absolute;top:50%;${side}:0.5rem;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:none;background-color:rgba(0, 0, 0, 0.5);color:white;font-size:1.25rem;cursor:pointer;display:flex;align-items:center;justify-content:center">${sign < 0 ? '‹' : '›'}</button>`
  return `<div class="home-carousel" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Photos of Nolef Turns in action" style="position:relative;width:100%;height:100%;min-height:320px;display:flex;flex-direction:column;outline:none"><div style="position:relative;flex:1;min-height:280px;border-radius:8px;overflow:hidden;background-color:var(--coal)">${photos
    .map(
      (m, i) =>
        `<img src="${ctx.url(m[2])}" alt="${e(m[1])}" aria-hidden="${i > 0}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:${i ? 0 : 1};transition:opacity 0.8s ease-in-out"/>`
    )
    .join(
      ''
    )}${arrow('left', 'Previous', -1)}${arrow('right', 'Next', 1)}</div><div aria-label="Choose a photo" role="group" style="display:flex;justify-content:center;gap:0.5rem;margin-top:0.75rem">${photos
    .map(
      (_, i) =>
        `<button type="button" data-photo="${i}" aria-label="Photo ${i + 1} of ${photos.length}" aria-current="${i === 0}" style="width:8px;height:8px;border-radius:50%;border:none;background-color:${i ? 'rgba(255, 255, 255, 0.4)' : 'white'};cursor:pointer;padding:0"></button>`
    )
    .join('')}</div></div>`
}

export function postPage(post, ctx) {
  const f = post.fields
  return (
    section(
      DARK,
      `<p style="font-family:var(--font-subhead);color:var(--mint);font-size:0.85rem;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:1rem">${longDate(post.date)}</p><h1 style="${PLAIN_TITLE}">${e(f.title)}</h1>${f.summary ? `<p style="font-family:var(--font-body);color:var(--mint);font-size:1.1rem;max-width:700px;margin:1.5rem auto 0;line-height:1.7">${e(f.summary)}</p>` : ''}`
    ) +
    section(
      LIGHT,
      `${f.photo ? `<div style="max-width:780px;margin:0 auto 2rem;border-radius:8px;overflow:hidden"><img src="${ctx.url(f.photo)}" alt="${e(f['photo description'] || f.title)}" style="width:100%;display:block;aspect-ratio:12 / 5;object-fit:cover"/></div>` : ''}<article style="${ARTICLE('teal')}">${render(post.body, ctx.url)}</article><div style="text-align:center;margin-top:3rem"><a href="${ctx.url('/blog/')}" style="font-family:var(--font-subhead);color:var(--cobalt);font-size:0.95rem;letter-spacing:0.08em;text-decoration:none;border-bottom:2px solid var(--teal);padding-bottom:0.25rem">← BACK TO ALL POSTS</a></div>`
    )
  )
}

export const blogAddress = (n) => (n === 1 ? '/blog/' : `/blog/page/${n}/`)

export function blogList(page, posts, n, total, ctx) {
  const cards = posts
    .map((p) => {
      const f = p.fields
      const picture = f.photo
        ? `<div style="width:100%;height:160px;background-image:url(${ctx.url(f.photo)});background-size:cover;background-position:center"></div>`
        : '<div style="width:100%;height:160px;background-color:var(--cobalt)"></div>'
      return `<a href="${ctx.url(`/blog/${p.slug}/`)}" style="text-decoration:none;display:block;background-color:white;border-radius:8px;overflow:hidden;border-top:4px solid var(--cobalt);transition:transform 0.18s, box-shadow 0.18s;box-shadow:0 4px 12px rgba(23, 32, 56, 0.06)">${picture}<div style="padding:2rem"><p style="font-family:var(--font-subhead);color:var(--teal);font-size:0.8rem;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:0.5rem">${longDate(p.date)}</p><h3 style="font-family:var(--font-subhead);color:var(--cobalt);font-size:1.15rem;margin-bottom:0.75rem;line-height:1.4">${e(f.title)}</h3>${f.summary ? `<p style="font-family:var(--font-body);color:var(--coal);font-size:0.95rem;line-height:1.65;margin-bottom:1rem">${e(f.summary)}</p>` : ''}<span style="font-family:var(--font-subhead);color:var(--teal);font-size:0.9rem;letter-spacing:0.04em">Read more →</span></div></a>`
    })
    .join('')
  const look =
    'font-family:var(--font-subhead);text-decoration:none;padding:0.5rem 0.85rem;border-radius:4px;font-size:0.9rem'
  const step = (to, label) =>
    to < 1 || to > total
      ? `<span aria-disabled="true" style="${look};color:#767676;border:1px solid #ccc">${label}</span>`
      : `<a href="${ctx.url(blogAddress(to))}" style="${look};color:var(--cobalt);border:1px solid var(--cobalt)">${label}</a>`
  const numbers = Array.from({ length: total }, (_, i) =>
    i + 1 === n
      ? `<span aria-current="page" style="${look};color:white;background-color:var(--cobalt);font-weight:bold;min-width:2.2rem;text-align:center">${n}</span>`
      : `<a href="${ctx.url(blogAddress(i + 1))}" style="${look};color:var(--cobalt);min-width:2.2rem;text-align:center">${i + 1}</a>`
  ).join('')
  return (
    hero(page) +
    section(
      LIGHT,
      `<div class="responsive-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(300px, 1fr));gap:2rem;max-width:1100px;margin:0 auto">${cards}</div><nav aria-label="Blog pagination" style="display:flex;justify-content:center;align-items:center;gap:0.5rem;margin-top:3rem;flex-wrap:wrap">${step(n - 1, '← Prev')}${numbers}${step(n + 1, 'Next →')}</nav>`
    )
  )
}

/** A page from "next build", without the template's own colours and sizes. */
export function policyPage(heading, html) {
  const body = html
    .replace(/<h[12][^>]*>[\s\S]*?<\/h[12]>/, '')
    .replace(/ class(Name)?="[^"]*"/g, '')
    .replace(/<(\/?)h1/g, '<$1h2')
  return (
    section(DARK, `<h1 style="${PLAIN_TITLE}">${heading}</h1>`) +
    section(LIGHT, `<article class="policy" style="${ARTICLE('cobalt')}">${body}</article>`)
  )
}

export const notFoundPage = (ctx) =>
  `<section style="background-color:var(--cobalt);min-height:70vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:4rem 2rem"><h1 class="page-title" style="font-family:var(--font-headline);color:var(--sunshine);font-size:6rem;letter-spacing:0.1em;margin-bottom:0">404</h1><h2 style="font-family:var(--font-headline);color:white;font-size:2rem;letter-spacing:0.05em;margin-bottom:1.5rem">PAGE NOT FOUND</h2><p style="font-family:var(--font-body);color:var(--mint);font-size:1.1rem;max-width:500px;line-height:1.7;margin-bottom:2.5rem">The page you're looking for doesn't exist. Let's get you back on track.</p><div style="display:flex;gap:1rem;flex-wrap:wrap;justify-content:center"><a href="${ctx.url('/')}" style="${YELLOW};padding:0.75rem 2rem;border-radius:4px">GO HOME</a><a href="${ctx.url('/apply/')}" style="background-color:transparent;color:white;padding:0.75rem 2rem;border-radius:4px;text-decoration:none;font-family:var(--font-subhead);font-weight:bold;border:2px solid white">GET ASSISTANCE</a></div></section>`

/** The frame every page shares: banner, popup, menu, footer. */
export function shell({ main, address, title, description, image, home, hide }, ctx) {
  const { site, url, icons } = ctx
  const here = (link) =>
    link === address || (link !== '/' && address.startsWith(link)) ? ' aria-current="page"' : ''
  const a = ctx.announcements
  const menu = site.menu
    .map(
      (g) =>
        `<div class="site-nav-dropdown-wrap"><button type="button" class="site-nav-dropdown-trigger" aria-haspopup="true" aria-expanded="false">${e(g.label)}<span class="site-nav-dropdown-chevron" aria-hidden="true">▾</span></button><div class="site-nav-dropdown-menu" data-open="false">${g.links.map((l) => `<a href="${e(url(l.link))}"${here(l.link)}>${e(l.label)}</a>`).join('')}</div></div>`
    )
    .join('')
  const nav = `<nav class="site-nav" aria-label="Main menu" style="background-color:var(--slate);display:flex;justify-content:space-between;align-items:center"><div class="site-nav-top"><a href="${url('/')}" aria-label="${e(site.name)} home" style="text-decoration:none;display:inline-flex;align-items:center"><img src="${url('/nav-logo.png')}" alt="${e(site.name)}" class="site-nav-logo"/></a><button type="button" class="site-nav-toggle" aria-label="Open navigation menu" aria-expanded="false"><span class="site-nav-toggle-bar"></span><span class="site-nav-toggle-bar"></span><span class="site-nav-toggle-bar"></span></button></div><div class="site-nav-links"><button type="button" class="site-nav-drawer-close" aria-label="Close navigation menu"><span aria-hidden="true">×</span></button><a href="${url('/')}"${address === '/' ? ' aria-current="page"' : ''} style="color:var(--cobalt);text-decoration:none;font-family:var(--font-body);font-size:1.15rem">Home</a>${menu}<a href="${e(url(site.donate.link))}" style="background-color:var(--sunshine);color:var(--coal);padding:0.7rem 1.5rem;border-radius:999px;font-family:var(--font-subhead);text-decoration:none;font-weight:bold;letter-spacing:0.06em;box-shadow:0 8px 20px rgba(0, 0, 0, 0.14);border:2px solid rgba(41, 70, 144, 0.08)">${e(site.donate.label)}</a></div><div class="site-nav-overlay" aria-hidden="true"></div></nav>`
  const banner = a.fields.banner
    ? `<div id="site-banner" role="region" aria-label="Announcement" hidden style="background-color:var(--sunshine);color:var(--cobalt);width:100%;padding:0.6rem 3rem 0.6rem 1.5rem;text-align:center;position:relative;font-family:var(--font-body);font-size:0.9rem;line-height:1.5;font-weight:500">${inline(a.fields.banner, url)}<button type="button" aria-label="Dismiss announcement" style="position:absolute;right:0.75rem;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--cobalt);font-size:1.1rem;line-height:1;padding:0.25rem 0.5rem">×</button></div>`
    : ''
  const popup = a.fields['popup heading']
    ? `<div id="site-popup" role="dialog" aria-modal="true" aria-labelledby="site-popup-title"${a.fields['popup last day'] ? ` data-last-day="${a.fields['popup last day']}"` : ''} hidden style="position:fixed;inset:0;z-index:1000;align-items:center;justify-content:center;background-color:rgba(23, 32, 56, 0.72);padding:1.5rem"><div style="position:relative;background-color:var(--slate);border-radius:0.75rem;box-shadow:0 8px 40px rgba(23, 32, 56, 0.35);padding:2.5rem 2.25rem 2rem;max-width:480px;width:100%;max-height:90vh;overflow:auto;border-top:5px solid var(--cobalt)"><button type="button" aria-label="Close announcement" style="position:absolute;top:0.75rem;right:0.9rem;background:none;border:none;cursor:pointer;color:var(--coal);font-size:1.4rem;line-height:1;padding:0.25rem 0.4rem">×</button><h2 id="site-popup-title" style="font-family:var(--font-headline);color:var(--cobalt);font-size:clamp(1.3rem, 3vw, 1.7rem);margin-bottom:0.85rem;line-height:1.2;padding-right:1.5rem">${e(a.fields['popup heading'])}</h2><p style="font-family:var(--font-body);color:var(--coal);font-size:0.975rem;line-height:1.65;margin-bottom:${a.fields['popup button'] ? '1.5rem' : '0'};white-space:pre-line">${inline(a.body, url).replaceAll('<br/>', '\n')}</p>${a.fields['popup button'] ? `<a href="${e(url(a.fields['popup link']))}" style="display:inline-block;background-color:var(--cobalt);color:#fff;font-family:var(--font-subhead);font-size:0.875rem;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;text-decoration:none;padding:0.65rem 1.5rem;border-radius:0.375rem">${e(a.fields['popup button'])}</a>` : ''}</div></div>`
    : ''
  const query = encodeURIComponent(site.mapSearch).replaceAll('%20', '+')
  const quiet = 'font-family:var(--font-body);font-size:0.8rem;color:var(--slate);opacity:0.7'
  const footer = `<footer style="background-color:var(--coal);color:white;padding:1.5rem 2rem 1rem"><div style="max-width:1100px;margin:0 auto"><div style="display:flex;gap:1.25rem;justify-content:center;align-items:center;margin-bottom:1.75rem">${Object.entries(
    site.social
  )
    .map(
      ([name, link]) =>
        `<a href="${e(link)}" target="_blank" rel="noopener noreferrer" aria-label="${e(name)}" style="color:var(--mint);display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;opacity:0.7"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${icons[name]}"></path></svg></a>`
    )
    .join(
      ''
    )}</div><div style="border-top:1px solid rgba(255, 255, 255, 0.12);margin-bottom:1.5rem"></div><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.35rem 1.25rem;margin-bottom:1rem">${site.footerLinks.map((l) => `<a href="${e(url(l.link))}" style="font-family:var(--font-body);font-size:0.7rem;color:var(--slate);text-decoration:none;opacity:0.7">${e(l.label)}</a>`).join('')}</div><div style="border-radius:4px;overflow:hidden;margin-bottom:0.75rem;opacity:0.85"><iframe src="https://maps.google.com/maps?q=${query}&amp;t=&amp;z=16&amp;ie=UTF8&amp;iwloc=&amp;output=embed" width="100%" height="160" style="border:0;display:block" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${e(site.name)} office location"></iframe></div><div style="text-align:center;margin-bottom:0.5rem"><p style="${quiet};margin:0 0 0.25rem"><a href="https://maps.google.com/?q=${query}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none;border-bottom:1px solid rgba(255,255,255,0.3);padding-bottom:0.1rem">${e(site.address)}</a></p><p style="${quiet};margin:0">${e(site.phone)}</p></div><p style="${quiet};text-align:center;margin:0">© ${ctx.today.slice(0, 4)} ${e(site.legalName)} — EIN: ${e(site.ein)} — ${e(site.hours)}</p></div></footer>`
  const link = 'color:inherit;text-decoration:underline;margin:0 .5em'
  const strip = `<footer id="ffc-standard-footer" style="background-color:var(--coal);color:var(--slate);font-family:var(--font-body);font-size:14px;line-height:1.6;text-align:center;padding:14px 12px;border-top:1px solid rgba(255,255,255,0.12)"><nav aria-label="Policies" style="margin-bottom:6px">${[
    ['/p/privacy-policy/', 'Privacy Policy'],
    ['/cookie-policy/', 'Cookie Policy'],
    ['/terms-of-service/', 'Terms of Service'],
    ['/donation-policy/', 'Donation Policy'],
    ['/vulnerability-disclosure-policy/', 'Vulnerability Disclosure'],
    ['/security-acknowledgements/', 'Security Acknowledgements'],
  ]
    .map(([to, label]) => `<a href="${url(to)}" style="${link}">${label}</a>`)
    .join(
      ''
    )}<a href="https://github.com/${ctx.repository}#manage-this-site" rel="noopener" style="${link}">Manage this site</a></nav><p style="margin:0">Supported by <a href="https://freeforcharity.org" style="color:inherit;text-decoration:underline">Free For Charity</a> | <a href="#" id="ffc-cookie-settings" style="color:inherit;text-decoration:underline">Cookie settings</a></p></footer>`
  const consent = 'padding:6px 14px;border-radius:4px;cursor:pointer;font:inherit'
  const cookies = `<div id="ffc-cookie-notice" role="region" aria-label="Cookie notice" hidden style="position:fixed;left:12px;right:12px;bottom:12px;z-index:900;max-width:640px;margin:0 auto;background:#fff;color:var(--coal);font-family:var(--font-body);border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);padding:14px 16px;font-size:14px;line-height:1.5"><p style="margin:0 0 10px">This site uses cookies it needs to work, and maps and videos from Google and YouTube that may set their own. See our <a href="${url('/cookie-policy/')}" style="color:inherit;text-decoration:underline">Cookie Policy</a>.</p><button type="button" data-ffc-consent="accept" style="${consent};margin-right:8px;border:1px solid var(--cobalt);background:var(--cobalt);color:#fff">Accept</button><button type="button" data-ffc-consent="decline" style="${consent};border:1px solid var(--coal);background:#fff;color:var(--coal)">Decline</button></div>`
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://maps.google.com https://www.google.com",
    "object-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  const full = (path) => ctx.origin + url(path)
  const picture = full(image || '/nav-logo.png')
  return `<!doctype html>
<html lang="en" class="h-full">
<head>
<meta charset="utf-8"/>
<meta http-equiv="Content-Security-Policy" content="${csp}"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="theme-color" content="#294690"/>
<title>${e(title)}</title>
<meta name="description" content="${e(description)}"/>
${ctx.preview || hide ? '<meta name="robots" content="noindex"/>\n' : ''}${hide ? '' : `<link rel="canonical" href="${full(address)}"/>\n`}<meta property="og:title" content="${e(title)}"/>
<meta property="og:description" content="${e(description)}"/>
<meta property="og:image" content="${picture}"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${e(title)}"/>
<meta name="twitter:description" content="${e(description)}"/>
<meta name="twitter:image" content="${picture}"/>
<link rel="icon" href="${url('/favicon.ico')}" sizes="48x48" type="image/x-icon"/>
<link rel="icon" href="${url('/icon.svg')}" sizes="any" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="${url('/apple-icon.png')}" sizes="180x180"/>
<link rel="manifest" href="${url('/manifest.webmanifest')}"/>
<link rel="stylesheet" href="${url('/assets/site.css')}"/>
<script src="${url('/assets/site.js')}" defer></script>
<script type="application/ld+json">${JSON.stringify(site.organization).replaceAll('<', '\\u003c')}</script>
</head>
<body class="min-h-full flex flex-col" data-base="${ctx.base}">
<a href="#main-content" class="skip-link">Skip to main content</a>
${banner}${popup}<div${home ? ' class="home-page"' : ''}>${nav}
<main id="main-content">${main}</main>
${footer}${strip}</div>
${cookies}
</body>
</html>
`
}

export { buttonStyle }
