/* 4 Horseman Security — website helpers (no libraries). */
(function () {
  const TOKEN = 'hm_web_token';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get() { try { return sessionStorage.getItem(TOKEN); } catch (e) { return null; } },
    set(v) { try { v ? sessionStorage.setItem(TOKEN, v) : sessionStorage.removeItem(TOKEN); } catch (e) { } }
  };
  async function api(method, path, body) {
    const tok = store.get();
    const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 202) { const e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; }
    j.__status = r.status; return j;
  }
  const money = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tr = (k, v) => (window.t ? window.t(k, v) : k.replace(/\{(\w+)\}/g, (m, x) => v && v[x] != null ? v[x] : m));
  const date = ms => ms ? new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
  function alertBox(el, msg, kind = 'err') { el.className = 'alert ' + kind; el.textContent = msg; el.hidden = !msg; }
  // Header: show "Account" instead of "Log in" when signed in on this tab.
  document.addEventListener('DOMContentLoaded', () => {
    const l = $('[data-login-link]'); if (l && store.get()) { l.textContent = tr('Dashboard'); l.href = '/account'; }
    // Language menu in the header of every page.
    if (window.I18N) {
      const slot = $('[data-lang-slot]') || $('.top nav'); if (slot) slot.insertBefore(I18N.picker('lang-select'), slot.firstChild);
      const foot = $('footer nav'); if (foot) foot.appendChild(I18N.picker('lang-select foot-lang'));
    }
    const y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
    fitHeader();
  });
  // Header fit on narrow phones: in longer languages the wordmark can run into the header links.
  // First drop the plain text links (Log in stays in the footer), then, if still tight, the wordmark text.
  function fitHeader() {
    const top = $('header.top'), brand = top && $('.brand b', top), nav = top && $('nav', top);
    if (!brand || !nav) return;
    const clash = () => {
      const rg = document.createRange(); rg.selectNodeContents(brand); const b = rg.getBoundingClientRect(), n = nav.getBoundingClientRect();
      return document.dir === 'rtl' ? b.left < n.right + 8 : b.right > n.left - 8;
    };
    let busy = false;
    const run = () => {
      if (busy) return; busy = true;
      top.classList.remove('tight', 'tighter');
      if (clash()) { top.classList.add('tight'); if (clash()) top.classList.add('tighter'); }
      requestAnimationFrame(() => { busy = false; });
    };
    run(); addEventListener('resize', run); addEventListener('load', run);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  }
  // Where this visitor came from, so the owner dashboard can show which channel brings visits and sign-ups.
  // A tracked link (?utm_source=email, tiktok, instagram…) wins; otherwise the referring site; otherwise "direct".
  // Kept in this browser for 30 days. Nothing personal is sent: only the page and the source name.
  const SRC = 'hm_src';
  const site = h => /(^|\.)tiktok\.com$/.test(h) ? 'tiktok' : /(^|\.)instagram\.com$/.test(h) ? 'instagram' : /(^|\.)(facebook|fb)\.com$/.test(h) ? 'facebook'
    : /(^|\.)google\./.test(h) ? 'google' : /(^|\.)bing\.com$/.test(h) ? 'bing' : /(^|\.)(linkedin\.com|lnkd\.in)$/.test(h) ? 'linkedin' : /(^|\.)youtube\.com$/.test(h) ? 'youtube'
    : /(outlook|live|office|mail\.google|yahoo)\./.test(h) ? 'email' : h.replace(/^www\./, '');
  function src() {
    let cur = null;
    try { cur = JSON.parse(localStorage.getItem(SRC) || 'null'); } catch (e) { }
    if (cur && Date.now() - cur.at > 30 * 864e5) cur = null;
    const q = new URLSearchParams(location.search), us = q.get('utm_source');
    if (us) cur = { s: us.toLowerCase().slice(0, 30), m: (q.get('utm_medium') || '').slice(0, 30), c: (q.get('utm_campaign') || '').slice(0, 60), at: Date.now() };
    else if (!cur) {
      let h = ''; try { h = new URL(document.referrer).hostname; } catch (e) { }
      const own = location.hostname.replace(/^www\./, '');
      if (h && h.replace(/^www\./, '') !== own && !/railway\.app$|4horsemansecurity\.com$/.test(h)) cur = { s: site(h), m: 'referral', c: '', at: Date.now() };
    }
    if (cur) try { localStorage.setItem(SRC, JSON.stringify(cur)); } catch (e) { }
    return cur ? { s: cur.s, m: cur.m, c: cur.c } : { s: 'direct', m: '', c: '' };
  }
  const SOURCE = src();
  const PUBLIC = ['/', '/index.html', '/signup', '/enterprise', '/demo', '/compare', '/download', '/terms', '/privacy'];
  if (PUBLIC.includes(location.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1')) || location.pathname === '/index.html') {
    const body = JSON.stringify({ p: location.pathname.replace(/^\/index\.html$/, '/'), src: SOURCE });
    try { navigator.sendBeacon ? navigator.sendBeacon('/api/visit', body) : fetch('/api/visit', { method: 'POST', body, keepalive: true }); } catch (e) { }
  }
  window.HM = { $, esc, api, store, money, date, alertBox, t: tr, src: () => SOURCE };
})();
