// Helpers para auditoria visual, contraste WCAG 2.1, rótulos acessíveis e layout.
// Nenhuma injeção de CSS nem ocultação de elementos é feita na página.

export function buildContrastAuditFn() {
  return (contextLabel) => {
    const parseColor = (str) => {
      if (!str || str === 'transparent') return [0, 0, 0, 0]
      let m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i)
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]
      m = str.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/i)
      if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255, m[4] === undefined ? 1 : +m[4]]
      return null
    }
    const blend = (fg, bg) => {
      const a = fg[3] + bg[3] * (1 - fg[3])
      if (a === 0) return [0, 0, 0, 0]
      return [
        (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
        (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
        (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
        a,
      ]
    }
    const luminance = ([r, g, b]) => {
      const f = (c) => {
        const s = c / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    const ratio = (c1, c2) => {
      const l1 = luminance(c1), l2 = luminance(c2)
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }
    const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')

    // Resolve background color walking up the DOM tree; if a gradient exists, extract its color stops
    const resolveBg = (el) => {
      let cur = el
      let acc = [0, 0, 0, 0]
      let gradientStops = []
      let hasImage = false
      while (cur && cur !== document.documentElement.parentNode) {
        const cs = getComputedStyle(cur)
        const bgImg = cs.backgroundImage
        if (bgImg && bgImg !== 'none') {
          if (/url\(/i.test(bgImg) && !/data:image\/svg/.test(bgImg)) hasImage = true
          if (/gradient\(/i.test(bgImg) && gradientStops.length === 0) {
            const matches = bgImg.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi) || []
            gradientStops = matches.map(m => {
              if (m.startsWith('#')) {
                const h = m.slice(1)
                if (h.length === 3) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16), 1]
                if (h.length === 4) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16), parseInt(h[3]+h[3],16)/255]
                if (h.length === 6) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), 1]
                if (h.length === 8) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), parseInt(h.slice(6,8),16)/255]
              }
              return parseColor(m)
            }).filter(Boolean)
          }
        }
        const bc = parseColor(cs.backgroundColor)
        if (bc && bc[3] > 0) {
          acc = blend(acc, bc)
          if (acc[3] >= 0.99) break
        }
        cur = cur.parentElement
      }
      // Fallback canvas base (html/root)
      if (acc[3] < 0.99) {
        const rootBg = parseColor(getComputedStyle(document.documentElement).backgroundColor) || [7, 13, 15, 1]
        acc = blend(acc, rootBg[3] > 0 ? rootBg : [7, 13, 15, 1])
      }
      return { solid: acc, gradientStops, hasImage }
    }

    const selectors = [
      'button', 'a', 'label', 'small', 'summary', 'h2', 'h3', 'p',
      '.chip', '.handFlag>span', '.actionCount', '.chipMain', '.chipInfo',
      '.actionChip.restricted .chipMain', '.option.restricted small', '.option.restricted button',
      '#remaining', '.rulePanel.caution', '.rulePanel.caution h3', '.rulePanel.caution p',
      '.stat small', '.stat b', '.skillMeta', '.skillCtrl b', '.eyebrow', '.round', '.avatar span',
      '.guide', '.turnOrderRow button', '.popWarn', 'kbd', 'footer',
    ]
    const seen = new Set()
    const results = []
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (seen.has(el)) continue
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        const cs = getComputedStyle(el)
        if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue
        const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
        if (!text) continue
        seen.add(el)
        // Effective opacity across ancestors
        let effOpacity = 1, cur = el
        while (cur && cur.nodeType === 1) {
          effOpacity *= parseFloat(getComputedStyle(cur).opacity || '1')
          cur = cur.parentElement
        }
        const fgRaw = parseColor(cs.color)
        if (!fgRaw) continue
        const fgEff = [fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * effOpacity]
        const { solid, gradientStops, hasImage } = resolveBg(el)
        // Compute ratio against solid background AND worst/best stop if gradient is on element/ancestor
        const fgComp = blend(fgEff, solid)
        const solidRatio = ratio(fgComp, solid)
        let worstRatio = solidRatio
        let worstBg = solid
        let hasGradient = gradientStops.length > 0
        if (hasGradient) {
          for (const st of gradientStops) {
            const stComp = blend(st, solid)
            const fgOnStop = blend(fgEff, stComp)
            const rt = ratio(fgOnStop, stComp)
            if (rt < worstRatio) { worstRatio = rt; worstBg = stComp }
          }
        }
        const fontSize = parseFloat(cs.fontSize)
        const fontWeight = parseInt(cs.fontWeight, 10) || 400
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
        const threshold = isLarge ? 3.0 : 4.5
        const isDisabled = el.matches(':disabled') || el.hasAttribute('disabled') || !!el.closest('.taken')
        const isRestricted = el.classList.contains('restricted') || !!el.closest('.restricted')
        results.push({
          context: contextLabel,
          tag: el.tagName.toLowerCase(),
          selector: el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase(),
          text: text.slice(0, 48),
          fg: hex(fgComp),
          bg: hex(worstBg),
          solidBg: hex(solid),
          opacity: +effOpacity.toFixed(2),
          fontSize: +fontSize.toFixed(1),
          fontWeight,
          isLarge,
          threshold,
          ratio: +solidRatio.toFixed(2),
          worstGradientRatio: +worstRatio.toFixed(2),
          hasGradient,
          hasImage,
          isDisabled,
          isRestricted,
          passAA: (hasGradient ? worstRatio : solidRatio) >= threshold,
          passSolidAA: solidRatio >= threshold,
        })
      }
    }
    return results
  }
}

export function buildUnlabeledAuditFn() {
  return (contextLabel) => {
    const unlabeled = []
    const onlyTitle = []
    const controls = document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"]')
    for (const el of controls) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const ariaLabel = (el.getAttribute('aria-label') || '').trim()
      const ariaBy = el.getAttribute('aria-labelledby')
      const ariaByText = ariaBy ? ariaBy.split(/\s+/).map(id => document.getElementById(id)?.textContent?.trim() || '').join(' ').trim() : ''
      const title = (el.getAttribute('title') || '').trim()
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
      const isInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)
      let labelText = ''
      if (isInput) {
        if (el.id) {
          const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
          if (l) labelText = l.textContent.trim()
        }
        if (!labelText) {
          const wrap = el.closest('label')
          if (wrap) labelText = wrap.textContent.trim()
        }
      }
      const placeholder = isInput ? (el.getAttribute('placeholder') || '').trim() : ''
      const name = ariaLabel || ariaByText || labelText || (isInput ? '' : text)
      const snippet = el.outerHTML.slice(0, 140)
      if (!name && !title) {
        unlabeled.push({
          context: contextLabel,
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          cmd: el.dataset?.cmd || null,
          v: el.dataset?.v || null,
          type: el.getAttribute('type') || null,
          placeholder: placeholder || null,
          text: text.slice(0, 40) || null,
          snippet,
        })
      } else if (!name && title) {
        onlyTitle.push({
          context: contextLabel,
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          title,
          cmd: el.dataset?.cmd || null,
        })
      } else if (!isInput && /^[−+\-×?▾↺☰◎✦◆]+$/.test(text) && !ariaLabel && !ariaByText) {
        // Icon/symbol-only button relying purely on title
        unlabeled.push({
          context: contextLabel,
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          cmd: el.dataset?.cmd || null,
          v: el.dataset?.v || null,
          text,
          title: title || null,
          note: 'symbol-only without aria-label',
          snippet,
        })
      }
    }
    return { unlabeled, onlyTitle }
  }
}

export function buildLayoutAuditFn() {
  return (label) => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const overflowX = document.documentElement.scrollWidth - vw
    const overflowY = document.documentElement.scrollHeight - vh
    const rectOf = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return null
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') return null
      return { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const box = (sel) => {
      const el = document.querySelector(sel)
      const rc = rectOf(el)
      return rc ? { sel, ...rc } : null
    }
    const overlaps = (a, b) => a && b && a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y
    const overlapArea = (a, b) => {
      if (!overlaps(a, b)) return 0
      return Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y))
    }

    const wItems = ['.camera', '#unstable', '#actionBar', '#last', '.actionPopover', '#menu-view', '#menu-tools'].map(box).filter(Boolean)
    const collisions = []
    for (let i = 0; i < wItems.length; i++) {
      for (let j = i + 1; j < wItems.length; j++) {
        if (wItems[i].sel === '.actionPopover' && wItems[j].sel === '#actionBar') continue
        if (wItems[i].sel === '#actionBar' && wItems[j].sel === '.actionPopover') continue
        const area = overlapArea(wItems[i], wItems[j])
        if (area > 4) {
          collisions.push({ a: wItems[i].sel, b: wItems[j].sel, area, rectA: wItems[i], rectB: wItems[j] })
        }
      }
    }

    // Check topbar clipping / overflow
    const top = document.getElementById('top')
    const topClip = top ? {
      scrollW: top.scrollWidth, clientW: top.clientWidth, overflow: top.scrollWidth - top.clientWidth,
      rect: rectOf(top),
      outsideRight: [...top.children].filter(ch => {
        const r = ch.getBoundingClientRect()
        return r.width > 0 && r.right > vw + 1
      }).map(ch => ({ tag: ch.tagName, cls: ch.className, text: ch.textContent?.trim().slice(0, 30), right: Math.round(ch.getBoundingClientRect().right), vw })),
    } : null

    // Check players strip clipping in topbar
    const players = document.querySelector('#top .players')
    const playersClip = players ? {
      scrollW: players.scrollWidth, clientW: players.clientWidth, overflow: players.scrollWidth - players.clientWidth,
      avatarCount: players.querySelectorAll('.avatar').length,
      visibleNames: [...players.querySelectorAll('.avatar span')].filter(s => getComputedStyle(s).display !== 'none').length,
    } : null

    // Check controls clipped outside viewport
    const clippedButtons = []
    const rootScope = document.querySelector('#modal[open]') || document
    for (const el of rootScope.querySelectorAll('button, input, select')) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      if (el.closest('.strip') || el.closest('#top .players') || el.closest('.tabs')) continue
      if (el.closest('#modal') && !document.querySelector('#modal[open]')) continue
      if (!el.closest('#modal[open]') && (r.right > vw + 2 || r.bottom > vh + 2 || r.left < -2 || r.top < -2)) {
        // Ignore elements inside scrollable dock (#side / #feed)
        if (el.closest('#side') || el.closest('#feed')) {
          const container = el.closest('#side') || el.closest('#feed')
          const cr = container.getBoundingClientRect()
          if (r.top >= cr.top - 2 && r.bottom <= cr.bottom + 2 && r.right <= cr.right + 2) continue
          if (container.scrollHeight > container.clientHeight && r.right <= cr.right + 2) continue
        }
        clippedButtons.push({
          text: (el.innerText || el.value || el.id || el.tagName).trim().slice(0, 36),
          rect: { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom) },
          vw, vh,
        })
      }
    }

    // Check modal bounds and internal scrollability
    const modal = document.querySelector('#modal[open]')
    const modalInfo = modal ? {
      rect: rectOf(modal),
      scrollH: modal.scrollHeight,
      clientH: modal.clientHeight,
      scrollW: modal.scrollWidth,
      clientW: modal.clientWidth,
      overflowX: modal.scrollWidth - modal.clientWidth,
      overflowY: modal.scrollHeight - modal.clientHeight,
      title: modal.querySelector('h2')?.textContent?.trim(),
    } : null

    // Check world canvas area
    const world = rectOf(document.getElementById('world'))
    const dock = rectOf(document.getElementById('dock'))
    const tray = rectOf(document.getElementById('tray'))
    const actionBar = rectOf(document.getElementById('actionBar'))
    const unstable = rectOf(document.getElementById('unstable'))
    const side = document.getElementById('side')
    const sideScroll = side ? { scrollH: side.scrollHeight, clientH: side.clientHeight, overflow: side.scrollHeight - side.clientHeight } : null

    return {
      label, vw, vh, dpr: window.devicePixelRatio,
      overflowX, overflowY,
      world, dock, tray, actionBar, unstable,
      topClip, playersClip, sideScroll,
      collisions,
      clippedButtons: clippedButtons.slice(0, 20),
      modalInfo,
    }
  }
}
