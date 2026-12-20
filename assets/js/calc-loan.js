/* 데일리픽 계산기 — 대출 이자 & 원리금 계산 로직
 * 상환방식: 원리금균등 / 원금균등 / 만기일시
 * 단위: 입력 principal(만 원) → 내부 계산은 원(元)
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.loan = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var METHODS = {
    equalPayment: { label: '원리금균등상환' },
    equalPrincipal: { label: '원금균등상환' },
    bullet: { label: '만기일시상환' }
  };

  /**
   * inp = { principal(만 원), annualRate(%), years(년), method }
   * years는 소수 허용 (예: 2.5 → 30개월)
   */
  function calc(inp) {
    inp = inp || {};
    var principalMan = Math.max(0, Number(inp.principal) || 0);
    var P = principalMan * 10000; // 원
    var annualRate = Math.max(0, Number(inp.annualRate) || 0);
    var years = Math.max(0, Number(inp.years) || 0);
    var n = Math.round(years * 12);
    var method = METHODS[inp.method] ? inp.method : 'equalPayment';
    var i = annualRate / 100 / 12;

    if (P <= 0 || n <= 0) {
      return {
        method: method, months: n, principal: P, totalInterest: 0, totalPayment: 0,
        firstPayment: 0, lastPayment: 0, monthlyInterest: 0, yearly: [], schedule: []
      };
    }

    var rows = [];
    var balance = P;
    var firstPayment = 0;
    var lastPayment = 0;
    var equalPayment = 0;

    if (method === 'equalPayment') {
      equalPayment = i === 0 ? P / n : P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
      for (var m = 1; m <= n; m++) {
        var interest = balance * i;
        var principalPart = equalPayment - interest;
        if (m === n) { principalPart = balance; }
        if (principalPart > balance) principalPart = balance;
        balance = Math.max(0, balance - principalPart);
        var pay = principalPart + interest;
        rows.push({ month: m, payment: pay, principal: principalPart, interest: interest, balance: balance });
      }
      firstPayment = rows[0].payment;
      lastPayment = rows[n - 1].payment;
    } else if (method === 'equalPrincipal') {
      var basePrincipal = P / n;
      for (var m2 = 1; m2 <= n; m2++) {
        var interest2 = balance * i;
        var principalPart2 = m2 === n ? balance : basePrincipal;
        balance = Math.max(0, balance - principalPart2);
        rows.push({ month: m2, payment: principalPart2 + interest2, principal: principalPart2, interest: interest2, balance: balance });
      }
      firstPayment = rows[0].payment;
      lastPayment = rows[n - 1].payment;
    } else { // bullet
      for (var m3 = 1; m3 <= n; m3++) {
        var interest3 = P * i;
        var principalPart3 = m3 === n ? P : 0;
        balance = m3 === n ? 0 : P;
        rows.push({ month: m3, payment: principalPart3 + interest3, principal: principalPart3, interest: interest3, balance: balance });
      }
      firstPayment = rows[0].payment;
      lastPayment = rows[n - 1].payment;
    }

    var totalInterest = 0;
    var totalPayment = 0;
    for (var k = 0; k < rows.length; k++) {
      totalInterest += rows[k].interest;
      totalPayment += rows[k].payment;
    }

    // 연차별 요약
    var yearly = [];
    for (var start = 0; start < rows.length; start += 12) {
      var chunk = rows.slice(start, start + 12);
      var yPrincipal = 0, yInterest = 0, yPayment = 0;
      for (var c = 0; c < chunk.length; c++) {
        yPrincipal += chunk[c].principal;
        yInterest += chunk[c].interest;
        yPayment += chunk[c].payment;
      }
      yearly.push({
        year: Math.floor(start / 12) + 1,
        months: chunk.length,
        principal: yPrincipal,
        interest: yInterest,
        payment: yPayment,
        balance: chunk[chunk.length - 1].balance
      });
    }

    return {
      method: method,
      months: n,
      principal: P,
      annualRate: annualRate,
      monthlyRate: i,
      equalPayment: equalPayment,
      monthlyInterest: P * i,
      firstPayment: firstPayment,
      lastPayment: lastPayment,
      totalInterest: totalInterest,
      totalPayment: totalPayment,
      yearly: yearly,
      schedule: rows
    };
  }

  return { calc: calc, METHODS: METHODS };
});
