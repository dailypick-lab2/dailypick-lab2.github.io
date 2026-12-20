/* 데일리픽 계산기 — 2027 전기차·테슬라 보조금 & 실구매가 계산 로직
 * 기준일: 2026-12-20
 *  - 2026년: 확정 기준 (국비 중·대형 최대 580만, 소형 530만 / 가격계수 5,300만·8,500만 / 개소세 감면 300만·취득세 140만)
 *  - 2027년: 예산 2조 1,403억·43만 대 확정(2026-12-02). 차종별 국비·지자체 보조금은 2027년 1분기 지침·공고 전.
 *    가격 기준선은 2026년 지침이 예고한 '5,000만 원 미만 100%, 5,000~8,000만 원 50%, 8,000만 원 이상 0%'를 적용한 예상치.
 *    개소세 감면 한도 200만 원은 국회 통과(공포 전), 취득세 감면 70만 원은 정부안(국회 심의 중, 미통과 시 0원).
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.ev = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var YEARS = {
    2026: {
      label: '2026년 (확정 기준)',
      priceFull: 5300,   // 미만 100%
      priceHalf: 8500,   // 이상 8,500만 원 미만 50%
      priceZero: 8500,   // 이상 0%
      exciseCap: 300,    // 개별소비세 감면 한도(만 원)
      acqCap: 140        // 취득세 감면 한도(만 원)
    },
    2027: {
      label: '2027년 (예산 확정 · 지침 발표 전 예상)',
      priceFull: 5000,
      priceHalf: 8000,
      priceZero: 8000,
      exciseCap: 200,
      acqCap: 70         // 정부안 70만 원(미통과 시 0원)
    }
  };

  /* 2026년 기준 차종별 국고보조금(만 원 · 무공해차 통합누리집, 가격계수 반영 후)과 대표 판매가(세제 감면 반영 전 표시가) */
  var MODELS = [
    { id: 'tesla_y_rwd', brand: '테슬라', name: 'Model Y 프리미엄 RWD', price: 4999, national: 170, note: '400km, 2026년 12월 가격' },
    { id: 'tesla_y_lr', brand: '테슬라', name: 'Model Y 프리미엄 롱레인지 AWD', price: 6699, national: 210, note: '505km, 2026년 12월 가격' },
    { id: 'tesla_yl', brand: '테슬라', name: 'Model Y L 6인승', price: 7299, national: 215, note: '543km, 2026년 12월 가격' },
    { id: 'tesla_3_rwd', brand: '테슬라', name: 'Model 3 RWD', price: 4699, national: 168, note: '2026년 12월 가격' },
    { id: 'tesla_3_lr', brand: '테슬라', name: 'Model 3 프리미엄 롱레인지 RWD', price: 5999, national: 420, note: '488km, 2026년 국가보조금 최상위 테슬라' },
    { id: 'ioniq5_lr', brand: '현대', name: '아이오닉5 롱레인지 2WD 19인치', price: null, national: 564, note: '가격은 견적서의 세제 감면 전 정가를 입력하세요' },
    { id: 'ioniq6_lr', brand: '현대', name: '아이오닉6 롱레인지 2WD', price: null, national: 570, note: '가격은 견적서의 세제 감면 전 정가를 입력하세요' },
    { id: 'ev3_lr', brand: '기아', name: 'EV3 롱레인지 2WD', price: null, national: 555, note: '가격은 견적서의 세제 감면 전 정가를 입력하세요' },
    { id: 'ev6_lr', brand: '기아', name: '더 뉴 EV6 롱레인지 2WD 19인치', price: null, national: 570, note: '가격은 견적서의 세제 감면 전 정가를 입력하세요' },
    { id: 'ev9_lr', brand: '기아', name: 'EV9 롱레인지 2WD 19인치', price: null, national: 270, note: '가격은 견적서의 세제 감면 전 정가를 입력하세요' }
  ];

  /* 거주 지역별 '지자체 보조금 = 국비 × 비율' (2026년 12월 무공해차 통합누리집·지자체 공고 기준 참고치) */
  var REGIONS = [
    { id: 'seoul', label: '서울특별시 (국비의 30%)', ratio: 0.30 },
    { id: 'metro', label: '인천·부산·대구·광주·대전·울산·세종 (30%)', ratio: 0.30 },
    { id: 'suwon', label: '경기 수원시 (41%)', ratio: 0.41 },
    { id: 'hwaseong', label: '경기 화성시 (33%)', ratio: 0.33 },
    { id: 'gyeonggi', label: '경기 기타 시·군 평균 (43%)', ratio: 0.43 },
    { id: 'gangwon', label: '강원 평균 (50%)', ratio: 0.50 },
    { id: 'jeju', label: '제주 (69%)', ratio: 0.69 },
    { id: 'gyeongnam', label: '경남 평균 (44%)', ratio: 0.44 },
    { id: 'localAvg', label: '지방 도 지역 평균 (86%)', ratio: 0.86 },
    { id: 'none', label: '보조금 없음 / 예산 소진 (0%)', ratio: 0 },
    { id: 'custom', label: '직접 입력', ratio: null }
  ];

  var EXTRAS = {
    none: { label: '해당 없음', add: 0, ratio: 0 },
    youthFirst: { label: '청년·생애 첫 차 (국비 +20%)', ratio: 0.20, add: 0 },
    lowIncome: { label: '기초생활수급·차상위 (국비 +20%)', ratio: 0.20, add: 0 },
    kids2: { label: '다자녀 2자녀 (+100만 원)', ratio: 0, add: 100 },
    kids3: { label: '다자녀 3자녀 (+200만 원)', ratio: 0, add: 200 },
    kids4: { label: '다자녀 4자녀 이상 (+300만 원)', ratio: 0, add: 300 }
  };

  /** 가격계수: 1 / 0.5 / 0 */
  function priceFactor(price, year) {
    var rule = YEARS[year] || YEARS[2027];
    var p = Number(price) || 0;
    if (p <= 0) return 1;
    if (p < rule.priceFull) return 1;
    if (p < rule.priceZero) return 0.5;
    return 0;
  }

  /**
   * 세제 혜택 계산 (만 원 단위)
   * 소비자가격(부가세 포함) = 과세표준 × (1 + 개소세 5% + 교육세 1.5%) × 1.1 = 과세표준 × 1.1715
   * 개소세·교육세·부가세 감면은 통상 제조사 표시 가격에 이미 반영되어 있으므로 '참고 혜택'으로만 표시하고,
   * 취득세는 별도로 납부하므로 감면 후 실납부액을 실구매가에 더한다.
   */
  function taxBenefits(price, year, acqScenario) {
    var rule = YEARS[year] || YEARS[2027];
    var p = Math.max(0, Number(price) || 0);
    var taxBase = p / 1.1715;                  // 개소세 과세표준(공장도)
    var excise = taxBase * 0.05;                // 개별소비세 5%
    var exciseSave = Math.min(excise, rule.exciseCap);
    var edu = excise * 0.3;                     // 교육세 = 개소세의 30%
    var eduSave = Math.min(edu, exciseSave * 0.3);
    var vatSave = (exciseSave + eduSave) * 0.1; // 부가세 10%

    var acqBase = p / 1.1;                      // 취득세 과세표준(부가세 제외)
    var acqTax = acqBase * 0.07;                // 비영업용 승용차 7%
    var acqCap = rule.acqCap;
    if (year === 2027 && acqScenario === 'none') acqCap = 0;
    var acqSave = Math.min(acqTax, acqCap);
    var acqPay = acqTax - acqSave;

    return {
      taxBase: taxBase,
      excise: excise,
      exciseSave: exciseSave,
      eduSave: eduSave,
      vatSave: vatSave,
      exciseTotalSave: exciseSave + eduSave + vatSave,
      acqBase: acqBase,
      acqTax: acqTax,
      acqCap: acqCap,
      acqSave: acqSave,
      acqPay: acqPay,
      totalSave: exciseSave + eduSave + vatSave + acqSave
    };
  }

  /**
   * inp = {
   *   year: 2026 | 2027,
   *   price: 차량 표시 가격(만 원, 옵션 제외·세제 감면 반영 전 정가),
   *   national: 2026년 기준 차종별 국고보조금(만 원),
   *   regionRatio: 0~ (지방비/국비 비율),
   *   tradeIn: boolean (3년 이상 내연차 교체 전환지원금),
   *   extra: 'none' | 'youthFirst' | ...,
   *   acqScenario: 'cap70' | 'none' (2027년 취득세 감면 시나리오)
   * }
   */
  function calc(inp) {
    inp = inp || {};
    var year = Number(inp.year) === 2026 ? 2026 : 2027;
    var rule = YEARS[year];
    var price = Math.max(0, Number(inp.price) || 0);
    var nationalBase = Math.max(0, Number(inp.national) || 0); // 2026년 기준 국비
    var ratio = Math.max(0, Number(inp.regionRatio) || 0);
    var extra = EXTRAS[inp.extra] || EXTRAS.none;

    var f2026 = priceFactor(price, 2026);
    var fYear = priceFactor(price, year);

    // 2026년 확정 국비를 기준으로 선택 연도의 가격 기준선 변화만 반영
    var national = 0;
    if (fYear > 0 && nationalBase > 0) {
      if (price <= 0) {
        national = nationalBase; // 가격 미입력 시 가격계수 미적용
      } else if (f2026 > 0) {
        national = nationalBase * (fYear / f2026);
      } else {
        national = nationalBase; // 2026년 기준 국비가 이미 50% 반영된 값인 경우
      }
    }
    national = Math.round(national);

    var local = Math.round(national * ratio);
    var subsidyRaw = national + local;

    // 전환지원금(국비분): 국고보조금의 20%, 최대 100만 원 (국비 500만 원 이상은 100만 원)
    var tradeInSubsidy = 0;
    if (inp.tradeIn && national > 0) {
      tradeInSubsidy = Math.round(Math.min(100, national * 0.20));
    }

    // 추가 지원 (2026년 지침 기준)
    var extraSubsidy = 0;
    if (national > 0) {
      extraSubsidy = Math.round(national * extra.ratio + extra.add);
    }

    var totalSubsidy = national + local + tradeInSubsidy + extraSubsidy;
    var tax = taxBenefits(price, year, inp.acqScenario === 'none' ? 'none' : 'cap70');

    // 최종 실구매가 = 차량 표시 가격 − 보조금 합계 + 취득세(감면 후 실납부)
    var finalPrice = Math.max(0, price - totalSubsidy + tax.acqPay);
    var invoiceAfterSubsidy = Math.max(0, price - totalSubsidy);

    return {
      year: year,
      yearLabel: rule.label,
      price: price,
      nationalBase: nationalBase,
      national: national,
      local: local,
      tradeInSubsidy: tradeInSubsidy,
      extraSubsidy: extraSubsidy,
      extraLabel: extra.label,
      totalSubsidy: totalSubsidy,
      subsidyRaw: subsidyRaw,
      factor2026: f2026,
      factorYear: fYear,
      priceThresholdFull: rule.priceFull,
      priceThresholdZero: rule.priceZero,
      exciseCap: rule.exciseCap,
      tax: tax,
      acqPay: tax.acqPay,
      acqSave: tax.acqSave,
      taxTotalSave: tax.totalSave,
      exciseTotalSave: tax.exciseTotalSave,
      invoiceAfterSubsidy: invoiceAfterSubsidy,
      finalPrice: finalPrice,
      totalBenefit: totalSubsidy + tax.acqSave + tax.exciseTotalSave,
      noSubsidy: fYear === 0 || national === 0
    };
  }

  return {
    calc: calc,
    taxBenefits: taxBenefits,
    priceFactor: priceFactor,
    YEARS: YEARS,
    MODELS: MODELS,
    REGIONS: REGIONS,
    EXTRAS: EXTRAS
  };
});
