/* Group the existing archive statistics into the five research topics. */
(() => {
  "use strict";

  const descriptions = {
    materials: {
      ko: "MOF, COF, 다공성·활성 탄소 또는 다공성 유기 고분자를 제목에서 확인한 논문입니다.",
      en: "Titles identify a MOF, COF, porous or activated carbon, or a porous organic polymer."
    },
    adsorption: {
      ko: "흡착·흡착제 연구와 기체 오염물질의 촉매 산화를 집계합니다. 분석용 흡착만 다룬 제목은 제외하고, 광·열·전기화학으로 분류된 산화는 흡착도 명시한 경우에 포함합니다.",
      en: "Counts adsorption research and catalytic oxidation of gas pollutants. Purely analytical sorbents are excluded. Oxidation classified as light-driven, thermal or electrochemical counts here when adsorption is also identified."
    },
    photo: {
      ko: "광촉매·광유도 처리로 분류된 제목을 집계합니다. CO₂ 광환원과 광전기촉매도 이 항목에 들어갑니다.",
      en: "Counts titles classified as photocatalysis or light-driven treatment, including CO₂ photoreduction and photoelectrocatalysis."
    },
    thermal: {
      ko: "제목에서 열촉매 또는 열 구동 산화가 확인된 논문입니다. 구축 중인 줄 히팅 장치는 이 편수에 포함되지 않습니다.",
      en: "Counts titles identifying thermal catalysis or thermally driven oxidation. The Joule-heating apparatus under development is separate from this publication count."
    },
    carbon: {
      ko: "CO₂ 포집·격리 또는 전환·활용으로 분류된 논문입니다. 두 항목에 해당해도 한 편으로 셉니다.",
      en: "Combines CO₂ capture or sequestration with conversion or use. A paper that addresses both counts once."
    }
  };

  const methodology = {
    ko: "최근 5개 연도의 논문 제목을 기준으로 집계합니다. 철회·중복을 제외하고 같은 분야에서는 한 편을 한 번 셉니다. 한 논문이 여러 분야에 해당할 수 있습니다.",
    en: "Counts are based on titles from the five most recent calendar years. Retracted works and duplicates are excluded. Each paper counts once per topic and may appear in multiple topics."
  };

  function fromSummary(summary) {
    const { groups } = summary;
    const numbered = new Map(Object.values(groups).flat().map(group => [group.id, group.numbers]));
    const collect = (...ids) => new Set(ids.flatMap(id => numbered.get(id)));

    // Retain adsorption as a treatment even when the same work also measures
    // the pollutant. A title solely about a sampling sorbent belongs to analysis.
    const analytical = collect("analytical-separation", "sensing");
    const treatment = new Set(groups.targets
      .filter(group => group.id !== "voc-monitoring" && group.id !== "tobacco-smoke")
      .flatMap(group => group.numbers));
    const adsorption = new Set(numbered.get("adsorption").filter(number =>
      !analytical.has(number) || treatment.has(number)));

    // Oxidation alone is ambiguous across the research branches.
    const gasPollutants = collect("voc-treatment", "hydrogen-sulfide", "nitrogen-oxides", "ammonia");
    const otherMechanisms = collect("photocatalysis", "thermal-catalysis", "electrochemistry");
    for (const number of numbered.get("catalytic-oxidation")) {
      if (gasPollutants.has(number) && !otherMechanisms.has(number)) adsorption.add(number);
    }

    const memberships = {
      materials: collect("mof", "cof", "porous-carbon", "porous-polymers"),
      adsorption,
      photo: collect("photocatalysis"),
      thermal: collect("thermal-catalysis"),
      carbon: collect("co2-capture", "co2-conversion")
    };
    const topics = Object.entries(memberships).map(([id, numbers]) => ({
      id,
      count: numbers.size,
      share: summary.total ? numbers.size / summary.total : 0,
      numbers: [...numbers].sort((a, b) => Number(b) - Number(a)),
      description: descriptions[id]
    })).sort((a, b) => b.count - a.count);

    // Dense rank keeps tied positive counts at the same visual size. A topic
    // with no evidence in the window has no rank.
    const counts = [...new Set(topics.map(topic => topic.count))];
    for (const topic of topics) topic.rank = topic.count ? counts.indexOf(topic.count) + 1 : null;
    return { from: summary.from, to: summary.to, total: summary.total, topics, methodology };
  }

  function compute(papers, endYear) {
    // Match the time zone and inclusive five-year window used on the insights page.
    const year = endYear ?? Number(new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Seoul", year: "numeric"
    }).format(new Date()));
    return fromSummary(window.AQMA_ANALYTICS.compute(papers, year));
  }

  window.AQMA_BRANCH_FREQUENCY = { compute, fromSummary };
})();
