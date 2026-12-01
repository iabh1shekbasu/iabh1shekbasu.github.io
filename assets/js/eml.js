/* Email unscrambler.
   The address is stored in the markup as two reversed halves and is only put
   together here, in the browser, when someone asks for it (or when printing). */
(function () {
  'use strict';
  var AT = String.fromCharCode(64);
  var SCHEME = 'mail' + 'to' + String.fromCharCode(58);
  var DURATION = 400;

  function flip(s) { return s.split('').reverse().join(''); }
  function shuffle(chars) {
    for (var i = chars.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = chars[i]; chars[i] = chars[j]; chars[j] = t;
    }
    return chars;
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function swap(el, address) {
    if (!el.parentNode) return;
    var a = document.createElement('a');
    a.href = SCHEME + address;
    a.textContent = address;
    el.parentNode.replaceChild(a, el);
  }

  function reveal(el, instant) {
    if (el.getAttribute('data-done')) return;
    el.setAttribute('data-done', '1');
    var address = flip(el.getAttribute('data-u')) + AT + flip(el.getAttribute('data-d'));
    var text = el.querySelector('.eml-text');
    if (instant || reducedMotion() || !text || !window.requestAnimationFrame) { swap(el, address); return; }

    var btn = el.querySelector('.eml-btn');
    if (btn) btn.disabled = true;
    var target = address.split('');
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var settled = Math.floor(Math.min(1, (now - start) / DURATION) * target.length);
      text.textContent = target.slice(0, settled).join('') + shuffle(target.slice(settled)).join('');
      if (settled < target.length) requestAnimationFrame(frame);
      else swap(el, address);
    }
    requestAnimationFrame(frame);
    // Frames can stall in a background tab; never leave the reveal hanging.
    setTimeout(function () { swap(el, address); }, DURATION + 250);
  }

  function init() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll('.eml'));
    var printing = location.href.indexOf('?print') !== -1;

    nodes.forEach(function (el) {
      var text = el.querySelector('.eml-text');
      var btn = el.querySelector('.eml-btn');
      if (text) {
        var letters = (flip(el.getAttribute('data-u')) + flip(el.getAttribute('data-d'))).split('');
        text.textContent = shuffle(letters).join('');
      }
      if (btn) {
        btn.setAttribute('aria-label', 'Unscramble email address');
        btn.addEventListener('click', function () { reveal(el, false); });
      }
      if (printing) reveal(el, true);
    });

    window.addEventListener('beforeprint', function () {
      nodes.forEach(function (el) { reveal(el, true); });
    });

    var path = location.pathname;
    if (/\/$/.test(path) || /\/index\.html$/.test(path)) {
      console.log('Looking under the hood? The email is scrambled on purpose. Alfred says hello.');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
