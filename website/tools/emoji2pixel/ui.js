/* Presentation helpers for the v2 interface (D8). They read the page and paint it; the tool's own logic stays in app.js. */
(function () {
  'use strict';

  // Slider fill: --p is the share of the track left of the thumb (styles.css draws it in sapphire). The value property is wrapped, so changes
  // made by code (wheel zoom, dragging the canvas, undo, switching frames) repaint the fill as well as the visitor's own input.
  var native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function paint(range) {
    var min = parseFloat(range.min) || 0;
    var max = parseFloat(range.max);
    if (!isFinite(max) || max === min) max = min + 100;
    var share = (parseFloat(native.get.call(range)) - min) / (max - min) * 100;
    range.style.setProperty('--p', Math.max(0, Math.min(100, share)) + '%');
  }
  function watch(range) {
    Object.defineProperty(range, 'value', {
      configurable: true,
      get: function () { return native.get.call(this); },
      set: function (value) { native.set.call(this, value); paint(this); }
    });
    range.addEventListener('input', function () { paint(range); });
    paint(range);
  }
  function syncLangLabel() {
    var sel = document.getElementById('langSelect');
    var label = document.getElementById('langSelectLabel');
    if (!sel || !label) return;
    var opt = sel.options[sel.selectedIndex];
    if (opt && opt.textContent) label.textContent = opt.textContent;
    else label.textContent = /^en/i.test(document.documentElement.lang) ? 'English' : '中文';
  }
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('input[type=range]'), watch);
    var sel = document.getElementById('langSelect');
    if (sel) sel.addEventListener('change', syncLangLabel);
    syncLangLabel();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  // Chinese is set in Noto Sans SC, cut down to the characters the site uses (assets/fonts, scripts/build-fonts.py). The page requests it
  // when it opens in Chinese; this covers a switch to Chinese afterwards.
  function updateLanguage() {
    syncLangLabel();
    var lang = /^en/i.test(document.documentElement.lang) ? 'en' : 'zh';
    document.querySelectorAll('.site-shell a, .mobile-links a').forEach(function (link) {
      var url = new URL(link.href);
      url.searchParams.set('lang', lang);
      link.href = url.href;
    });
    if (!/^zh/i.test(document.documentElement.lang) || document.querySelector('link[data-sc]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '../../assets/fonts/noto-sans-sc.css?v=narrative-20261206';
    link.setAttribute('data-sc', '');
    document.head.appendChild(link);
  }
  new MutationObserver(updateLanguage).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  updateLanguage();
})();
