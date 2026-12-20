/* 데일리픽 계산기 — 모두의카드(K-패스) 교통비 환급 계산 로직
 * 기준: 2026년 10월 이용분부터 적용 중인 현행 기준 (2026-12-20 확인)
 *  - 유형별 정률 환급률: 일반·청소년 20% / 청년·어르신·2자녀·(서울 제대군인) 30% / 3자녀 이상 50% / 저소득 53.3%
 *  - 정액형 기준금액: 수도권·일반 지방권·우대지원·특별지원 4개 권역 × 3개 유형군
 *  - 매달 기본형(정률)·정액형 일반형·정액형 플러스형 중 가장 큰 금액이 자동 적용
 *  - 2027년 환급률·기준금액·시차 인센티브는 국토교통부 공고 전(2027년 1월 확인 필요)
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) { module.exports = factory(); return; }
  root.DailyPick = root.DailyPick || {};
  root.DailyPick.kpass = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var TYPES = {
    general: { label: '일반 (만 35~64세)', rate: 0.20, group: 0 },
    teen: { label: '청소년 (만 13~18세)', rate: 0.20, group: 0 },
    youth: { label: '청년 (만 19~34세·서울 만 39세)', rate: 0.30, group: 1 },
    veteran: { label: '제대군인 청년 할인 (서울·2027.1.1~)', rate: 0.30, group: 1 },
    senior: { label: '어르신 (만 65세 이상)', rate: 0.30, group: 1 },
    two: { label: '다자녀 2자녀', rate: 0.30, group: 1 },
    three: { label: '다자녀 3자녀 이상', rate: 0.50, group: 2 },
    low: { label: '저소득 (기초수급·차상위)', rate: 0.533, group: 2 }
  };

  /** 정액형 기준금액 [일반형, 플러스형] — 유형군 0: 일반·청소년 / 1: 청년·2자녀·어르신·제대군인 / 2: 3자녀 이상·저소득 */
  var REGIONS = {
    metro: {
      label: '수도권 (서울·경기·인천)',
      base: [[62000, 100000], [55000, 90000], [45000, 80000]]
    },
    local: {
      label: '일반 지방권 (부산·대전·광주·대구·울산·세종·제주·충북 등)',
      base: [[55000, 95000], [50000, 85000], [40000, 75000]]
    },
    prefer: {
      label: '우대지원 지역 (경기 가평·연천, 인천 강화·옹진 등 44곳)',
      base: [[50000, 90000], [45000, 80000], [35000, 70000]]
    },
    special: {
      label: '특별지원 지역 (강원 양구·화천, 충북 괴산·단양 등 40곳)',
      base: [[45000, 85000], [40000, 75000], [30000, 65000]]
    }
  };

  function calc(inp) {
    inp = inp || {};
    var total = Math.max(0, Number(inp.monthly) || 0);
    var high = Math.min(total, Math.max(0, Number(inp.highFare) || 0));
    var type = TYPES[inp.type] || TYPES.general;
    var region = REGIONS[inp.region] || REGIONS.metro;
    var tripsOk = inp.trips15 !== false;

    if (!tripsOk) {
      return {
        total: total, highFare: high, rate: type.rate, tripsOk: false,
        base: 0, general: 0, plus: 0, best: 0, method: '해당 없음',
        monthly: 0, yearly: 0, effectiveRate: 0,
        message: '월 15회 미만 이용 시 환급 대상이 아닙니다. (가입 첫 달은 15회 미만도 기본형 환급)'
      };
    }

    var base = Math.floor(total * type.rate);
    var genBase = region.base[type.group][0];
    var plusBase = region.base[type.group][1];
    var general = Math.max(0, (total - high) - genBase);
    var plus = Math.max(0, total - plusBase);

    var best = Math.max(base, general, plus);
    var method = '해당 없음';
    if (best > 0) {
      if (best === base) method = '기본형(정률)';
      else if (best === general) method = '정액형 일반형';
      else method = '정액형 플러스형';
    }

    return {
      total: total,
      highFare: high,
      rate: type.rate,
      tripsOk: true,
      base: base,
      general: general,
      plus: plus,
      genBase: genBase,
      plusBase: plusBase,
      best: best,
      method: method,
      monthly: best,
      yearly: best * 12,
      effectiveRate: total > 0 ? best / total : 0,
      message: ''
    };
  }

  return { calc: calc, TYPES: TYPES, REGIONS: REGIONS };
});
