// Elasticity's RSI Disclosure Scorecard, standalone website. All content is in index.html; this
// script switches the evidence between "All three" and one company's evidence, marks the current
// section in the nav, and shows the title in the nav once the page's own title has scrolled away.
// Without it the page shows everything.
(function () {
  // ---- Company view ------------------------------------------------------------------------------
  // "All three" shows each company's score and what is missing; a company's button shows that
  // company's evidence only. A link to a company's panel (#ask-3-openai) opens that company's view.
  var ev = document.getElementById('evidence');
  var PANEL = /^#ask-\d+-(anthropic|openai|deepmind)$/;
  var navH = function () { var n = document.querySelector('.site-nav'); return n ? n.offsetHeight : 0; };
  function askAtTop() {
    var line = navH() + 90, asks = document.querySelectorAll('.rsi-ask');
    for (var i = 0; i < asks.length; i++) {
      var r = asks[i].getBoundingClientRect();
      if (r.bottom > line) return { el: asks[i], top: r.top };
    }
    return null;
  }
  function applyFilter(which, keepPlace) {
    if (!ev) return;
    var keep = keepPlace ? askAtTop() : null;
    ev.setAttribute('data-view', which);
    document.querySelectorAll('.rsi-chip[data-filter]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === which ? 'true' : 'false');
    });
    // Keep the ask that was at the top of the screen in the same place.
    if (keep && keep.top < window.innerHeight) {
      var shift = keep.el.getBoundingClientRect().top - keep.top;
      if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
    }
  }
  function openPanel(hash) {
    var m = PANEL.exec(hash || '');
    if (!m) return false;
    applyFilter(m[1]);
    var el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
    return true;
  }
  document.querySelectorAll('.rsi-chip[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter'), true); });
  });
  // A link to an ask (#ask-3), such as a score in the table, shows that ask in the "All three" view.
  var ASK = /^#ask-\d+$/;
  function openAsk(hash) {
    if (!ASK.test(hash || '')) return false;
    applyFilter('all');
    var el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#ask-"]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (!PANEL.test(h) && !ASK.test(h)) return;
    e.preventDefault();
    history.pushState(null, '', h);
    if (!openPanel(h)) openAsk(h);
  });
  window.addEventListener('hashchange', function () { if (!openPanel(location.hash)) openAsk(location.hash); });
  window.addEventListener('popstate', function () { if (!openPanel(location.hash) && !openAsk(location.hash)) applyFilter('all'); });
  if (!openPanel(location.hash)) applyFilter('all');
  // Print everything: every company's evidence.
  var before = null;
  window.addEventListener('beforeprint', function () { if (ev) { before = ev.getAttribute('data-view'); ev.removeAttribute('data-view'); } });
  window.addEventListener('afterprint', function () { if (ev && before) applyFilter(before); });

  // ---- Current section in the nav ---------------------------------------------------------------
  var links = {};
  document.querySelectorAll('.site-links a[data-nav]').forEach(function (a) { links[a.getAttribute('data-nav')] = a; });
  var order = ['scorecard', 'evidence'];
  var sections = order.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  function markCurrent() {
    var line = window.innerHeight * 0.35;
    var current = null;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s.id; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'evidence';
    Object.keys(links).forEach(function (k) {
      var on = k === current;
      links[k].classList.toggle('is-current', on);
      if (on) links[k].setAttribute('aria-current', 'true'); else links[k].removeAttribute('aria-current');
    });
  }
  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; markCurrent(); });
  }, { passive: true });
  window.addEventListener('resize', markCurrent);
  markCurrent();

  // ---- Title in the nav, once the page's own title has scrolled out of view ---------------------
  var nav = document.querySelector('.site-nav');
  var title = document.querySelector('.rsi-title');
  if (nav && title && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      nav.classList.toggle('is-past-title', !e.isIntersecting && e.boundingClientRect.top < 0);
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(title);
  } else if (nav) {
    nav.classList.add('is-past-title');
  }
})();
