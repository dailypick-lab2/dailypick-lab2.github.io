/* 데일리픽 계산기 — 부동산 양도소득세 간편 계산 로직
 * 기준: 2026~2027년 양도분 (2026-12-02 국회 통과 세법 개정 반영, 2026-12-20 확인)
 *  - 1세대 1주택 비과세: 보유 2년 이상 + 양도가액 12억 원 이하 (취득 당시 조정대상지역이면 거주 2년 요건)
 *  - 12억 원 초과 고가주택: 과세대상 양도차익 = 양도차익 × (양도가액 − 12억) ÷ 양도가액
 *  - 장기보유특별공제: 1세대 1주택(표2) 보유 연 4% + 거주 연 4% (각 최대 40%, 합계 최대 80%) /
 *    일반·다주택(표1) 보유 연 2% 최대 30%
 *  - 다주택자 중과: 2026-05-10 이후 양도분부터 조정대상지역 주택은 2주택 +20%p, 3주택 이상 +30%p, 장특공제 배제
 *  - 2027-01-01 이후 양도분: 10년 이상 거주·양도가액 30억 원 이하 1세대 1주택은 기본공제 2,500만 원
 *  - 기본세율 6~45% (8단계), 지방소득세 10% 별도
 * 단위: 만 원
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.capital = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // [과세표준 상한(만 원), 세율, 누진공제(만 원)]
  var BRACKETS = [
    [1400, 0.06, 0],
    [5000, 0.15, 126],
    [8800, 0.24, 576],
    [15000, 0.35, 1544],
    [30000, 0.38, 1994],
    [50000, 0.40, 2594],
    [100000, 0.42, 3594],
    [Infinity, 0.45, 6594]
  ];

  function bracketOf(taxable) {
    for (var i = 0; i < BRACKETS.length; i++) {
      if (taxable <= BRACKETS[i][0]) return BRACKETS[i];
    }
    return BRACKETS[BRACKETS.length - 1];
  }

  function basicRateTax(taxable, addP) {
    var b = bracketOf(taxable);
    var rate = b[1] + (addP || 0);
    return { rate: rate, tax: Math.max(0, taxable * rate - b[2]), baseRate: b[1], deduction: b[2] };
  }

  /**
   * inp = {
   *   acquire: 취득가액(만 원), transfer: 양도가액(만 원), expense: 필요경비(만 원),
   *   holdYears: 보유기간(년, 소수점 버림), liveYears: 거주기간(년, 소수점 버림),
   *   isOneHouse: 1세대 1주택 비과세 대상 여부,
   *   acquiredInAdjust: 취득 당시 조정대상지역 여부(1주택 거주 2년 요건),
   *   houseCount: 2 | 3 (다주택 시 세대 보유 주택 수),
   *   saleInAdjust: 양도 주택이 조정대상지역 소재 여부(양도일 기준),
   *   saleYear: 2026 | 2027 (2027 = 2027-01-01 이후 양도)
   * }
   */
  function calc(inp) {
    inp = inp || {};
    var acquire = Math.max(0, Number(inp.acquire) || 0);
    var transfer = Math.max(0, Number(inp.transfer) || 0);
    var expense = Math.max(0, Number(inp.expense) || 0);
    var hold = Math.max(0, Math.floor(Number(inp.holdYears) || 0));
    var live = Math.max(0, Math.floor(Number(inp.liveYears) || 0));
    var oneHouse = !!inp.isOneHouse;
    var is2027 = Number(inp.saleYear) !== 2026;
    var acquiredInAdjust = !!inp.acquiredInAdjust;
    var houseCount = Number(inp.houseCount) === 3 ? 3 : 2;
    var saleInAdjust = !!inp.saleInAdjust;

    var gain = Math.max(0, transfer - acquire - expense);
    var exempt = false;
    var exemptEligible = false;
    var taxableGain = gain;
    var ltcRate = 0;
    var ltcLabel = '적용 없음';
    var shortTermRate = 0;
    var heavyAdd = 0;
    var mode = '일반과세';

    if (oneHouse) {
      exemptEligible = hold >= 2 && (!acquiredInAdjust || live >= 2);
      if (exemptEligible) {
        mode = '1세대 1주택';
        if (transfer <= 120000) {
          exempt = true;
          taxableGain = 0;
          ltcRate = 0;
          ltcLabel = '전액 비과세(양도가액 12억 원 이하)';
        } else {
          taxableGain = gain * (transfer - 120000) / transfer; // 12억 초과분 안분
          if (hold >= 3) {
            var holdRate = Math.min(0.04 * hold, 0.40);
            var liveRate = live >= 2 ? Math.min(0.04 * live, 0.40) : 0;
            ltcRate = Math.min(holdRate + liveRate, 0.80);
            ltcLabel = '표2 (보유 ' + Math.round(holdRate * 100) + '% + 거주 ' + Math.round(liveRate * 100) + '%)';
          } else {
            ltcRate = 0;
            ltcLabel = '보유 3년 미만 — 장특공제 없음';
          }
        }
      } else {
        // 1세대 1주택이지만 비과세 요건(보유 2년·거주 2년) 미충족 → 일반 과세
        mode = '1세대 1주택(비과세 요건 미충족)';
        if (hold < 1) shortTermRate = 0.70;
        else if (hold < 2) shortTermRate = 0.60;
        if (hold >= 3 && shortTermRate === 0) {
          ltcRate = Math.min(0.02 * hold, 0.30);
          ltcLabel = '표1 (보유 ' + hold + '년 × 2%)';
        }
      }
    } else {
      // 다주택 등
      var heavy = saleInAdjust && houseCount >= 2;
      if (hold < 1) shortTermRate = 0.70;
      else if (hold < 2) shortTermRate = 0.60;
      if (heavy) {
        heavyAdd = houseCount >= 3 ? 0.30 : 0.20;
        mode = '다주택 중과(' + houseCount + '주택·조정대상지역)';
        ltcRate = 0;
        ltcLabel = '중과 대상 — 장특공제 배제';
      } else {
        mode = '일반 과세(다주택·비조정 등)';
        if (hold >= 3 && shortTermRate === 0) {
          ltcRate = Math.min(0.02 * hold, 0.30);
          ltcLabel = '표1 (보유 ' + hold + '년 × 2%)';
        }
      }
    }

    var ltcAmount = exempt ? 0 : taxableGain * ltcRate;
    var incomeAmount = Math.max(0, taxableGain - ltcAmount);

    // 양도소득 기본공제: 연 250만 원. 2027년 양도분부터 10년 이상 거주한 양도가액 30억 이하 1세대 1주택은 2,500만 원
    var specialBasic = is2027 && oneHouse && live >= 10 && transfer <= 300000;
    var basicDeduction = specialBasic ? 2500 : 250;
    var taxableBase = exempt ? 0 : Math.max(0, incomeAmount - basicDeduction);

    // 세액 계산
    var tax = 0;
    var appliedLabel = '없음';
    if (!exempt && taxableBase > 0) {
      var normalApplied = false;
      if (shortTermRate > 0) {
        var shortTax = taxableBase * shortTermRate;
        if (heavyAdd > 0) {
          var heavyShort = basicRateTax(taxableBase, heavyAdd);
          if (heavyShort.tax > shortTax) {
            tax = heavyShort.tax;
            appliedLabel = '중과세율 ' + Math.round(heavyShort.rate * 100) + '% (단기세율 ' + Math.round(shortTermRate * 100) + '%보다 큰 금액)';
          } else {
            tax = shortTax;
            appliedLabel = '단기보유 세율 ' + Math.round(shortTermRate * 100) + '%';
          }
        } else {
          tax = shortTax;
          appliedLabel = '단기보유 세율 ' + Math.round(shortTermRate * 100) + '%';
        }
      } else {
        var res = basicRateTax(taxableBase, heavyAdd);
        tax = res.tax;
        appliedLabel = heavyAdd > 0
          ? '중과세율 ' + Math.round(res.rate * 100) + '% (기본세율 ' + Math.round(res.baseRate * 100) + '% + ' + Math.round(heavyAdd * 100) + '%p)'
          : '기본세율 ' + Math.round(res.baseRate * 100) + '%';
        normalApplied = true;
      }
      if (normalApplied && tax < 0) tax = 0;
    }

    var localTax = tax * 0.10;
    var totalTax = tax + localTax;
    var effectiveRate = gain > 0 ? totalTax / gain : 0;

    return {
      acquire: acquire,
      transfer: transfer,
      expense: expense,
      gain: gain,
      exempt: exempt,
      exemptEligible: exemptEligible,
      taxableGain: taxableGain,
      ltcRate: ltcRate,
      ltcAmount: ltcAmount,
      ltcLabel: ltcLabel,
      incomeAmount: incomeAmount,
      specialBasic: specialBasic,
      basicDeduction: basicDeduction,
      taxableBase: taxableBase,
      shortTermRate: shortTermRate,
      heavyAdd: heavyAdd,
      appliedLabel: appliedLabel,
      computedTax: tax,
      localTax: localTax,
      totalTax: totalTax,
      effectiveRate: effectiveRate,
      mode: mode,
      saleYear: is2027 ? 2027 : 2026,
      highPrice: oneHouse && exemptEligible && transfer > 120000
    };
  }

  return { calc: calc, BRACKETS: BRACKETS };
});
