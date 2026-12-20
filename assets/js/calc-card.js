/* 데일리픽 계산기 — 연말정산 신용카드 등 소득공제 시뮬레이터 로직
 * 기준: 조세특례제한법 제126조의2 (2026년 귀속 = 2026년 사용분 / 2027년 사용분 개정 반영)
 *  - 최저사용금액: 총급여의 25% 초과분부터 공제
 *  - 2026년 사용분: 신용 15% · 체크/현금영수증 30% · 전통시장 40% · 대중교통 40%(결제수단 무관) · 문화체육 30%(총급여 7천만 이하)
 *    기본한도 300만(7천만 이하)/250만(초과) + 자녀 가산(1명 50만·2명 이상 100만 / 초과 시 25만·50만)
 *    추가공제: 전통시장·대중교통·문화체육 공제액, 한도 300만(7천만 이하)/200만(초과)
 *  - 2027년 사용분(2027-01-01 이후 사용분): 대중교통 40% 폐지 → 결제수단 공제율(신용 15%·체크 30%)로 흡수,
 *    추가공제 대상은 전통시장·문화체육(한도 200만/100만), 문화체육 30%는 총급여 제한 폐지
 * 단위: 만 원
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.card = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function calc(inp) {
    inp = inp || {};
    var year = Number(inp.year) === 2027 ? 2027 : 2026;
    var salary = Math.max(0, Number(inp.salary) || 0);          // 총급여 (만 원)
    var creditInput = Math.max(0, Number(inp.credit) || 0);     // 신용카드 사용액 (대중교통·전통시장·문화체육 제외)
    var checkInput = Math.max(0, Number(inp.check) || 0);       // 체크·선불·현금영수증 사용액 (같은 항목 제외)
    var transit = Math.max(0, Number(inp.transit) || 0);        // 대중교통 사용액
    var transitPay = inp.transitPay === 'check' ? 'check' : 'credit';
    var market = Math.max(0, Number(inp.market) || 0);          // 전통시장 사용액
    var culture = Math.max(0, Number(inp.culture) || 0);        // 문화체육 사용액
    var children = Math.max(0, Math.min(2, Math.round(Number(inp.children) || 0))); // 0, 1, 2(2명 이상)
    var rate = Math.max(0, Number(inp.rate) || 0.15);           // 한계세율 (소득세)

    var threshold = salary * 0.25;
    var lowIncome = salary <= 7000;

    var credit, check, transitSpecial, cultureSpecial, marketSpecial;
    var limitBasic, limitAdd, cultureEligible;

    if (year === 2026) {
      credit = creditInput;
      check = checkInput;
      transitSpecial = transit;             // 결제수단 무관 40%
      cultureSpecial = lowIncome ? culture : 0; // 총급여 7천만 이하만 별도 30%
      cultureEligible = lowIncome;
      marketSpecial = market;
      limitBasic = lowIncome ? 300 : 250;
      if (children === 1) limitBasic += lowIncome ? 50 : 25;
      if (children >= 2) limitBasic += lowIncome ? 100 : 50;
      limitAdd = lowIncome ? 300 : 200;
    } else {
      // 2027년 사용분: 대중교통은 결제수단 공제율로 흡수
      credit = creditInput + (transitPay === 'credit' ? transit : 0);
      check = checkInput + (transitPay === 'check' ? transit : 0);
      transitSpecial = 0;
      cultureSpecial = culture;             // 총급여 제한 폐지
      cultureEligible = true;
      marketSpecial = market;
      limitBasic = lowIncome ? 300 : 250;
      if (children === 1) limitBasic += lowIncome ? 50 : 25;
      if (children >= 2) limitBasic += lowIncome ? 100 : 50;
      limitAdd = lowIncome ? 200 : 100;
    }

    // 총 사용액(문턱 판정에는 모든 사용액이 포함)
    var totalUsage = credit + check + transitSpecial + cultureSpecial + marketSpecial;
    // 2027년에는 문화체육 사용액이 credit/check 입력에 포함되지 않은 별도 금액이므로 사용액 합계에 더해짐
    var thresholdMet = totalUsage > threshold;

    var partCredit = credit * 0.15;
    var partCheck = check * 0.30;
    var partCulture = cultureSpecial * 0.30;
    var partMarket = marketSpecial * 0.40;
    var partTransit = transitSpecial * 0.40;
    var gross = partCredit + partCheck + partCulture + partMarket + partTransit;

    // ⑥ 최저사용금액 차감 (공제율이 낮은 순서대로 문턱을 채움: 신용 → 체크(+문화체육) → 전통시장(+대중교통))
    var deducted = 0;
    var thresholdStage = 'none';
    if (thresholdMet) {
      if (credit >= threshold) {
        deducted = threshold * 0.15;
        thresholdStage = '신용카드';
      } else if (credit + check + cultureSpecial >= threshold) {
        deducted = credit * 0.15 + (threshold - credit) * 0.30;
        thresholdStage = '신용카드+체크·현금';
      } else {
        deducted = credit * 0.15 + (check + cultureSpecial) * 0.30 + (threshold - credit - check - cultureSpecial) * 0.40;
        thresholdStage = '신용+체크+전통시장·대중교통(40%)';
      }
    }

    var baseRaw = thresholdMet ? Math.max(0, gross - deducted) : 0;
    var basicDeduction = Math.min(baseRaw, limitBasic);
    var excess = Math.max(0, baseRaw - limitBasic);

    var addTarget = 0;
    if (year === 2026) {
      addTarget = partMarket + partTransit + (lowIncome ? partCulture : 0);
    } else {
      addTarget = partMarket + partCulture;
    }
    var addDeduction = thresholdMet ? Math.min(excess, addTarget, limitAdd) : 0;
    var totalDeduction = basicDeduction + addDeduction;

    var shortfall = thresholdMet ? 0 : Math.max(0, threshold - totalUsage);
    var savedTax = totalDeduction * rate;           // 소득세 절감
    var savedTaxLocal = savedTax * 1.1;            // 지방소득세 포함
    var effectiveRate = totalUsage > 0 ? totalDeduction / totalUsage : 0;

    return {
      year: year,
      salary: salary,
      threshold: threshold,
      totalUsage: totalUsage,
      thresholdMet: thresholdMet,
      shortfall: shortfall,
      thresholdStage: thresholdStage,
      thresholdDeducted: deducted,
      gross: gross,
      parts: {
        credit: partCredit,
        check: partCheck,
        culture: partCulture,
        market: partMarket,
        transit: partTransit
      },
      usage: { credit: credit, check: check, transitSpecial: transitSpecial, cultureSpecial: cultureSpecial, marketSpecial: marketSpecial },
      cultureEligible: cultureEligible,
      baseRaw: baseRaw,
      limitBasic: limitBasic,
      basicDeduction: basicDeduction,
      excess: excess,
      addTarget: addTarget,
      limitAdd: limitAdd,
      addDeduction: addDeduction,
      totalDeduction: totalDeduction,
      effectiveRate: effectiveRate,
      rate: rate,
      savedTax: savedTax,
      savedTaxLocal: savedTaxLocal,
      children: children
    };
  }

  return { calc: calc };
});
