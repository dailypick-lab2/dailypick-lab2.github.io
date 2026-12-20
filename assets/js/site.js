/* 데일리픽 계산기 — 공용 UI 스크립트 (메뉴 토글, 숫자 포맷) */
(function () {
  'use strict';

  function initNav() {
    var btn = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target && e.target.tagName === 'A') {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function fmtWon(n) {
    if (!isFinite(n)) return '-';
    var rounded = Math.round(n);
    var sign = rounded < 0 ? '-' : '';
    return sign + Math.abs(rounded).toLocaleString('ko-KR') + '원';
  }

  function fmtManwon(n) {
    if (!isFinite(n)) return '-';
    return (Math.round(n * 100) / 100).toLocaleString('ko-KR') + '만 원';
  }

  function fmtNum(n, digits) {
    if (!isFinite(n)) return '-';
    var d = typeof digits === 'number' ? digits : 0;
    return Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function num(el, fallback) {
    if (!el) return fallback || 0;
    var v = parseFloat(String(el.value).replace(/,/g, ''));
    return isFinite(v) ? v : (fallback || 0);
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  window.DP = {
    fmtWon: fmtWon,
    fmtManwon: fmtManwon,
    fmtNum: fmtNum,
    num: num,
    $: $,
    $all: $all
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNav);
  else initNav();
})();
