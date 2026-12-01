/* Publication cards: BibTeX toggle and copy, plus the filter bar on the
   publications page. Plain DOM code, no dependencies. */
(function () {
  'use strict';

  /* ---- BibTeX ---- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.bib-btn');
    if (btn) {
      var card = btn.closest('.pc');
      var bib = card && card.querySelector('.bib');
      if (!bib) return;
      var open = !bib.classList.contains('open');
      bib.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      var copy = bib.querySelector('.copy');
      if (copy) copy.tabIndex = open ? 0 : -1;
      return;
    }
    var copyBtn = e.target.closest && e.target.closest('.bib .copy');
    if (copyBtn) {
      var pre = copyBtn.parentNode.querySelector('pre');
      var text = pre ? pre.textContent : '';
      var done = function () {
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('done');
        setTimeout(function () { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('done'); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
      } else { fallback(text); done(); }
    }
  });
  function fallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (err) {}
    document.body.removeChild(ta);
  }

  /* ---- Figure lightbox ---- */
  var box = null, lastFocus = null;
  function closeBox() {
    if (!box) return;
    document.body.removeChild(box); box = null;
    document.removeEventListener('keydown', onKey);
    if (lastFocus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') closeBox(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.pc-thumb.zoom');
    if (!a) return;
    e.preventDefault();
    lastFocus = a;
    box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Figure');
    var img = document.createElement('img');
    img.src = a.getAttribute('href'); img.alt = '';
    var close = document.createElement('button');
    close.type = 'button'; close.className = 'lightbox-close';
    close.setAttribute('aria-label', 'Close figure'); close.textContent = '\u00d7';
    box.appendChild(img); box.appendChild(close);
    box.addEventListener('click', function (ev) { if (ev.target !== img) closeBox(); });
    document.body.appendChild(box);
    document.addEventListener('keydown', onKey);
    close.focus();
  });

  /* ---- Filters (publications page only) ---- */
  var bar = document.querySelector('.filters');
  if (!bar) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('#publications .pc'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('.year-group'));
  var chips = Array.prototype.slice.call(bar.querySelectorAll('.chip'));
  var empty = document.querySelector('.empty');
  var state = { type: 'all', topic: '' };

  function matches(card, type, topic) {
    var okType = type === 'all' || card.getAttribute('data-type') === type;
    var okTopic = !topic || card.getAttribute('data-topic') === topic;
    return okType && okTopic;
  }

  // Count badges: each chip shows how many papers it would select on its own.
  chips.forEach(function (chip) {
    var n = chip.querySelector('.n');
    if (!n) return;
    var kind = chip.getAttribute('data-kind'), value = chip.getAttribute('data-value');
    n.textContent = cards.filter(function (c) {
      return kind === 'type' ? matches(c, value, '') : matches(c, 'all', value);
    }).length;
  });

  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var show = matches(card, state.type, state.topic);
      var wasOut = card.classList.contains('is-out');
      card.classList.toggle('is-out', !show);
      card.classList.remove('is-in');
      if (show) {
        shown++;
        if (wasOut) { void card.offsetWidth; card.classList.add('is-in'); }
      }
    });
    groups.forEach(function (g) {
      var visible = g.querySelectorAll('.pc:not(.is-out)').length;
      g.classList.toggle('is-out', visible === 0);
      var n = g.querySelector('.year-head .n');
      if (n) n.textContent = visible + (visible === 1 ? ' paper' : ' papers');
    });
    chips.forEach(function (chip) {
      var kind = chip.getAttribute('data-kind'), value = chip.getAttribute('data-value');
      chip.setAttribute('aria-pressed', String(kind === 'type' ? state.type === value : state.topic === value));
    });
    if (empty) empty.classList.toggle('show', shown === 0);
  }

  var reset = document.querySelector('.empty .reset');
  if (reset) reset.addEventListener('click', function () { state.type = 'all'; state.topic = ''; apply(); });

  bar.addEventListener('click', function (e) {
    var chip = e.target.closest && e.target.closest('.chip');
    if (!chip) return;
    var kind = chip.getAttribute('data-kind'), value = chip.getAttribute('data-value');
    if (kind === 'type') state.type = value;
    else state.topic = state.topic === value ? '' : value;   // click again to clear a topic
    apply();
  });

  apply();
})();
