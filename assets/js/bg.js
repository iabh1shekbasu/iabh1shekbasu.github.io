/* Faint network backdrop: scattered points joined to their near neighbours,
   drifting slightly as the page scrolls. Very low contrast, drawn once per
   scroll/resize, no animation loop. */
(function () {
  'use strict';
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;pointer-events:none;';
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var W = 0, H = 0, DOC = 0, nodes = [], edges = [];
  var PARALLAX = 0.4, LINK = 230;

  // Small seeded generator so the pattern is the same on every visit
  var seed = 20261202;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }

  function build() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    DOC = Math.max(document.documentElement.scrollHeight, H);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    seed = 20261202; nodes = []; edges = [];
    var span = H + (DOC - H) * PARALLAX + 200;
    var count = Math.round((W * span) / 52000);
    for (var i = 0; i < count; i++) nodes.push({ x: rnd() * W, y: rnd() * span - 100 });
    for (var a = 0; a < nodes.length; a++) {
      var links = 0;
      for (var b = a + 1; b < nodes.length && links < 3; b++) {
        var dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y;
        if (dx * dx + dy * dy < LINK * LINK) { edges.push([a, b]); links++; }
      }
    }
    draw();
  }

  function draw() {
    var off = (window.scrollY || 0) * PARALLAX;
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(29, 92, 110, 0.085)';
    ctx.beginPath();
    for (var i = 0; i < edges.length; i++) {
      var p = nodes[edges[i][0]], q = nodes[edges[i][1]];
      var y1 = p.y - off, y2 = q.y - off;
      if ((y1 < -LINK && y2 < -LINK) || (y1 > H + LINK && y2 > H + LINK)) continue;
      ctx.moveTo(p.x, y1); ctx.lineTo(q.x, y2);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(29, 92, 110, 0.16)';
    for (var n = 0; n < nodes.length; n++) {
      var y = nodes[n].y - off;
      if (y < -4 || y > H + 4) continue;
      ctx.beginPath(); ctx.arc(nodes[n].x, y, 1.4, 0, 6.2832); ctx.fill();
    }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; draw(); });
  }, { passive: true });
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(build, 150); });
  window.addEventListener('load', build);
  build();
})();
