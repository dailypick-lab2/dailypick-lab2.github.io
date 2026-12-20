/* 데일리픽 계산기 — 배당금 · 복리 투자 시뮬레이터 로직
 * 기준일: 2026-12-20
 *  - 월 단위 시뮬레이션: 매달 추가 적립 → 월 배당(연 배당률 ÷ 12) → 월 주가 성장(연 성장률 ÷ 12)
 *  - 배당소득세 15.4%(소득세 14% + 지방소득세 1.4%) 반영 여부 선택
 *  - 배당 재투자(복리) 또는 현금 수령 선택
 *  - 연 주가/배당 성장률: 자산가치가 연 성장률로 복리 성장(배당률 %는 유지 → 배당금도 함께 성장)
 *  - 단위: 만 원
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.dividend = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var DEFAULT_TAX_RATE = 0.154; // 소득세 14% + 지방소득세 1.4%

  function n(v) {
    var x = Number(v);
    return isFinite(x) ? x : 0;
  }

  /**
   * inp = {
   *   initial: 초기 투자금(만 원), monthly: 월 추가 적립금(만 원),
   *   years: 투자 기간(년), dividendYield: 연 배당률(%), growthRate: 연 주가/배당 성장률(%),
   *   taxApply: 배당소득세 반영 여부, reinvest: 배당 재투자 여부
   * }
   */
  function calc(inp) {
    inp = inp || {};
    var initial = Math.max(0, n(inp.initial));
    var monthly = Math.max(0, n(inp.monthly));
    var years = Math.floor(Math.max(0, Math.min(60, n(inp.years))));
    var dividendYield = Math.max(0, n(inp.dividendYield));
    var growthRate = Math.max(-50, Math.min(50, n(inp.growthRate)));
    var taxApply = inp.taxApply !== false;
    var reinvest = inp.reinvest !== false;
    var taxRate = taxApply ? DEFAULT_TAX_RATE : 0;

    var mYield = dividendYield / 100 / 12;
    var mGrowth = growthRate / 100 / 12;

    var stockValue = initial;
    var cash = 0;
    var cumPrincipal = initial;
    var cumGrossDividend = 0;
    var cumDividendTax = 0;
    var cumNetDividend = 0;
    var yearly = [];

    for (var y = 1; y <= years; y++) {
      var startAsset = stockValue + cash;
      var contributions = 0;
      var grossDividend = 0;
      var dividendTax = 0;
      var netDividend = 0;
      var priceGrowth = 0;

      for (var m = 1; m <= 12; m++) {
        if (monthly > 0) {
          stockValue += monthly;
          cumPrincipal += monthly;
          contributions += monthly;
        }
        var gross = stockValue * mYield;
        var tax = gross * taxRate;
        var net = gross - tax;
        var growth = stockValue * mGrowth;

        stockValue += growth;
        priceGrowth += growth;

        grossDividend += gross;
        dividendTax += tax;
        netDividend += net;

        if (reinvest) stockValue += net;
        else cash += net;

        cumGrossDividend += gross;
        cumDividendTax += tax;
        cumNetDividend += net;
      }

      yearly.push({
        year: y,
        startAsset: startAsset,
        contributions: contributions,
        grossDividend: grossDividend,
        dividendTax: dividendTax,
        netDividend: netDividend,
        priceGrowth: priceGrowth,
        endAsset: stockValue + cash,
        cumPrincipal: cumPrincipal,
        cumNetDividend: cumNetDividend
      });
    }

    var finalAsset = stockValue + cash;
    var totalReturn = finalAsset - cumPrincipal;
    var totalReturnPct = cumPrincipal > 0 ? totalReturn / cumPrincipal * 100 : 0;
    var assetMultiple = cumPrincipal > 0 ? finalAsset / cumPrincipal : 0;
    var priceGain = finalAsset - cumPrincipal - cumNetDividend; // 주가 성장으로 늘어난 평가이익

    return {
      initial: initial,
      monthly: monthly,
      years: years,
      dividendYield: dividendYield,
      growthRate: growthRate,
      taxApply: taxApply,
      reinvest: reinvest,
      taxRate: taxRate,
      totalPrincipal: cumPrincipal,
      stockValue: stockValue,
      cashDividends: cash,
      finalAsset: finalAsset,
      totalGrossDividend: cumGrossDividend,
      totalDividendTax: cumDividendTax,
      totalNetDividend: cumNetDividend,
      totalReturn: totalReturn,
      totalReturnPct: totalReturnPct,
      priceGain: priceGain,
      assetMultiple: assetMultiple,
      yearly: yearly
    };
  }

  return { calc: calc, DEFAULT_TAX_RATE: DEFAULT_TAX_RATE };
});
