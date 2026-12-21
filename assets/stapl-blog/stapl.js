/* STÄPL theme · behavior for the whole site.
   Sections are plain Liquid; everything interactive lives here.
   Settings arrive from layout/theme.liquid in <script id="stapl-config">. */
(function () {
  'use strict';
  var CFG = {};
  try { CFG = JSON.parse(document.getElementById('stapl-config').textContent) || {}; } catch (e) {}
  var ROOT = (CFG.root || '/').replace(/\/$/, '');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(q, r) { return (r || document).querySelector(q); }
  function $$(q, r) { return [].slice.call((r || document).querySelectorAll(q)); }
  /* sections are wrapped by Shopify, so a section's old id lives on as the class "sid-<id>" */
  function byId(id) { return document.getElementById(id) || $('.sid-' + (window.CSS && CSS.escape ? CSS.escape(id) : id)); }
  function scrollToEl(el, offset, smooth) {
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - (offset || 70), behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  function money(cents) {
    var f = CFG.moneyFormat || '${{amount}}', v = (cents / 100);
    return f.replace(/\{\{\s*(\w+)\s*\}\}/, function (_, k) {
      if (k === 'amount_no_decimals') return Math.round(v).toLocaleString('en-US');
      if (k === 'amount_with_comma_separator') return v.toFixed(2).replace('.', ',');
      return v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }).replace(/<[^>]+>/g, '');
  }
  var toastT;
  function toast(msg) { var t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  /* ---------- links: product and blog can live at any handle ---------- */
  var DEF_PRODUCT = '/products/daily-performance-fiber', DEF_BLOG = '/blogs/chalk-talk';
  function fixLinks(root) {
    $$('a[href]', root).forEach(function (a) {
      var h = a.getAttribute('href');
      if (CFG.productUrl && CFG.productUrl !== DEF_PRODUCT && h.indexOf(DEF_PRODUCT) === 0) a.setAttribute('href', CFG.productUrl + h.slice(DEF_PRODUCT.length));
      else if (CFG.blogUrl && CFG.blogUrl !== DEF_BLOG && h.indexOf(DEF_BLOG) === 0) a.setAttribute('href', CFG.blogUrl + h.slice(DEF_BLOG.length));
      else if (ROOT && h.charAt(0) === '/' && h.indexOf(ROOT + '/') !== 0 && h.indexOf('//') !== 0) a.setAttribute('href', ROOT + h);
    });
  }
  fixLinks(document);
  var here = location.pathname.replace(/\/$/, '') || '/';
  $$('nav ul a, .mnav a, .legal-nav a').forEach(function (a) {
    var p = (a.getAttribute('href') || '').split('#')[0].replace(/\/$/, '') || '/';
    a.classList.toggle('is-current', p === here && here !== '/' && here !== ROOT);
  });

  /* ---------- nav + mobile menu ---------- */
  var nav = document.getElementById('nav');
  if (nav) addEventListener('scroll', function () { nav.classList.toggle('scrolled', scrollY > 40); }, { passive: true });
  var burger = document.getElementById('burger'), mnav = document.getElementById('mnav');
  function closeMenu() { if (!burger || !mnav) return; burger.classList.remove('open'); mnav.classList.remove('open'); document.body.style.overflow = ''; }
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = !mnav.classList.contains('open');
      burger.classList.toggle('open', open); mnav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', mnav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  }

  /* ---------- reveal on scroll, counters ---------- */
  function observeAll() {
    if (!('IntersectionObserver' in window)) { $$('.rev').forEach(function (e) { e.classList.add('on'); }); $$('.nx-io').forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .18 });
    $$('.rev:not(.on)').forEach(function (el) { io.observe(el); });
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { threshold: .18 });
    $$('.nx-io:not(.in)').forEach(function (el) { io2.observe(el); });
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, end = parseFloat(el.dataset.count) || 0, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1200;
        if (reduce) { el.textContent = end + suf; cio.unobserve(el); return; }
        (function tick(t) { var p = Math.min((t - t0) / dur, 1), ease = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(end * ease) + (p === 1 ? suf : ''); if (p < 1) requestAnimationFrame(tick); })(t0);
        cio.unobserve(el);
      });
    }, { threshold: .6 });
    $$('[data-count]').forEach(function (el) { cio.observe(el); });
    /* photo/video rows nudge once so people see there is more to swipe */
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var g = e.target; if (!e.isIntersecting || g.dataset.nudged || g.scrollWidth <= g.clientWidth + 8) return;
        g.dataset.nudged = '1'; nio.unobserve(g); if (reduce) return;
        setTimeout(function () { g.scrollTo({ left: 90, behavior: 'smooth' }); setTimeout(function () { g.scrollTo({ left: 0, behavior: 'smooth' }); }, 650); }, 350);
      });
    }, { threshold: .55 });
    $$('.media-grid').forEach(function (g) { nio.observe(g); });
  }
  observeAll();

  /* ---------- in-page jumps ---------- */
  document.addEventListener('click', function (ev) {
    var j = ev.target.closest('[data-jump]');
    if (j) { var el = byId(j.dataset.jump); if (el) { ev.preventDefault(); scrollToEl(el, 90, true); } return; }
    var a = ev.target.closest('a[href*="#"]');
    if (a) {
      var u = a.getAttribute('href'), i = u.indexOf('#'), path = u.slice(0, i).replace(/\/$/, '') || here, id = u.slice(i + 1);
      if (id && (i === 0 || path === here)) { var t = byId(id); if (t) { ev.preventDefault(); closeMenu(); scrollToEl(t, 70, true); history.replaceState(null, '', '#' + id); } }
    }
  });
  function landOnHash() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    if (id === 'waitlist') { flashSignup(); return; }
    var t = byId(id); if (t && !document.getElementById(id)) scrollToEl(t, 70, false);
  }
  addEventListener('load', landOnHash);

  /* ---------- fiber number, the route, flip cards, stepper ---------- */
  function setNum(kcal) {
    var n = Math.round(kcal * 14 / 1000), left = Math.max(0, n - 16.3);
    $$('[data-nx-n]').forEach(function (e) { e.textContent = n; });
    $$('[data-nx-left]').forEach(function (e) { e.textContent = left.toFixed(1); });
    $$('[data-nx-m]').forEach(function (e) { e.style.setProperty('--w', Math.min(100, 16.3 / n * 100).toFixed(1) + '%'); });
    $$('[data-nx-target]').forEach(function (e) { e.textContent = n; });
  }
  $$('.nx-cal button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.nx-cal button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      setNum(+b.dataset.kcal);
    });
  });
  if ($('.nx-cal')) setNum(2000);

  function setupRoute(svg) {
    var path = svg.querySelector('.flow'); if (!path || !path.getTotalLength) return null;
    var L = path.getTotalLength(), pts = $$('.pt', svg), raf = 0;
    pts.forEach(function (p) {
      var x = +p.dataset.x, y = +p.dataset.y, best = 0, bd = 1e9;
      for (var i = 0; i <= 400; i++) { var q = path.getPointAtLength(L * i / 400), d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y); if (d < bd) { bd = d; best = L * i / 400; } }
      var at = path.getPointAtLength(best); p._l = best; p._dx = x - at.x; p._dy = y - at.y;
    });
    function rest() { pts.forEach(function (p) { p.setAttribute('transform', 'translate(' + p.dataset.x + ' ' + p.dataset.y + ')'); p.style.opacity = ''; }); }
    return function play() {
      cancelAnimationFrame(raf); if (reduce) { rest(); return; }
      var t0 = performance.now(), D = 4200;
      (function step(now) {
        var t = Math.min(1, (now - t0) / D), done = true;
        pts.forEach(function (p, i) {
          var lag = i * .035, k = Math.max(0, Math.min(1, (t - lag) / (1 - lag - .02))); k = 1 - Math.pow(1 - k, 2.2); if (k < 1) done = false;
          var q = path.getPointAtLength(p._l * k);
          p.setAttribute('transform', 'translate(' + (q.x + p._dx * k).toFixed(1) + ' ' + (q.y + p._dy * k).toFixed(1) + ')'); p.style.opacity = k > 0 ? 1 : 0;
        });
        if (t < 1 && !done) raf = requestAnimationFrame(step); else rest();
      })(t0);
    };
  }
  var plays = {};
  $$('svg[data-nx-route]').forEach(function (svg) {
    var play = setupRoute(svg); if (!play) return; plays[svg.id] = play;
    if ('IntersectionObserver' in window) {
      var once = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { once.disconnect(); play(); } }); }, { threshold: .5 });
      once.observe(svg);
    }
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-nx-go],[data-nx-play]'); if (!b) return;
    if (b.tagName === 'A') ev.preventDefault();
    var id = b.getAttribute('data-nx-go'), pid = b.getAttribute('data-nx-play'), wait = 0;
    if (id) { var el = byId(id); if (el) { scrollToEl(el, 70, true); wait = 700; } }
    if (pid && plays[pid]) setTimeout(plays[pid], wait);
  });
  function flip(c) { var on = c.classList.toggle('flip'); c.setAttribute('aria-pressed', String(on)); }
  document.addEventListener('click', function (e) { var c = e.target.closest('.nx-flip'); if (c && !e.target.closest('a')) flip(c); });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('nx-flip')) { e.preventDefault(); flip(e.target); } });

  $$('.nx-step').forEach(function (w) {
    var L = w.querySelector('[data-fl]'), R = w.querySelector('[data-fr]'), C = w.querySelector('[data-fc]'), D = w.querySelector('[data-fd]'), i = 0;
    var slides = $$('.fs', w); if (!slides.length) return;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function swap(img, src, alt) { if (!img || !src || img.getAttribute('src') === src) return; img.style.opacity = 0; setTimeout(function () { img.removeAttribute('srcset'); img.src = src; img.alt = alt || ''; img.style.opacity = 1; }, 170); }
    function show(n) {
      i = (n + slides.length) % slides.length; slides.forEach(function (x) { x.classList.remove('on'); });
      var c = slides[i]; c.classList.add('on');
      if (C) C.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      if (D) D.innerHTML = slides.map(function (_, k) { return '<i' + (k === i ? ' class="on"' : '') + '></i>'; }).join('');
      swap(L, c.dataset.l, c.dataset.la); swap(R, c.dataset.r, c.dataset.ra);
    }
    $$('[data-fn]', w).forEach(function (b) { b.addEventListener('click', function () { show(i + 1); }); });
    var prev = w.querySelector('[data-fp]'); if (prev) prev.addEventListener('click', function () { show(i - 1); });
    [L, R].forEach(function (im) { if (im) im.parentElement.addEventListener('click', function () { show(i + 1); }); });
    show(0);
  });

  /* ---------- canister tilt on scroll ---------- */
  var canister = document.getElementById('canister'), targetRot = -4, curRot = -4;
  if (canister && !reduce) {
    addEventListener('scroll', function () { var r = canister.getBoundingClientRect(); targetRot = -4 + ((r.top + r.height / 2) / innerHeight - 0.5) * 10; }, { passive: true });
    (function tiltLoop() { curRot += (targetRot - curRot) * .06; canister.style.transform = 'rotate(' + curRot + 'deg)'; requestAnimationFrame(tiltLoop); })();
  }

  /* ---------- hidden arcade games (served by the theme through the section rendering API) ---------- */
  (function () {
    var NAMES = { gap: 'Close the Gap', route: 'The Route', plate: 'Fill the Plate' }, m = null, prev = null;
    var GO = { '#shop': CFG.productUrl || DEF_PRODUCT, '#the-fiber': '/pages/the-fiber', '#the-athlete': '/pages/the-athlete', '#faq': '/pages/faq', '#journal': CFG.blogUrl || DEF_BLOG, '#home': '/' };
    function close() { if (!m) return; m.hidden = true; var f = m.querySelector('iframe'); if (f) f.remove(); document.documentElement.style.overflow = ''; if (prev) prev.focus(); }
    function open(k) {
      if (!m) {
        m = document.createElement('div'); m.className = 'nx-arc'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
        m.innerHTML = '<div class="box"><div class="bar"><span></span><button type="button">Close &#10005;</button></div></div>'; document.body.appendChild(m);
        m.querySelector('button').addEventListener('click', close); m.addEventListener('click', function (e) { if (e.target === m) close(); });
      }
      var old = m.querySelector('iframe'); if (old) old.remove();
      var f = document.createElement('iframe'); f.title = (NAMES[k] || 'Arcade') + ' game'; m.querySelector('.box').appendChild(f);
      m.querySelector('.bar span').textContent = 'STÄPL Arcade · ' + (NAMES[k] || ''); m.hidden = false; document.documentElement.style.overflow = 'hidden'; m.querySelector('button').focus();
      fetch(ROOT + '/?section_id=stapl-arcade-' + k).then(function (r) { return r.text(); }).then(function (html) { f.srcdoc = '<!doctype html>' + html; })
        .catch(function () { close(); toast('The game could not load. Try again.'); });
    }
    document.addEventListener('click', function (e) { var c = e.target.closest('.nx-coin'); if (c) { prev = c; open(c.getAttribute('data-game')); } }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m && !m.hidden) close(); });
    window.addEventListener('message', function (e) { var d = e.data; if (d && d.stapl === 'go') { close(); if (d.hash && GO[d.hash]) location.href = ROOT + GO[d.hash]; } });
  })();

  /* ---------- story film: the Watch button opens the film with sound ---------- */
  (function () {
    var m = null, prev = null;
    function close() { if (!m) return; m.remove(); m = null; document.documentElement.style.overflow = ''; if (prev) prev.focus(); }
    function open(btn) {
      var tpl = btn.parentElement.querySelector('[data-story-tpl]'); if (!tpl) return;
      prev = btn; m = document.createElement('div'); m.className = 'nx-arc story'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="box"><div class="bar"><span>STÄPL</span><button type="button">Close &#10005;</button></div></div>';
      m.querySelector('.box').appendChild(tpl.content.cloneNode(true)); document.body.appendChild(m); document.documentElement.style.overflow = 'hidden';
      m.querySelector('button').addEventListener('click', close); m.addEventListener('click', function (e) { if (e.target === m) close(); });
      var v = m.querySelector('video'); if (v) { v.muted = false; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      m.querySelector('button').focus();
    }
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-story]'); if (b) open(b); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-story]')) { e.preventDefault(); open(e.target); } });
  })();

  /* ---------- waitlist (pre-launch mode) ---------- */
  var PRELAUNCH = !!CFG.prelaunch;
  function flashSignup() {
    var sec = $('.signup'); if (!sec) return false;
    scrollToEl(sec, 80, true); sec.classList.add('is-flash'); setTimeout(function () { sec.classList.remove('is-flash'); }, 2200);
    var i = sec.querySelector('input[type=email]'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 500);
    return true;
  }
  function toWaitlist() { if (!flashSignup()) location.href = (CFG.productUrl || ROOT + DEF_PRODUCT) + '#waitlist'; }
  if (PRELAUNCH) {
    $$('.add-cart').forEach(function (b) {
      b.textContent = CFG.waitlistLabel || 'Join the waitlist ▸';
      if (CFG.waitlistNote) b.insertAdjacentHTML('afterend', '<span class="wl-note"></span>'), b.nextElementSibling.textContent = CFG.waitlistNote;
    });
    var pb = document.getElementById('pdpBarAdd') || $('.pdp-bar .btn'); if (pb) pb.textContent = CFG.waitlistLabel || 'Join the waitlist ▸';
  }
  if (/[?&]customer_posted=true/.test(location.search)) addEventListener('load', function () { flashSignup(); });

  /* ---------- buy box: flavor, subscribe / one-time, delivery frequency, quantity ---------- */
  function boxState(box) {
    var data = null, js = box.querySelector('[data-buy-json]');
    if (js) { try { data = JSON.parse(js.textContent); } catch (e) {} }
    var pill = box.querySelector('.flav-pill.active'), vid = pill && pill.dataset.variantId;
    var variant = data && data.variants ? (data.variants.filter(function (v) { return String(v.id) === String(vid); })[0] || data.variants[0]) : null;
    var lab = box.querySelector('.opt label.active'), mode = lab ? lab.dataset.plan : 'once';
    var fb = box.querySelector('.nx-freq button.on'), planId = fb && fb.dataset.planId;
    var plan = variant && mode === 'sub' ? (variant.plans.filter(function (p) { return String(p.id) === String(planId); })[0] || variant.plans[0]) : null;
    var qv = box.querySelector('[data-bqv]');
    return { data: data, variant: variant, mode: mode, plan: plan, qty: qv ? +qv.textContent : 1, flavor: pill ? pill.textContent.trim() : '' };
  }
  function syncBox(box) {
    var s = boxState(box);
    if (s.variant) {
      $$('[data-price-once]', box).forEach(function (e) { e.textContent = money(s.variant.price); });
      var sp = s.variant.plans.length ? (s.plan || s.variant.plans[0]) : null;
      $$('[data-price-sub]', box).forEach(function (e) { if (sp) e.textContent = money(sp.price); });
      var add = box.querySelector('.add-cart');
      if (add && !PRELAUNCH) { add.disabled = !s.variant.available; if (!s.variant.available) add.textContent = CFG.soldOutLabel || 'Sold out'; }
    }
    var f = box.querySelector('.nx-freq'); if (f) f.hidden = s.mode !== 'sub';
    var bar = $('.pdp-bar');
    if (bar && box.closest('.pdp')) {
      var fl = document.getElementById('pdpBarFlav'), pr = document.getElementById('pdpBarPrice');
      if (fl) fl.textContent = s.flavor;
      if (pr && s.variant) pr.textContent = money(s.plan ? s.plan.price : s.variant.price) + (s.plan ? ' · Free Shipping' : '');
    }
  }
  $$('[data-buy-box]').forEach(function (box) {
    box.addEventListener('click', function (e) {
      var l = e.target.closest('.opt label');
      if (l) { $$('.opt label', box).forEach(function (x) { x.classList.remove('active'); }); l.classList.add('active'); var inp = l.querySelector('input'); if (inp) inp.checked = true; }
      var p = e.target.closest('.flav-pill');
      if (p) { $$('.flav-pill', box).forEach(function (x) { x.classList.toggle('active', x === p); }); if (p.dataset.variantId && box.closest('.pdp')) { var u = new URL(location.href); u.searchParams.set('variant', p.dataset.variantId); history.replaceState(null, '', u); } }
      var fb = e.target.closest('.nx-freq button');
      if (fb) $$('.nx-freq button', box).forEach(function (x) { var on = x === fb; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      var q = e.target.closest('[data-bq]');
      if (q) { var v = q.parentElement.querySelector('[data-bqv]'); v.textContent = Math.max(1, Math.min(12, +v.textContent + +q.dataset.bq)); }
      setTimeout(function () { syncBox(box); }, 0);
    });
    syncBox(box);
  });
  var pdpBox = $('.pdp [data-buy-box]'), pdpBar = $('.pdp-bar');
  if (pdpBox && pdpBar && 'IntersectionObserver' in window && pdpBox.querySelector('.add-cart')) {
    new IntersectionObserver(function (es) { es.forEach(function (en) { var show = !en.isIntersecting && en.boundingClientRect.top < 0; pdpBar.classList.toggle('on', show); document.body.classList.toggle('has-bar', show); }); }, { threshold: 0 }).observe(pdpBox.querySelector('.add-cart'));
  }

  /* ---------- cart: drawer + cart page, on Shopify's Ajax cart ---------- */
  var drawer = document.getElementById('cartDrawer'), scrim = document.getElementById('cartScrim'), cart = null;
  var FREE = +CFG.freeShip || 0, FLAT = +CFG.flatRate || 0, T = CFG.strings || {};
  function openCart() { if (!drawer) return; drawer.classList.add('open'); scrim.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeCart() { if (!drawer) return; drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function post(url, body) { return fetch(ROOT + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); }); }
  function loadCart() { return fetch(ROOT + '/cart.js', { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (c) { cart = c; renderCart(); return c; }); }
  function lineHTML(i) {
    var sp = i.selling_plan_allocation && i.selling_plan_allocation.selling_plan;
    var vt = i.variant_title && i.variant_title !== 'Default Title' ? ' · ' + esc(i.variant_title) : '';
    var img = i.image ? '<img src="' + esc(i.image + (i.image.indexOf('?') > -1 ? '&' : '?') + 'width=240') + '" alt="' + esc(i.product_title) + '">' : '';
    return '<div class="c-line" data-key="' + esc(i.key) + '"><div class="th">' + img + '</div>' +
      '<div><div class="nm"><a href="' + esc(i.url) + '">' + esc(i.product_title) + vt + '</a></div>' +
      '<span class="vr">' + (sp ? '<em>' + esc(T.subscription || 'Subscription') + '</em> · ' + esc(sp.name) : esc(T.oneTime || 'One-time purchase')) + '</span>' +
      '<div><span class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span>' + i.quantity + '</span><button type="button" data-q="1" aria-label="Increase quantity">+</button></span><button type="button" class="rm" data-rm>' + esc(T.remove || 'Remove') + '</button></div></div>' +
      '<div class="pr">' + money(i.final_line_price) + '</div></div>';
  }
  function renderCart() {
    if (!cart) return;
    var items = cart.items || [], count = cart.item_count || 0;
    $$('.cart-btn').forEach(function (b) { b.classList.toggle('has', count > 0); var n = b.querySelector('.n'); if (n) n.textContent = count; });
    var cnt = document.getElementById('cdCount'); if (cnt) cnt.textContent = count ? count + ' item' + (count > 1 ? 's' : '') : (T.empty || 'Empty');
    var empty = '<div class="cd-empty"><b>' + esc(T.emptyTitle || 'Your cart’s looking a little light') + '</b><p>' + esc(T.emptyText || '') + '</p><a class="btn btn-sun" href="' + esc(CFG.productUrl || ROOT + DEF_PRODUCT) + '" data-close-cart>' + esc(T.emptyButton || 'Shop Daily ▸') + '</a></div>';
    var lines = items.map(lineHTML).join('');
    var inCart = items.map(function (i) { return i.variant_id; });
    var others = (CFG.variants || []).filter(function (v) { return v.available && inCart.indexOf(v.id) < 0; });
    var upsell = items.length && others.length && (CFG.variants || []).length > 1 ? '<div class="cd-upsell"><span>' + esc(T.upsell || 'Add another flavor') + '</span><div class="row">' + others.map(function (v) { return '<button type="button" data-add-variant="' + v.id + '">+ ' + esc(v.title) + '</button>'; }).join('') + '</div></div>' : '';
    var body = document.getElementById('cdBody'); if (body) body.innerHTML = items.length ? lines + upsell : empty;
    var page = document.getElementById('cartPageLines'); if (page) page.innerHTML = items.length ? lines : empty;
    var oneTime = items.filter(function (i) { return !i.selling_plan_allocation; }).reduce(function (n, i) { return n + i.final_line_price; }, 0);
    var hasSub = items.some(function (i) { return !!i.selling_plan_allocation; });
    var allSubs = items.length > 0 && oneTime === 0, freeShip = allSubs || (FREE > 0 && oneTime >= FREE);
    $$('[data-ship]').forEach(function (sb) {
      var left = Math.max(0, FREE - oneTime), pct = freeShip ? 100 : (FREE ? Math.min(100, oneTime / FREE * 100) : 0), p = sb.querySelector('p');
      sb.classList.toggle('done', freeShip);
      if (p) p.innerHTML = !items.length ? 'Subscriptions ship free · One-time orders <b>' + money(FREE) + '+</b> ship free'
        : allSubs ? '<b>Subscriptions always ship free</b> ✓' : freeShip ? '<b>You\'ve unlocked free shipping</b> ✓' : 'You\'re <b>' + money(left) + '</b> away from free shipping';
      var fill = sb.querySelector('.ship-fill'); if (fill) fill.style.width = pct + '%';
    });
    $$('[data-subtotal]').forEach(function (e) { e.textContent = money(cart.total_price); });
    $$('[data-total]').forEach(function (e) { e.textContent = money(cart.total_price + (items.length && !freeShip ? FLAT : 0)); });
    $$('[data-shipping]').forEach(function (e) { e.textContent = !items.length ? 'Calculated at checkout' : freeShip ? 'Free' : (FLAT ? money(FLAT) : 'Calculated at checkout'); });
    $$('[data-sub-fine]').forEach(function (e) { e.style.display = hasSub ? '' : 'none'; });
    $$('[data-checkout]').forEach(function (b) { b.disabled = !items.length; });
    fixLinks(body); fixLinks(page);
  }
  function addToCart(variantId, qty, planId) {
    var item = { id: +variantId, quantity: qty || 1 }; if (planId) item.selling_plan = +planId;
    return post('/cart/add.js', { items: [item] }).then(loadCart).then(openCart).catch(function (e) { toast((e && (e.description || e.message)) || 'That could not be added. Try again.'); });
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.add-cart, #pdpBarAdd, .pdp-bar .btn');
    if (add) {
      e.preventDefault();
      if (PRELAUNCH) { toWaitlist(); return; }
      var box = add.closest('[data-buy-box]') || pdpBox || $('[data-buy-box]'); if (!box) return;
      var s = boxState(box);
      if (!s.variant) { toast('Connect the product in Theme settings to turn on the cart'); return; }
      addToCart(s.variant.id, s.qty, s.plan && s.plan.id).then(function () { var qv = box.querySelector('[data-bqv]'); if (qv) qv.textContent = '1'; });
      return;
    }
    if (e.target.closest('.cart-btn')) { e.preventDefault(); if (document.getElementById('cartPageLines')) return; openCart(); return; }
    if (e.target.closest('[data-close-cart]') || e.target === scrim) closeCart();
    var line = e.target.closest('.c-line');
    if (line && cart) {
      var it = cart.items.filter(function (i) { return i.key === line.dataset.key; })[0], q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
      if (it && (q || rm)) { line.style.opacity = .5; post('/cart/change.js', { id: it.key, quantity: rm ? 0 : Math.max(0, it.quantity + +q.dataset.q) }).then(function (c) { cart = c; renderCart(); }).catch(function (er) { toast((er && er.description) || 'Could not update the cart'); loadCart(); }); }
    }
    var af = e.target.closest('[data-add-variant]');
    if (af && cart) { var subItem = cart.items.filter(function (i) { return !!i.selling_plan_allocation; })[0]; addToCart(af.dataset.addVariant, 1, subItem && subItem.selling_plan_allocation.selling_plan.id); }
    if (e.target.closest('[data-checkout]')) { e.preventDefault(); location.href = ROOT + '/checkout'; }
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });
  if (drawer || document.getElementById('cartPageLines')) loadCart();

  /* ---------- privacy choices: opt out through Shopify's customer privacy API ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-view="privacy-choices"] a.btn'); if (!a || !/privacy-choices/.test(a.getAttribute('href') || '')) return;
    e.preventDefault();
    function done() { a.textContent = 'OPTED OUT ✓'; }
    try {
      window.Shopify.loadFeatures([{ name: 'consent-tracking-api', version: '0.1' }], function (err) {
        if (err || !window.Shopify.customerPrivacy) { toast('Could not save that here. Email us and we will opt you out.'); return; }
        window.Shopify.customerPrivacy.setTrackingConsent({ analytics: false, marketing: false, preferences: false, sale_of_data: false }, done);
      });
    } catch (er) { toast('Could not save that here. Email us and we will opt you out.'); }
  });

  /* theme editor: re-run reveals when a section is re-rendered */
  document.addEventListener('shopify:section:load', function (e) { $$('.rev', e.target).forEach(function (x) { x.classList.add('on'); }); $$('.nx-io', e.target).forEach(function (x) { x.classList.add('in'); }); fixLinks(e.target); });
})();
