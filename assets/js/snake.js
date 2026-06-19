(function (root) {
  function samplePerimeter(W, H, rad, inset, step) {
    var x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    var rr = Math.max(0, Math.min(rad, Math.min(x1 - x0, y1 - y0) / 2));
    var pts = [];
    function line(ax, ay, bx, by) {
      var len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / step));
      for (var i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
    }
    function arc(cx, cy, a0, a1) {
      var n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * rr / step));
      for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    }
    line(x0 + rr, y0, x1 - rr, y0); arc(x1 - rr, y0 + rr, -Math.PI / 2, 0);
    line(x1, y0 + rr, x1, y1 - rr); arc(x1 - rr, y1 - rr, 0, Math.PI / 2);
    line(x1 - rr, y1, x0 + rr, y1); arc(x0 + rr, y1 - rr, Math.PI / 2, Math.PI);
    line(x0, y1 - rr, x0, y0 + rr); arc(x0 + rr, y0 + rr, Math.PI, Math.PI * 1.5);
    return pts;
  }
  function cumulative(base) {
    var cum = [0];
    for (var i = 1; i < base.length; i++)
      cum[i] = cum[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]);
    var last = base[base.length - 1];
    var seg = Math.hypot(base[0][0] - last[0], base[0][1] - last[1]);
    return { cum: cum, total: cum[cum.length - 1] + seg };
  }
  function waveK(total, wavelen) {
    var waves = Math.max(4, Math.round(total / wavelen));
    return waves * 2 * Math.PI / total;
  }
  function buildPath(base, cum, K, amp, phase) {
    var n = base.length, P = new Array(n);
    for (var i = 0; i < n; i++) {
      var p = base[i], a = base[(i - 1 + n) % n], b = base[(i + 1) % n];
      var tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      var off = amp * Math.sin(K * cum[i] + phase);
      P[i] = [p[0] - ty * off, p[1] + tx * off];
    }
    function mid(u, v) { return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; }
    var m0 = mid(P[n - 1], P[0]), d = "M" + m0[0].toFixed(1) + " " + m0[1].toFixed(1);
    for (var j = 0; j < n; j++) {
      var cur = P[j], nx = P[(j + 1) % n], m = mid(cur, nx);
      d += " Q" + cur[0].toFixed(1) + " " + cur[1].toFixed(1) + " " + m[0].toFixed(1) + " " + m[1].toFixed(1);
    }
    return d + "Z";
  }

  var NS = "http://www.w3.org/2000/svg";
  function hasDoc() { return typeof document !== "undefined"; }
  function reduced() { return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function num(el, prop, fb) { var v = parseFloat(getComputedStyle(el).getPropertyValue(prop)); return isNaN(v) ? fb : v; }

  function attachSnake(host) {
    if (host.getAttribute("data-snake")) return;
    host.setAttribute("data-snake", "1");
    var shape = host.getAttribute("data-shape") || "pill";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "snake-svg"); svg.setAttribute("data-shape", shape);
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("class", "snake-path"); path.setAttribute("pathLength", "100");
    svg.appendChild(path); host.appendChild(svg);

    var base = [], cum = [], total = 0, amp = 4, K = 0, raf = 0, phase = 0, running = false;
    function measure() {
      var rootEl = document.documentElement;
      var gap = num(svg, "--snake-gap", 14), sw = num(rootEl, "--snake-sw", 3);
      amp = num(rootEl, "--snake-amp", 4);
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      var W = Math.round(r.width) + gap * 2, H = Math.round(r.height) + gap * 2;
      var rad = shape === "round" ? num(rootEl, "--radius", 20) + gap : Math.min(W, H) / 2;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
      base = api.samplePerimeter(W, H, rad, sw / 2 + amp + 0.5, 5);
      var c = api.cumulative(base); cum = c.cum; total = c.total;
      K = api.waveK(total, num(rootEl, "--snake-wavelen", 13));
      return true;
    }
    function draw() { if (base.length) path.setAttribute("d", api.buildPath(base, cum, K, amp, phase)); }
    function loop() { phase += 0.1; draw(); raf = requestAnimationFrame(loop); }
    function start() { if (running) return; running = true; measure(); draw(); if (!reduced()) raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    // Drive the animation off the SAME condition that reveals the ring in CSS
    // (:hover or :focus-visible). Binding start/stop to independent enter/leave
    // events froze the ring (revealed via focus but stopped on mouseleave) and
    // left it lingering after a mouse click.
    function revealed() { return host.matches(":hover") || host.matches(":focus-visible"); }
    function sync() { if (revealed()) start(); else stop(); }

    phase = 0; measure(); draw();
    host.addEventListener("mouseenter", sync); host.addEventListener("mouseleave", sync);
    host.addEventListener("focusin", sync); host.addEventListener("focusout", sync);
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { if (measure() && !running) draw(); }).observe(host);
  }

  function refresh() {
    if (!hasDoc()) return;
    var hosts = document.querySelectorAll(".snake-host:not([data-snake])");
    for (var i = 0; i < hosts.length; i++) attachSnake(hosts[i]);
  }

  function init() {
    if (!hasDoc()) return;
    refresh();
    var appEl = document.getElementById("app");
    if (appEl && typeof MutationObserver !== "undefined")
      new MutationObserver(function () { refresh(); }).observe(appEl, { childList: true, subtree: true });
  }
  var api = { samplePerimeter: samplePerimeter, cumulative: cumulative, waveK: waveK, buildPath: buildPath, refresh: refresh, attachSnake: attachSnake };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.Snake = api; }

  if (hasDoc()) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
