/* Descriptive five-calendar-year trends for the archive's title categories. */
(() => {
  "use strict";

  const seoulYear = new Intl.DateTimeFormat("en", { timeZone: "Asia/Seoul", year: "numeric" });
  const excludedPairTargets = new Set(["voc-monitoring", "tobacco-smoke", "co2-conversion"]);

  function categoryCount(groups, category, id) {
    if (typeof id !== "string" || !id) return null;
    if (category !== "pairs") {
      const entries = groups?.[category];
      const entry = Array.isArray(entries) && entries.find(group => group.id === id);
      return Number.isInteger(entry?.count) && entry.count >= 0 ? entry.count : null;
    }
    const ids = id.split("--");
    if (ids.length !== 2 || excludedPairTargets.has(ids[1])) return null;
    const material = groups?.materials?.find(group => group.id === ids[0]);
    const target = groups?.targets?.find(group => group.id === ids[1]);
    if (!Array.isArray(material?.numbers) || !Array.isArray(target?.numbers)) return null;
    const materials = new Set(material.numbers.map(String));
    const targets = new Set(target.numbers.map(String));
    return [...targets].filter(number => materials.has(number)).length;
  }

  function slope(points, field) {
    // The five equally spaced years have centred offsets −2, −1, 0, 1, 2.
    // Their squared sum is 10; the centred offsets sum to zero.
    const weighted = points.reduce((sum, point, index) => sum + (index - 2) * point[field], 0);
    return Math.abs(weighted) < 1e-12 ? 0 : weighted / 10;
  }

  function compute(annual, category, itemId, endYear, asOf = new Date()) {
    const currentYear = Number(seoulYear.format(new Date(asOf)));
    const to = endYear == null ? currentYear : Number(endYear);
    const from = to - 4;
    // Both arrays of single-year summaries and the insights page's Map expose values().
    const byYear = new Map();
    for (const summary of annual.values()) {
      if (summary && summary.from === summary.to) byYear.set(summary.from, summary);
    }
    const points = Array.from({ length: 5 }, (_, index) => {
      const year = from + index;
      const summary = year <= currentYear ? byYear.get(year) : undefined;
      const total = Number.isInteger(summary?.total) && summary.total >= 0 ? summary.total : null;
      const value = total === null ? null : categoryCount(summary.groups, category, itemId);
      const count = value !== null && value <= total ? value : null;
      const percent = count !== null && total > 0 ? 100 * count / total : null;
      return { year, count, total, percent, provisional: year === currentYear };
    });
    const result = {
      from, to, points, countSlope: null, percentSlope: null,
      direction: "unavailable", provisional: points.some(point => point.provisional)
    };
    // A missing year, a missing category or an empty annual archive cannot
    // support a comparison. A known category absent in a populated year can.
    if (points.some(point => point.percent === null)) return result;
    if (points.every(point => point.count === 0)) {
      result.direction = "none";
      return result;
    }
    result.countSlope = slope(points, "count");
    result.percentSlope = slope(points, "percent");
    const tenths = Math.round(10 * result.countSlope);
    if (tenths > 1) result.direction = "up";
    else if (tenths < -1) result.direction = "down";
    else result.direction = points.every(point => point.count === points[0].count) ? "flat" : "mixed";
    return result;
  }

  window.AQMA_ANNUAL_TRENDS = { compute };
})();
