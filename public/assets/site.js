/* Menu, announcements, photo slideshow, application choices and event dates. */
;(function () {
  'use strict'
  var $ = function (q, root) {
    return (root || document).querySelector(q)
  }
  var $$ = function (q, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(q))
  }
  /* Today in Virginia, as 2027-01-31, so dates change at midnight there. */
  var today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  var hasCookie = function (name) {
    return document.cookie.split(';').some(function (c) {
      return c.trim().indexOf(name + '=') === 0
    })
  }
  var setCookie = function (name, value, seconds) {
    document.cookie = name + '=' + value + '; max-age=' + seconds + '; path=/; SameSite=Lax'
  }
  var store = function (method, key, value) {
    try {
      return sessionStorage[method](key, value)
    } catch {
      return null
    }
  }

  /* Old blog page addresses, /blog/?page=3 */
  var old = /^\/blog\/?$/.test(location.pathname.slice((document.body.dataset.base || '').length))
    ? /[?&]page=(\d+)/.exec(location.search)
    : null
  if (old && Number(old[1]) > 1) {
    location.replace((document.body.dataset.base || '') + '/blog/page/' + Number(old[1]) + '/')
    return
  }

  /* Menu */
  var toggle = $('.site-nav-toggle')
  var links = $('.site-nav-links')
  var overlay = $('.site-nav-overlay')
  var drawer = function (open) {
    ;[toggle, links, overlay].forEach(function (el) {
      el.classList.toggle('is-open', open)
    })
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu')
    document.body.style.overflow = open ? 'hidden' : ''
  }
  toggle.addEventListener('click', function () {
    drawer(!links.classList.contains('is-open'))
  })
  overlay.addEventListener('click', function () {
    drawer(false)
  })
  $('.site-nav-drawer-close').addEventListener('click', function () {
    drawer(false)
  })
  var groups = $$('.site-nav-dropdown-wrap')
  var openGroup = function (group) {
    groups.forEach(function (g) {
      var on = g === group
      $('.site-nav-dropdown-trigger', g).setAttribute('aria-expanded', String(on))
      $('.site-nav-dropdown-menu', g).dataset.open = String(on)
    })
  }
  var touch = function () {
    return window.matchMedia('(pointer: coarse)').matches
  }
  groups.forEach(function (g) {
    var trigger = $('.site-nav-dropdown-trigger', g)
    var timer
    trigger.addEventListener('click', function () {
      openGroup(trigger.getAttribute('aria-expanded') === 'true' ? null : g)
    })
    g.addEventListener('mouseenter', function () {
      if (touch()) return
      clearTimeout(timer)
      openGroup(g)
    })
    g.addEventListener('mouseleave', function () {
      if (touch()) return
      timer = setTimeout(function () {
        if (trigger.getAttribute('aria-expanded') === 'true') openGroup(null)
      }, 200)
    })
    g.addEventListener('keydown', function (e) {
      var items = $$('.site-nav-dropdown-menu a', g)
      var at = items.indexOf(document.activeElement)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        openGroup(g)
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
      }
      if (e.key === 'Escape') {
        openGroup(null)
        trigger.focus()
      }
    })
  })
  document.addEventListener('mousedown', function (e) {
    if (!e.target.closest('.site-nav-dropdown-wrap')) openGroup(null)
  })

  /* Banner: closed for the rest of this visit */
  var banner = $('#site-banner')
  if (banner && !store('getItem', 'nolef_announcement_dismissed')) {
    banner.hidden = false
    $('button', banner).addEventListener('click', function () {
      store('setItem', 'nolef_announcement_dismissed', '1')
      banner.hidden = true
    })
  }

  /* Popup: closed for a day, and gone after its last day */
  var popup = $('#site-popup')
  var closePopup = function () {
    setCookie('nolef_modal_dismissed', '1', 86400)
    popup.hidden = true
    popup.style.display = ''
  }
  if (
    popup &&
    !hasCookie('nolef_modal_dismissed') &&
    !(popup.dataset.lastDay && popup.dataset.lastDay < today)
  ) {
    popup.hidden = false
    popup.style.display = 'flex'
    $('button', popup).focus()
    popup.addEventListener('click', function (e) {
      if (e.target === popup || e.target.closest('button, a')) closePopup()
    })
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return
    drawer(false)
    if (popup && !popup.hidden) closePopup()
  })

  /* Cookie notice */
  var notice = $('#ffc-cookie-notice')
  if (!hasCookie('cookie-consent')) notice.hidden = false
  notice.addEventListener('click', function (e) {
    var choice = e.target.dataset.ffcConsent
    if (!choice) return
    var yes = choice === 'accept'
    var saved = { necessary: true, functional: yes, analytics: yes, marketing: false }
    setCookie('cookie-consent', encodeURIComponent(JSON.stringify(saved)), 31536000)
    notice.hidden = true
  })
  $('#ffc-cookie-settings').addEventListener('click', function (e) {
    e.preventDefault()
    notice.hidden = false
  })

  /* Photo slideshow */
  var show = $('.home-carousel')
  if (show) {
    var photos = $$('img', show)
    var dots = $$('[data-photo]', show)
    var now = 0
    var paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    var still = paused
    var go = function (n) {
      now = (n + photos.length) % photos.length
      photos.forEach(function (p, i) {
        p.style.opacity = i === now ? 1 : 0
        p.setAttribute('aria-hidden', String(i !== now))
      })
      dots.forEach(function (d, i) {
        d.style.backgroundColor = i === now ? 'white' : 'rgba(255, 255, 255, 0.4)'
        d.setAttribute('aria-current', String(i === now))
      })
    }
    setInterval(function () {
      if (!paused && photos.length > 1) go(now + 1)
    }, 5000)
    show.addEventListener('click', function (e) {
      var b = e.target.closest('button')
      if (b) go(b.dataset.move ? now + Number(b.dataset.move) : Number(b.dataset.photo))
    })
    show.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      e.preventDefault()
      go(now + (e.key === 'ArrowRight' ? 1 : -1))
    })
    var startX = null
    show.addEventListener(
      'touchstart',
      function (e) {
        startX = e.touches[0].clientX
      },
      { passive: true }
    )
    show.addEventListener('touchend', function (e) {
      var moved = startX - e.changedTouches[0].clientX
      if (Math.abs(moved) > 40) go(now + (moved > 0 ? 1 : -1))
    })
    ;[
      ['mouseenter', true],
      ['focusin', true],
      ['mouseleave', false],
      ['focusout', false],
    ].forEach(function (pair) {
      show.addEventListener(pair[0], function () {
        paused = pair[1] || still
      })
    })
  }

  /* Application: pick a situation, then open its form */
  var apply = $('#apply')
  if (apply) {
    var go2 = $('#apply-continue')
    var picked = null
    apply.addEventListener('change', function (e) {
      picked = e.target
      $$('.apply-choice').forEach(function (c) {
        c.classList.toggle('is-picked', c.contains(picked))
      })
      $$('[id^="apply-note-"]').forEach(function (n) {
        n.hidden = n.id !== picked.dataset.note
      })
      go2.hidden = $('#apply-help').hidden = !picked.dataset.form
      go2.disabled = false
    })
    go2.addEventListener('click', function () {
      if (picked && picked.dataset.form)
        window.open(picked.dataset.form, '_blank', 'noopener,noreferrer')
    })
  }

  /* Events move to "past" the day after they end, without anyone editing */
  var soon = $('#upcoming-events')
  if (soon) {
    $$('[data-last-day]', soon).forEach(function (card) {
      if (card.dataset.lastDay < today) $('#past-events').prepend(card)
    })
    $('#no-events').hidden = soon.children.length > 0
  }
})()
