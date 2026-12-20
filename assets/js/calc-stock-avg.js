/* 데일리픽 계산기 — 주식 물타기(평단가) & 목표 수익률 계산 로직
 * 기준일: 2026-12-20
 *  - 새 평균단가 = (기존 평단가 × 보유수량 + 추가 매수금액) ÷ (기존 보유수량 + 추가 매수수량)
 *  - 추가 투자금으로 입력하면 추가 수량 = 추가 투자금 ÷ 추가 매수 단가
 *  - 본전 도달 상승률 = (새 평단가 ÷ 현재 주가 − 1) × 100
 *  - 목표 매도가 입력 시 예상 수익금 = (목표 매도가 − 새 평단가) × 총 보유수량
 *                         수익률 = (목표 매도가 ÷ 새 평단가 − 1) × 100
 *  - 통화: 원화(krw) / 달러(usd) — 단위만 바꿔 같은 식을 적용
 *  - 수수료·거래세·양도소득세는 반영하지 않은 단순 평단가 계산입니다.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.stockAvg = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function n(v) {
    var x = Number(v);
    return isFinite(x) ? x : 0;
  }

  /**
   * inp = {
   *   currency: 'krw' | 'usd',
   *   avgPrice: 현재 보유 평단가, qty: 현재 보유 수량, currentPrice: 현재 주가,
   *   addMode: 'qty' | 'amount',
   *   addPrice: 추가 매수 단가, addQty: 추가 매수 수량, addAmount: 추가 투자금,
   *   targetPrice: 목표 매도가
   * }
   */
  function calc(inp) {
    inp = inp || {};
    var currency = inp.currency === 'usd' ? 'usd' : 'krw';
    var avgPrice = Math.max(0, n(inp.avgPrice));
    var qty = Math.max(0, n(inp.qty));
    var currentPrice = Math.max(0, n(inp.currentPrice));
    var addPrice = Math.max(0, n(inp.addPrice));
    var addMode = inp.addMode === 'amount' ? 'amount' : 'qty';
    var targetPrice = Math.max(0, n(inp.targetPrice));

    var addQty, addCost;
    if (addMode === 'amount') {
      var addAmount = Math.max(0, n(inp.addAmount));
      addQty = addPrice > 0 ? addAmount / addPrice : 0;
      addCost = addPrice * addQty; // 단가가 0이면 수량·금액 모두 0
    } else {
      addQty = Math.max(0, n(inp.addQty));
      addCost = addPrice * addQty;
    }

    var oldCost = avgPrice * qty;
    var totalCost = oldCost + addCost;
    var newQty = qty + addQty;
    var newAvg = newQty > 0 ? totalCost / newQty : 0;

    var avgDrop = avgPrice - newAvg; // 양수면 평단가가 내려간 것
    var avgDropPct = avgPrice > 0 ? avgDrop / avgPrice * 100 : 0;

    var breakEvenRisePct = (currentPrice > 0 && newAvg > 0) ? (newAvg / currentPrice - 1) * 100 : null;
    var currentVsNewAvgPct = (currentPrice > 0 && newAvg > 0) ? (currentPrice / newAvg - 1) * 100 : null;

    var targetProfit = (targetPrice > 0 && newQty > 0) ? (targetPrice - newAvg) * newQty : 0;
    var targetReturnPct = (targetPrice > 0 && newAvg > 0) ? (targetPrice / newAvg - 1) * 100 : 0;
    var targetRiseFromCurrentPct = (targetPrice > 0 && currentPrice > 0) ? (targetPrice / currentPrice - 1) * 100 : null;

    return {
      currency: currency,
      avgPrice: avgPrice,
      qty: qty,
      currentPrice: currentPrice,
      addMode: addMode,
      addPrice: addPrice,
      addQty: addQty,
      addCost: addCost,
      targetPrice: targetPrice,
      oldCost: oldCost,
      totalCost: totalCost,
      newQty: newQty,
      newAvg: newAvg,
      avgDrop: avgDrop,
      avgDropPct: avgDropPct,
      breakEvenRisePct: breakEvenRisePct,
      currentVsNewAvgPct: currentVsNewAvgPct,
      targetProfit: targetProfit,
      targetReturnPct: targetReturnPct,
      targetRiseFromCurrentPct: targetRiseFromCurrentPct
    };
  }

  return { calc: calc };
});
