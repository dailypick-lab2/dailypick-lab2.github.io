/* 데일리픽 계산기 — 해외주식 양도소득세 계산 로직
 * 기준일: 2026-12-20 (2026~2027년 현행 기준)
 *  - 양도차익 = 양도가액 − 취득가액 − 필요경비 (또는 연간 총 매도차익 직접 입력)
 *  - 양도소득금액 = 양도차익 − 다른 종목 손실 등 차감액 (손익통산)
 *  - 과세표준 = max(0, 양도소득금액 − 양도소득 기본공제 250만 원)
 *  - 양도소득세 20% + 지방소득세 2%(소득세의 10%) = 합계 22%
 *  - 신고·납부: 양도일이 속한 해의 다음 해 5월 1일 ~ 5월 31일 (국세청 홈택스)
 *  - 단위: 만 원
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.overseasTax = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var BASIC_DEDUCTION = 250; // 만 원
  var INCOME_RATE = 0.20;
  var LOCAL_RATE = 0.02;
  var TOTAL_RATE = 0.22;

  function n(v) {
    var x = Number(v);
    return isFinite(x) ? x : 0;
  }

  /**
   * inp = {
   *   mode: 'detail' | 'gain',
   *   proceeds: 양도가액(만 원), cost: 취득가액(만 원), fees: 필요경비(만 원),
   *   gain: 연간 총 매도차익(만 원) — mode === 'gain'일 때 사용,
   *   otherLoss: 다른 종목 손실·추가 수수료 등 차감액(만 원)
   * }
   */
  function calc(inp) {
    inp = inp || {};
    var mode = inp.mode === 'gain' ? 'gain' : 'detail';
    var proceeds = Math.max(0, n(inp.proceeds));
    var cost = Math.max(0, n(inp.cost));
    var fees = Math.max(0, n(inp.fees));
    var lossOffset = Math.max(0, n(inp.otherLoss));

    var rawGain;
    if (mode === 'gain') {
      rawGain = n(inp.gain); // 손실이면 음수도 그대로 반영
    } else {
      rawGain = proceeds - cost - fees;
    }

    var netGain = rawGain - lossOffset; // 손익통산 후 양도소득금액
    var deduction = Math.min(BASIC_DEDUCTION, Math.max(0, netGain));
    var taxableBase = Math.max(0, netGain - BASIC_DEDUCTION);

    var incomeTax = taxableBase * INCOME_RATE;
    var localTax = taxableBase * LOCAL_RATE;
    var totalTax = incomeTax + localTax;
    var afterTaxProfit = netGain - totalTax;
    var effectiveRate = rawGain > 0 ? totalTax / rawGain : 0;

    return {
      mode: mode,
      proceeds: proceeds,
      cost: cost,
      fees: fees,
      rawGain: rawGain,
      lossOffset: lossOffset,
      netGain: netGain,
      basicDeduction: BASIC_DEDUCTION,
      deduction: deduction,
      taxableBase: taxableBase,
      incomeTax: incomeTax,
      localTax: localTax,
      totalTax: totalTax,
      afterTaxProfit: afterTaxProfit,
      effectiveRate: effectiveRate,
      taxFree: totalTax === 0,
      totalRate: TOTAL_RATE
    };
  }

  return { calc: calc, BASIC_DEDUCTION: BASIC_DEDUCTION, INCOME_RATE: INCOME_RATE, LOCAL_RATE: LOCAL_RATE, TOTAL_RATE: TOTAL_RATE };
});
