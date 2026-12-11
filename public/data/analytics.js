/* Title-based classification for the AQMA publications archive. One work can
 * match several labels. A label records title evidence, including in reviews. */
(function () {
  "use strict";

  const families = {
    materials: [
      ["metal-oxides", "금속 산화물·복합 산화물", "Metal oxides / mixed oxides"],
      ["titania", "이산화티타늄(TiO₂)", "Titanium dioxide (TiO₂)"],
      ["mof", "금속–유기 골격체(MOF)", "Metal–organic frameworks (MOFs)"],
      ["cof", "공유 유기 골격체(COF)", "Covalent organic frameworks (COFs)"],
      ["porous-carbon", "다공성·활성 탄소", "Porous / activated carbon"],
      ["carbon-nitrides", "탄소 질화물", "Carbon nitrides"],
      ["bismuth-materials", "비스무트 함유 소재", "Bismuth-containing materials"],
      ["silica", "실리카·나노실리카", "Silica / nanosilica"],
      ["carbon-dots", "탄소점·탄소 양자점", "Carbon dots / carbon quantum dots"],
      ["graphenic", "그래핀·흑연", "Graphene / graphite"],
      ["biochar", "바이오차", "Biochar"],
      ["mxenes", "맥신(MXene)", "MXenes"],
      ["layered-hydroxides", "층상 이중 수산화물(LDH)", "Layered double hydroxides (LDHs)"],
      ["imprinted-polymers", "분자 각인 고분자", "Molecularly imprinted polymers"],
      ["porous-polymers", "다공성 유기 고분자·유기 골격체", "Porous organic polymers / frameworks"],
      ["noble-metals", "백금·팔라듐·은·금 함유 소재", "Pt-, Pd-, Ag- or Au-containing materials"],
      ["ionic-liquids", "이온성 액체·심층 공융 용매", "Ionic liquids / deep eutectic solvents"]
    ],
    targets: [
      ["voc-treatment", "휘발성 유기화합물(VOC) 처리", "VOC treatment"],
      ["generic-vocs", "VOC·방향족 탄화수소군 처리", "VOC / aromatic hydrocarbon class treatment"],
      ["formaldehyde", "포름알데히드 처리", "Formaldehyde treatment"],
      ["toluene", "톨루엔 처리", "Toluene treatment"],
      ["benzene", "벤젠 처리", "Benzene treatment"],
      ["other-vocs", "기타 명시된 VOC 처리", "Other named VOC treatment"],
      ["hydrogen-sulfide", "황화수소 처리", "Hydrogen sulfide treatment"],
      ["nitrogen-oxides", "질소산화물 처리", "Nitrogen oxide treatment"],
      ["ammonia", "암모니아 처리", "Ammonia treatment"],
      ["co2-capture", "이산화탄소 포집·격리", "CO₂ capture / sequestration"],
      ["co2-conversion", "이산화탄소 전환·활용", "CO₂ conversion / use"],
      ["water-treatment", "물·폐수 정화", "Water / wastewater treatment"],
      ["dyes", "염료 처리", "Dye treatment"],
      ["pesticides", "농약 처리", "Pesticide treatment"],
      ["pharmaceuticals", "의약물질·항생제 처리", "Pharmaceutical / antibiotic treatment"],
      ["metal-contaminants", "금속 오염물질 처리", "Metal contaminant treatment"],
      ["voc-monitoring", "VOC 측정·검출·노출", "VOC measurement, sensing or exposure"],
      ["tobacco-smoke", "담배 연기·노출", "Tobacco smoke / exposure"]
    ],
    methods: [
      ["photocatalysis", "광촉매·광유도 처리", "Photocatalysis / light-driven treatment"],
      ["adsorption", "흡착·흡착제", "Adsorption / adsorbents"],
      ["thermal-catalysis", "열촉매", "Thermocatalysis"],
      ["catalytic-oxidation", "촉매 산화", "Catalytic oxidation"],
      ["heterojunctions", "이종접합·쇼트키 접합 설계", "Heterojunction / Schottky junction design"],
      ["sensing", "센싱·검출", "Sensing / detection"],
      ["ccus", "이산화탄소 포집·활용·저장", "CO₂ capture, use or storage"],
      ["electrochemistry", "전기화학·전기촉매", "Electrochemistry / electrocatalysis"],
      ["water-splitting", "수소 생산·물 분해", "Hydrogen production / water splitting"],
      ["analytical-separation", "시료 추출·채취·크로마토그래피", "Sample extraction, sampling or chromatography"],
      ["modeling", "모델링·시뮬레이션·예측", "Modelling, simulation or prediction"],
      ["dft", "밀도범함수이론(DFT)", "Density functional theory (DFT)"],
      ["ai", "인공지능·머신러닝", "AI / machine learning"]
    ]
  };

  const entities = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", thinsp: " ",
    ensp: " ", emsp: " ", hairsp: " ", minus: "-", hyphen: "-", ndash: "-", mdash: "-",
    shy: "", sol: "/", middot: "·", alpha: "α", beta: "β", gamma: "γ"
  };

  function plainTitle(value) {
    return String(value || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (full, token) => {
      const name = token.toLowerCase();
      if (name[0] !== "#") return entities[name] ?? full;
      const point = name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    }).replace(/<\/?[\w:-]+(?:\s[^<>]*?)?\s*\/?>/g, "").normalize("NFKC")
      .replace(/[‐‑‒–—―−]/g, "-").replace(/[\u00ad\u200b-\u200d\ufeff]/g, "")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }

  const oxide = /\b(?:(?:metal(?:lic)?|bimetal(?:lic)?|titanium|manganese|nickel|iron|copper|zinc|cerium|alumin(?:um|ium)|silver|lead(?:\(ii\))?|cobalt(?:\s*\(ii,iii\))?|zirconium|tungsten|vanadium|magnesium|tin|calcium)[- ]+(?:di|tri|tetr|pent|mon)?oxides?|titania|ceria|alumina|zirconia|(?:copper|nickel|zinc) (?:manganite|cobaltite)|(?:bismuth|cadmium) (?:tungstate|molybdate)|(?:spinel )?ferrites?|layered double oxides?)\b|\b(?:tio\s*2|zno|mno\s*2|ag2o|ag2o3|v2o5|co3o4|mn3o4|zn2sno4|fe2o3|fe3o4|cuo|cu2o|nio|nitio3|wo3|ceo2|zro2|tb2o3|bi2wo6|bi2moo6|mnfe2o4|al2o3|sno2)\b/;
  const titania = /\b(?:tio\s*2|titanium[- ]+dioxide|titania)\b/;
  const materialTests = {
    "metal-oxides": oxide,
    titania,
    mof: /\b(?:mofs?|metal[- ]organic[- ]frameworks?|zeolitic[- ]imidazolate[- ]frameworks?|hkust[- ]?1|uio[- ]?\d+|zif[- ]?\d+|mil[- ]?\d+[a-z]?)\b/,
    cof: /\b(?:cofs?|covalent[- ]organic[- ]frameworks?)\b/,
    "porous-carbon": /\b(?:(?:micro|meso|nano|macro)?porous[- ]+carbons?|activated[- ]+carbons?|carbon[- ]molecular[- ]sieves?)\b/,
    "carbon-nitrides": /\b(?:carbon[- ]+nitrides?|(?:g[- ]?)?c3n[45])\b/,
    "bismuth-materials": /\b(?:bismuth|biox|bioi|biobr|biocl|bi2s3|bi2wo6|bi2moo6|bi4o5br2|bio1\.5[- ]xix)\b/,
    silica: /\b(?:nano)?silica\b|\bsio2\b/,
    "carbon-dots": /\bcarbon[- ]+(?:quantum[- ]+)?(?:nano)?dots?\b/,
    graphenic: /\b(?:graphene|graphite|rgo)\b/,
    biochar: /\bbio[- ]?chars?\b/,
    mxenes: /\bmxenes?\b/,
    "layered-hydroxides": /\b(?:layered[- ]double[- ]hydroxides?|ldhs?)\b/,
    "imprinted-polymers": /\b(?:molecular(?:ly)?[- ]imprint(?:ed|ing)[- ]polyme\w*|mips?)\b/,
    "porous-polymers": /\b(?:porous[- ]organic[- ](?:polymers?|frameworks?)|hyper[- ]?cross[- ]?linked[- ]polymers?)\b/,
    "noble-metals": /\b(?:platin(?:um|ized|ised)|palladium|silver|gold|pt|pd|ag|au)(?:\d+(?:[a-z]+\d*)*)?\b/,
    "ionic-liquids": /\b(?:ionic[- ]liquids?|tsils?|deep[- ]eutectic)\b/
  };

  const formaldehyde = /\b(?:formaldehyde|hcho|ch2o)\b/;
  const toluene = /\btoluene\b/;
  const benzene = /\bbenzene\b(?![- ]*(?:rings?|linkers?|moiet\w*|dicarboxyl\w*|tricarboxyl\w*|tetracarboxyl\w*))/;
  const otherVocs = /\b(?:xylenes?|ethylbenzene|styrene|acetaldehyde|ethanol|methanol|acetone|trichloroethylene|trichloroethene|tetrachloroethylene|dichloromethane|isopropanol|n-hexane)\b/;
  const vocClass = /\b(?:vocs?|btex|volatile[- ]+(?:(?:organic|aromatic)[- ]+)?(?:compounds?|pollutants?|hydrocarbons?))\b/;
  const aromaticClass = /\b(?:mono[- ]?)?aromatic[- ]hydrocarbons?\b/;
  const polycyclic = /\b(?:polycyclic|polynuclear)\s+aromatic|\bpahs?\b/;
  const carbonDioxide = /\b(?:carbon[- ]dioxide|co\s*2\b(?!\s*\+))/;
  const caps = /\b(?:captur\w*|adsor[bp]\w*|sequest\w*|direct[- ]air[- ]capture|scrubbing)\b/;
  const co2Use = /\b(?:conversion|convert\w*|(?:photo|electro)?reduc(?:tion|ing|ed)|utili[sz](?:ation|ing|ed)|cycloaddition|transform(?:ation|ing|ed)|methanation|hydrogenation|fixation|valoris\w*|valoriz\w*)\b/;
  const hardTreatment = /\b(?:remov\w*|abat\w*|(?:photo|bio)?degrad(?:ation|ed|ing|e)|(?:photo)?minerali[sz]\w*|destru\w*|destroy\w*|(?:photo)?decompos\w*|decontamin\w*|(?:photo|phyto|bio)?remediat\w*|purif\w*|mitigat\w*|(?:photo|thermo)?oxidation|treatment|filtration)\b/;
  const adsorption = /\b(?:co[- ]?)?adsor(?:b|p)\w*/;
  const softTreatment = /\b(?:captur\w*|retention|retain(?:ed|ing)?|sorbents?)\b/;
  const analytic = /\b(?:\w*sens(?:ing|ors?)|detect\w*|monitoring|quantif\w*|quantitation|sampl(?:ing|ers?)|preconcentrat\w*|standards?|storability|exposures?|emissions?|smok(?:e|ing)|released)\b/;
  const lightProcess = /\b(?:(?:nano|quasi[- ]?)?photocatal\w*|photo(?:thermo|electro)catal\w*|photodegrad\w*|photominerali[sz]\w*|photo(?:reduction|oxidation))\b/;
  const model = /\b(?:model(?:l?ing|l?ed)|(?:kinetic|predictive|machine[- ]learning) models?|simulat(?:ions?|ed|ing)|computational|forecast(?:ing|s)?|predict(?:ion|ions|ing|ive)|extrapolat\w*|in silico)\b/;
  const dft = /\b(?:dft|density[- ]functional(?:[- ]theory|[- ]theor\w*|[- ]calculat\w*)?)\b/;
  const ai = /\b(?:artificial[- ]intelligence|machine[- ]learning|deep[- ]learning|neural[- ]networks?|random[- ]forests?|support[- ]vector[- ]machines?|gradient[- ]boosting|large[- ]language[- ]models?|ai|ml[- ](?:assisted|based|driven|guided|models?))\b/;

  // A title can mention e.g. detection of one chemical and removal of another.
  // Evaluate the role of each occurrence before assigning a treatment target.
  function compoundRoles(text, test) {
    const result = {mentioned: false, possibleTarget: false, measured: false};
    const occurrences = new RegExp(test.source, "g");
    for (const match of text.matchAll(occurrences)) {
      const before = text.slice(Math.max(0, match.index - 90), match.index);
      const after = text.slice(match.index + match[0].length, match.index + match[0].length + 90);
      const measured = /\b(?:\w*sensing|detection|monitoring|measurement|quantification|sampling|exposure|standards?)\s+(?:(?:of|to|for)\s+)?(?:(?:gaseous|airborne|gas[- ]phase)\s+)?$/.test(before) ||
        /^[- ]+(?:\w*sensors?|sensing|detection|monitoring|measurements?|quantification|exposure|standards?|released|emissions?)\b/.test(after);
      const coordinated = /\b(?:removal|adsorption|treatment|degradation)\s*(?:and|\/)\s*(?:detection|sensing|monitoring)\s+of\s+$/.test(before) ||
        /^[- ]+(?:detection|sensing|monitoring)\s*(?:and|\/)\s*(?:removal|adsorption|treatment|degradation)\b/.test(after);
      const reagent = /^[- ](?:assisted|templated|stabilized|mediated|induced)\b/.test(after);
      result.mentioned = true;
      result.measured ||= measured;
      result.possibleTarget ||= (!measured || coordinated) && !reagent;
    }
    return result;
  }

  function classify(title) {
    const t = plainTitle(title);
    const materials = Object.keys(materialTests).filter(id => materialTests[id].test(t));
    const photoText = t.replace(/\b(?:non[- ]?|without\s+)photocatal\w*/g, "");
    // The co-present vapour in a mixture and the aromatic ring of a molecule
    // do not establish that the compound itself was treated.
    const targetText = t.replace(/\b(?:with and without|in the (?:presence|absence) of)\s+[^:;,]*?(?=\s+(?:on|over|during|using|under)\b|[:;,]|$)/g, "");
    const hard = hardTreatment.test(targetText);
    const simultaneousAdsorption = /\badsorption\s*(?:and|\/)\s*(?:detection|sensing)\s+of\b/.test(targetText);
    const treatment = hard || simultaneousAdsorption || (!analytic.test(targetText) &&
      (adsorption.test(targetText) || softTreatment.test(targetText) ||
       /\b\w*catal\w*\b.{0,95}\bagainst\b|\b(?:vocs?|volatile organic compounds?)[- ]control\b|\bcontrol of (?:gaseous )?(?:vocs?|volatile organic compounds?)\b/.test(targetText)));
    const named = [formaldehyde, toluene, benzene, otherVocs].map(test => compoundRoles(targetText, test));
    const generic = [compoundRoles(targetText, vocClass)];
    if (!polycyclic.test(targetText)) generic.push(compoundRoles(targetText, aromaticClass));
    const allVocs = generic.concat(named);
    const co2 = carbonDioxide.test(t);
    const capturesCo2 = (co2 && caps.test(t)) || /\b(?:carbon[- ]captur\w*|carbon[- ]sequestration|ccus|ccs|ccu)\b/.test(t);
    const usesCo2 = (co2 && co2Use.test(t)) || /\b(?:ccus|ccu)\b|\bcarbon[- ]capture,?\s+(?:use|utili[sz]ation)\b/.test(t);
    const smoke = /\b(?:cigarettes?|tobacco|heat[- ]not[- ]burn)\b/.test(t) && /\b(?:smok\w*|exposure|released|emission\w*)\b/.test(t);
    const aqueous = /\b(?:waste[- ]?waters?|grey[- ]?water|gray[- ]?water|aqueous|aqeous|aquatic|water(?:s)?(?![- ]vapou?r))\b/.test(t);
    const waterPurpose = /\b(?:(?:waste[- ]?)?water[- ](?:purif\w*|remediat\w*|filtration|treatment)|(?:remediat\w*|purif\w*|treatment) of (?:waste[- ]?)?water)\b/.test(t);
    const pollutants = /\b(?:pollutants?|micropollutants?|contaminants?|toxic|toxin\w*|dyes?|pesticides?|antibiotics?|organophosphate|tetracycline|thiabendazole|carbendazim|thiamethoxam|bioremediation|microplastics?|polycyclic aromatic hydrocarbons?)\b/.test(t);
    const metals = /\b(?:uranium|heavy[- ]metals?(?:[- ]ions?)?|hexavalent chromium|gaseous elemental (?:mercury|hg0)|cs\(i\))/.test(targetText);
    const dye = /\b(?:dyes?\b(?![- ]+(?:photoanodes?|sensiti[sz]\w*))|congo red\b|methylene blue\b|rhodamine\b)/.test(targetText.replace(/\b(?:catalyst or )?dye sensiti[sz]\w*/g, ""));

    const targets = {
      "voc-treatment": treatment && allVocs.some(role => role.possibleTarget),
      "generic-vocs": treatment && generic.some(role => role.possibleTarget),
      formaldehyde: treatment && named[0].possibleTarget,
      toluene: treatment && named[1].possibleTarget,
      benzene: treatment && named[2].possibleTarget,
      "other-vocs": treatment && named[3].possibleTarget,
      "hydrogen-sulfide": treatment && /\b(?:hydrogen[- ]sul(?:f|ph)ide|h2s)\b/.test(targetText),
      "nitrogen-oxides": treatment && /\b(?:nox|nitrogen[- ](?:oxides?|dioxide)|nitric[- ]oxide)\b/.test(targetText),
      ammonia: treatment && /\b(?:ammonia|nh3)\b/.test(targetText),
      "co2-capture": capturesCo2,
      "co2-conversion": usesCo2,
      "water-treatment": waterPurpose || (treatment && aqueous && (pollutants || metals)) ||
        (aqueous && metals && /\breduction\b/.test(t)),
      dyes: treatment && dye,
      pesticides: treatment && /\b(?:pesticides?|herbicides?|insecticides?|thiabendazole|carbendazim|thiamethoxam)\b/.test(targetText),
      pharmaceuticals: treatment && /\b(?:pharmaceutical(?:s|[- ]pollutants?)|antibiotics?|tetracycline|levofloxacin|ciprofloxacin)\b/.test(targetText),
      "metal-contaminants": (treatment || /\breduction\b/.test(t)) && metals,
      "voc-monitoring": allVocs.some(role => role.measured) ||
        (!treatment && analytic.test(t) && allVocs.some(role => role.mentioned)),
      "tobacco-smoke": smoke
    };
    const thermal = /\b(?:photo)?thermo[- ]?catal\w*|\b(?:thermally[- ](?:driven|activated)|thermal)[- ](?:catal\w*|oxidation)\b|\bltco\b/.test(t);
    const illuminated = /\b(?:solar|(?:visible[- ])?light)[- ]driven\b/.test(t) && /\b(?:minerali[sz]\w*|degrad\w*|oxidation|reduction)\b/.test(t);
    const methods = {
      photocatalysis: lightProcess.test(photoText) || illuminated,
      adsorption: adsorption.test(t),
      "thermal-catalysis": thermal,
      "catalytic-oxidation": /\b(?:oxidation|oxidative|photoxidation|photooxidation)\b/.test(t) && /\b\w*catal(?:y|ytic)\w*\b/.test(t),
      heterojunctions: /\b(?:heterojunctions?|(?:s|step)[- ]scheme|schottky[- ](?:junctions?|barriers?))\b/.test(t),
      sensing: /\b(?:\w*sens(?:ing|ors?)|(?:nano|bio)?detect(?:ion|ing)|(?:immuno)?assays?|monitoring)\b/.test(t) ||
        (/\b(?:quantitation|quantification)\b/.test(t) && /\b(?:probes?|fluorescen\w*|colorimetric)\b/.test(t)),
      ccus: capturesCo2 || usesCo2,
      electrochemistry: /\b(?:photo)?electro(?:chemi\w*|catal\w*)\b/.test(t),
      "water-splitting": /\b(?:hydrogen[- ](?:production|generation|evolution)|(?:production|generation|evolution) of hydrogen|water[- ]splitting|solar[- ]to[- ]hydrogen)\b/.test(t),
      "analytical-separation": /\b(?:extract(?:ion|ing)|sampl(?:ing|ers?)|chromatograph\w*|preconcentrat\w*)\b/.test(t),
      modeling: model.test(t) || dft.test(t) || ai.test(t),
      dft: dft.test(t),
      ai: ai.test(t)
    };
    const matchingIds = group => Object.keys(group).filter(id => group[id]);
    return {materials, targets: matchingIds(targets), methods: matchingIds(methods)};
  }

  function archiveYear(value) {
    return /^\d{4}$/.test(String(value)) && Number(value) > 0 ? Number(value) : null;
  }

  function doiOf(paper) {
    let value = String(paper.doi || paper.DOI || paper.url || "").trim();
    try { value = decodeURIComponent(value); } catch { /* Keep the supplied form. */ }
    value = value.replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
    return /^10\.\d{4,9}\//i.test(value) ? value.split(/[?#]/, 1)[0].toLowerCase() : "";
  }

  function compute(papers, endYear, startYear) {
    const last = archiveYear(endYear) ?? new Date().getFullYear();
    const first = archiveYear(startYear) ?? last - 4;
    const from = Math.min(first, last), to = Math.max(first, last);
    const yearCounts = new Map(Array.from({length: to - from + 1}, (_, offset) => [from + offset, 0]));
    const groups = {}, coverage = {}, lookup = {};
    for (const [section, definitions] of Object.entries(families)) {
      groups[section] = definitions.map(([id, ko, en]) => ({id, ko, en, count: 0, numbers: []}));
      lookup[section] = new Map(groups[section].map(group => [group.id, group]));
      coverage[section] = 0;
    }
    const works = new Map();
    for (const paper of papers || []) {
      if (!paper) continue;
      const year = archiveYear(paper.year);
      const number = String(paper.number ?? "").trim();
      if (year === null || !number) continue;
      const doi = doiOf(paper), key = doi ? "doi:" + doi : "number:" + number;
      if (!works.has(key)) works.set(key, {records: [], retracted: false});
      const work = works.get(key);
      work.records.push({year, number, title: paper.title || ""});
      work.retracted ||= /^(?:retracted|retraction)$/i.test(paper.status || paper.type || "") ||
        paper.retracted === true || paper.is_retracted === true || paper.isRetracted === true ||
        /^retraction(?: notice)?\s*(?:\bto\b|\bof\b|:)/i.test(paper.title || "");
    }
    const compare = (a, b) => a.year - b.year || a.number.localeCompare(b.number, "en", {numeric: true});
    const selected = [];
    let excludedRetracted = 0, excludedDuplicates = 0;
    for (const work of works.values()) {
      // One DOI may occupy two archive years. Use the earliest archive year
      // consistently, even when only the later year is requested.
      const sorted = work.records.sort(compare);
      const inWindow = sorted.filter(record => yearCounts.has(record.year));
      if (work.retracted) {
        excludedRetracted += inWindow.length;
        continue;
      }
      const canonical = sorted[0];
      const present = yearCounts.has(canonical.year);
      excludedDuplicates += inWindow.length - Number(present);
      if (present) selected.push(canonical);
    }
    selected.sort((a, b) => compare(b, a));
    for (const paper of selected) {
      yearCounts.set(paper.year, yearCounts.get(paper.year) + 1);
      for (const [section, ids] of Object.entries(classify(paper.title))) {
        if (ids.length) coverage[section]++;
        for (const id of ids) {
          const group = lookup[section].get(id);
          group.count++;
          group.numbers.push(paper.number);
        }
      }
    }
    return {
      from, to, total: selected.length,
      byYear: Array.from(yearCounts, ([year, count]) => ({year, count})),
      groups, coverage, excludedRetracted, excludedDuplicates
    };
  }

  window.AQMA_ANALYTICS = {compute};
})();
