(function aqmaApp() {
  "use strict";
  const main = document.getElementById("main");
  const dialog = document.getElementById("dialog");
  const baseSource = "https://sites.google.com/hanyang.ac.kr/aqma";
  const topics = window.AQMA_TOPICS,
    people = window.AQMA_PEOPLE,
    director = window.AQMA_DIRECTOR,
    updates = window.AQMA_PUBLICATION_UPDATES || {papers:[],dates:{}},
    papers = window.AQMA_PUBLICATIONS.concat(updates.papers),
    resources = window.AQMA_RESOURCES;
  const years = [
    ...new Set(papers.map((p) => p.year).filter(Number.isInteger)),
  ].sort((a, b) => b - a);
  const oldest = years.at(-1),
    newest = years[0],
    activeCount = people.filter((p) => !p.group.startsWith("alumni")).length;
  const dateOf = p => p.published || updates.dates[p.number] || String(p.year);
  const allPapers = [...papers].sort((a, b) =>
    b.year - a.year || dateOf(b).localeCompare(dateOf(a)) || Number(b.number) - Number(a.number));
  const paperByNumber = new Map(papers.map((p) => [String(p.number), p]));
  const pageSize = 12;
  const icons = {
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    search:
      '<circle cx="10.3" cy="10.3" r="6.4"/><path d="m15.2 15.2 5.3 5.3"/>',
    cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
    doc: '<path d="M5.5 3h8l4.5 4.5V21h-12zM13 3v5h5M8.5 12h6.5m-6.5 4h5"/>',
    sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M10 9v12"/>',
    folder: '<path d="M3 7V4h6l2 2h9v2M3 8h18l-2 12H3z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4H4v12h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    reset: '<path d="M4 11a8 8 0 1 1 1 5M4 5v6h6"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.5"/>',
  };
  const navItems = [
    ["about", "연구실 소개", "About"],
    ["research", "연구 분야", "Research"],
    ["people", "연구진", "People"],
    ["publications", "논문", "Publications"],
    ["resources", "자료실", "Resources"],
    ["contact", "문의", "Contact"],
  ];
  const groups = [
    ["director", "책임교수", "Lab director"],
    ["postdoc", "박사후·연구교수", "Postdoctoral researchers"],
    ["visiting", "초빙교수", "Visiting professors"],
    ["visitor", "방문연구원", "Visiting researchers"],
    ["graduate", "대학원생", "Graduate researchers"],
    ["alumni-phd", "박사 졸업생", "PhD alumni"],
    ["alumni-ms", "석사 졸업생", "Master’s alumni"],
  ];
  const searchAliases = {
    흡착: ["adsorp", "adsorb"],
    촉매: ["cataly"],
    광촉매: ["photocatal"],
    소재: ["material"],
    센서: ["sensor", "sensing"],
    기체: ["gas"],
    탄소: ["carbon"],
    이산화탄소: ["carbon dioxide", "co2", "co₂"],
    포름알데히드: ["formaldehyde"],
    벤젠: ["benzene"],
    톨루엔: ["toluene"],
    수은: ["mercury"],
    공기질: ["air quality"],
    대기질: ["air quality"],
    휘발성유기화합물: ["volatile organic", "voc"],
    미세먼지: ["particulate", "pm2.5"],
    금속유기골격체: ["metal-organic", "metal–organic", "mof"],
  };
  let savedLanguage = "ko";
  try {
    savedLanguage = localStorage.getItem("aqma-language") || "ko";
  } catch {}
  const languageHint =
    new URLSearchParams(location.search).get("lang") || savedLanguage;
  let lang = languageHint === "en" ? "en" : "ko";
  let page = "home",
    detail = "",
    observer = null,
    viewer = null,
    clearVisual = null;
  let pub = {},
    directory = {};
  const t = (ko, en) => (lang === "ko" ? ko : en);
  const tr = (value) =>
    typeof value === "string"
      ? value
      : value?.[lang] || value?.en || value?.ko || "";
  const n = (value) =>
    Number(value).toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icon = (name) =>
    `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${icons[name] || ""}</svg>`;
  const link = (path, label, cls = "text-link") =>
    `<a class="${cls}" href="#/${path}">${esc(label)}</a>`;
  const outside = (url, label, cls = "text-link") =>
    `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const isExternal = (url) => /^https?:\/\//i.test(String(url || ""));
  const media = (src, alt, cls) =>
    `<img class="${cls}" src="./${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  const field = (id, label, value) =>
    `<label class="field" for="${id}">${icon("search")}<span class="sr-only">${esc(label)}</span><input type="search" id="${id}" value="${esc(value)}" placeholder="${esc(label)}" autocomplete="off"></label>`;
  const select = (id, label, options, value) =>
    `<label class="select-field" for="${id}"><span class="sr-only">${esc(label)}</span><select id="${id}">${options.map(([k, v]) => `<option value="${esc(k)}"${String(value) === String(k) ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
  const brand = (campus = false) =>
    `<a class="brand ${campus ? "campus-brand" : ""}" href="#/" aria-label="${t("AQMA Lab 홈", "AQMA Lab home")}"><img class="brand-symbol" width="44" height="44" src="./assets/${campus ? "hanyang-symbol" : "aqma-symbol"}.svg" alt="${campus ? t("한양대학교","Hanyang University") : ""}"><span class="brand-stack"><strong class="brand-word">AQMA <small>LAB</small></strong>${campus ? '<span class="brand-name" lang="ko">대기질 및 소재응용 연구실</span>' : ""}</span></a>`;
  function header() {
    const active = page === "director" ? "people" : page;
    document.getElementById("header").innerHTML =
      `<div class="wrap head-row">${brand(true)}
 <nav class="nav" id="primary-nav" aria-label="${t("주 메뉴", "Main navigation")}">${navItems.map(([key, ko, en]) => `<a href="#/${key}" ${active === key ? 'aria-current="page"' : ""}>${t(ko, en)}</a>`).join("")}</nav>
 <div class="head-tools"><button type="button" class="theme-toggle"></button><div class="langs" role="group" aria-label="${t("언어 선택", "Choose language")}"><button data-lang="ko" lang="ko" aria-label="한국어" aria-pressed="${lang === "ko"}">KO</button><button data-lang="en" lang="en" aria-label="English" aria-pressed="${lang === "en"}">EN</button></div><button class="menu-toggle" data-menu aria-controls="primary-nav" aria-expanded="false" aria-label="${t("메뉴 열기", "Open menu")}">${icon("menu")}</button></div></div>`;
    document.getElementById("skip").textContent = t(
      "본문으로 이동",
      "Skip to content",
    );
  }
  function footer() {
    document.getElementById("footer").className = "footer";
    document.getElementById("footer").innerHTML =
      `<div class="wrap"><div class="footer-main"><div>${brand()}<p class="footer-name">${t("한양대학교 대기질 및 소재응용 연구실", "Air Quality & Materials Application Lab")}<br>${t("건설환경공학과 · 서울캠퍼스", "Civil & Environmental Engineering · Seoul")}</p></div><nav class="footer-links" aria-label="${t("하단 메뉴", "Footer navigation")}">${navItems.map(([id, ko, en]) => link(id, t(ko, en), "")).join("")}</nav><div class="foot-contact"><a href="mailto:kkim61@hanyang.ac.kr">kkim61@hanyang.ac.kr</a><a href="tel:+82222202325">+82 2 2220 2325</a>${link("contact", t("재성토목관 614호", "Jaeseong Building · Room 614"), "")}</div></div><div class="footer-bottom"><span>© AQMA Lab, Hanyang University</span>${outside(baseSource + "/home", t("기존 연구실 홈페이지", "Original lab website"), "")}</div></div>`;
  }
  function top(title, description) {
    return `<header class="page-top"><h1>${esc(title)}</h1><p>${esc(description)}</p></header>`;
  }
  function sectionHead(title, description, path, label) {
    return `<div class="section-head"><div><h2>${esc(title)}</h2>${description ? `<p>${esc(description)}</p>` : ""}</div>${path ? link(path, label) : ""}</div>`;
  }
  function paperRow(p) {
    const label =
      p.status === "retracted"
        ? ` <span class="retraction">${t("철회", "Retracted")}</span>`
        : "";
    const hasUrl = isExternal(p.url), target = hasUrl ? p.url : "https://scholar.google.com/scholar?q=" + encodeURIComponent(p.title);
    const action = hasUrl ? t("출판 정보 열기","Open publication") : t("제목으로 학술검색","Search the title on Google Scholar");
    return `<article class="pub-line"><span class="pub-year">${esc(p.year)}<small class="pub-no">No.${esc(p.number)}</small></span><div><button class="pub-title" data-pub="${esc(p.number)}" lang="en">${esc(p.title)}</button>${label}<p class="pub-detail">${esc(p.authors)}</p><p class="pub-venue">${esc(p.venue)}${window.AQMA_METRICS.slot(p, false, lang)}</p></div><a class="pub-open" href="${esc(target)}" target="_blank" rel="noopener noreferrer" title="${esc(action)}" aria-label="${esc(action + ' · ' + p.title)}">${icon("doc")}</a></article>`;
  }
  let atlasTopic = "";
  function atlasOptions() {
    return {lang, topics, selected:atlasTopic, onSelect:id=>{atlasTopic=id;}};
  }
  function home() {
    const period = `${oldest}–${newest}`;
    return `${window.AQMA_MAP.markup(atlasOptions())}
 <div class="facts"><div class="wrap fact-inner"><a class="fact" href="#/publications"><strong>${n(papers.length)}</strong><span>${t("수록 논문", "Archived publications")}</span></a><div class="fact"><strong>${period}</strong><span>${t("논문 수록 기간", "Publication years")}</span></div><a class="fact" href="#/people"><strong>${n(activeCount)}</strong><span>${t("연구진", "Lab members")}</span></a></div></div>
 <section class="home-section band-white"><div class="wrap">${sectionHead(t("최근 논문", "Recent publications"), "", "publications", t("논문 전체 보기", "View the archive"))}<div class="pub-list reveal">${allPapers.slice(0, 3).map(paperRow).join("")}</div></div></section>
 <section class="home-section"><div class="wrap prof-strip reveal">${media(director.photo, tr(director.name), "prof-portrait")}<div><span class="kicker">${t("연구실 책임교수", "Principal investigator")}</span><h2>${esc(tr(director.name))}${t(" 교수", "")}</h2><p>${t("김기현 교수는 대기환경공학과 소재공학을 접목해 공기 중 오염물질의 측정과 제거를 연구합니다. 한양대학교 건설환경공학과에서 AQMA Lab을 이끌고 있습니다.", "Ki-Hyun Kim leads AQMA Lab in Hanyang’s Department of Civil and Environmental Engineering. His research brings air quality engineering and materials science together to measure and remove airborne pollutants.")}</p><div class="button-row">${link("director", t("교수 소개", "Professor profile"), "btn btn-outline")}${link("people", t("연구진 만나기", "Meet the team"))}</div></div></div></section>`;
  }
  function about() {
    const strengths = [
      {
        title: t("공기 중 오염물질의 정량 분석", "Quantifying airborne pollutants"),
        body: t("표준가스를 만들고 시료 채취·저장 중의 손실을 측정합니다. 이렇게 얻은 농도를 바탕으로 소재가 포집한 양을 평가합니다.", "We generate standard gases and measure losses during sampling and storage. These measurements underpin our estimates of how much pollutant a material captures."),
        route: "research/sensing", action: t("분석 방법 보기", "Explore our methods")
      },
      {
        title: t("흡착과 산화를 함께 보는 소재 설계", "Designing for capture and oxidation"),
        body: t("활성탄과 금속산화물을 결합해 포름알데히드와 톨루엔을 포집합니다. 유출 가스와 산화 생성물을 분석해 표면에서 일어나는 변화를 추적합니다.", "We combine activated carbon with metal oxides to capture formaldehyde and toluene. Outlet gases and oxidation products reveal what happens at the surface."),
        route: "research/adsorption", action: t("반응성 흡착 연구", "Explore reactive adsorption")
      },
      {
        title: t("소재에서 공기청정기까지의 성능 평가", "Testing from material to air purifier"),
        body: t("필터층에서 오염물질이 다시 검출되는 시점을 측정하고, 공기청정기에서는 청정공기공급률(CADR)과 반복 운전 성능을 평가합니다.", "We track when pollutants break through a filter bed, then evaluate clean air delivery rate and performance over repeated operation in an air purifier."),
        paper: "1005", action: t("공기청정기 평가 논문", "Read the purifier study")
      }
    ];
    const cards = strengths.map(item => `<article class="strength-card"><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p>${item.route ? link(item.route, item.action) : `<button class="text-link" data-pub="${item.paper}">${esc(item.action)}</button>`}</article>`).join("");
    return `<div class="wrap page about-overview"><header class="page-top"><h1>${t("연구실 소개","About the lab")}</h1>
      <p>${t("AQMA는 한양대학교 건설환경공학과에서 공기 중 오염물질을 측정하고, 이를 포집·분해하는 소재와 정화 장치를 연구합니다.","At Hanyang University’s Department of Civil and Environmental Engineering, AQMA measures airborne pollutants and studies the materials and devices that capture and transform them.")}</p></header>
      <section class="about-strengths" aria-labelledby="strengths-title"><h2 id="strengths-title">${t("연구실의 강점","Research strengths")}</h2><div class="strength-grid">${cards}</div></section>
      <div class="about-lower"><section><h2>${t("연구 환경","Research environment")}</h2><p>${t("연구진은 각자의 질문에 맞춰 표준가스 발생부터 기기 분석과 성능 검증까지 직접 경험합니다.","Researchers develop their own questions and work across standard gas generation, instrumental analysis and performance testing.")}</p>${link("people",t("연구진 만나기","Meet the team"))}</section>
      <section><h2>${t("함께 연구하기","Join the lab")}</h2><p>${t("대기환경과 환경소재에 관심 있는 학부 연구생과 석사·석박사통합·박사과정 지원자를 모집합니다.","We welcome undergraduate researchers and prospective master’s, combined MS–PhD and doctoral students interested in air quality and environmental materials.")}</p>${link("contact",t("지원 및 문의","Contact the lab"),"btn btn-lime")}</section></div></div>`;
  }
  function researchOptions() {
    return {selected:detail,lang,topics,methods:window.AQMA_METHODS,byNumber:paperByNumber};
  }
  function research() { return window.AQMA_EXPLORER.render(researchOptions()); }
  function nameFor(p) {
    const hasKo = (s) => /[가-힣]/.test(s || "");
    if (lang === "ko" && hasKo(p.altName)) return p.altName;
    if (lang === "en" && hasKo(p.name) && p.altName && !hasKo(p.altName))
      return p.altName;
    return p.name;
  }
  function initials(name) {
    if (/[가-힣]/.test(name)) return name.replace(/\s/g, "").slice(-2);
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .filter((v, i, a) => i === 0 || i === a.length - 1)
      .map((v) => v[0])
      .join("")
      .toUpperCase();
  }
  function person(p) {
    const name = nameFor(p),
      other = name === p.name ? p.altName : p.name;
    const title =
      p.group === "director" ? link("director", name, "") : esc(name);
    const portrait = p.photo
      ? media(p.photo, name, "person-img")
      : `<div class="person-img person-placeholder" aria-hidden="true">${esc(initials(name))}</div>`;
    return `<article class="person-card">${p.group === "director" ? `<a href="#/director" aria-label="${t("책임교수 소개", "Director profile")}">${portrait}</a>` : portrait}<h3>${title}</h3>${other && other !== name ? `<div class="secondary">${esc(other)}</div>` : ""}<p class="person-role">${esc(tr(p.role))}</p>${tr(p.note) ? `<p class="person-note">${esc(tr(p.note))}</p>` : ""}${p.emails.map((email) => `<div><a class="person-mail" href="mailto:${esc(email)}">${esc(email)}</a></div>`).join("")}${p.group === "director" ? link("director", t("교수 소개", "View profile")) : ""}</article>`;
  }
  function alum(p) {
    return `<div class="alum">${esc(nameFor(p))}${tr(p.note) ? `<small>${esc(tr(p.note))}</small>` : ""}</div>`;
  }
  function getPeople() {
    const query = normalize(directory.q || "");
    return people.filter(
      (p) =>
        (directory.group === "all" ||
          p.group === directory.group ||
          (directory.group === "alumni" && p.group.startsWith("alumni"))) &&
        (!query ||
          normalize(
            [
              p.name,
              p.altName,
              p.role.en,
              p.role.ko,
              p.note.en,
              p.note.ko,
            ].join(" "),
          ).includes(query)),
    );
  }
  function peopleResults() {
    const found = getPeople();
    const count = t(
      `${n(found.length)}개 명단 항목`,
      `${n(found.length)} directory ${found.length === 1 ? "entry" : "entries"}`,
    );
    return `<div class="pub-meta" role="status">${count}</div>${
      found.length
        ? groups
            .map(([id, ko, en]) => {
              const entries = found.filter((p) => p.group === id);
              if (!entries.length) return "";
              const alumni = id.startsWith("alumni");
              return `<section class="people-group"><h2>${t(ko, en)} <span class="secondary">${n(entries.length)}</span></h2><div class="${alumni ? "alumni-list" : "people-grid"}">${entries.map(alumni ? alum : person).join("")}</div></section>`;
            })
            .join("")
        : `<p class="empty">${t("이름 또는 소속에 맞는 구성원이 없습니다.", "No members match this name or affiliation.")} <button class="clear-button" data-people-clear>${t("검색 초기화", "Clear search")}</button></p>`
    }`;
  }
  function team() {
    const choices = [
      ["all", "전체", "All"],
      ...groups.filter((g) => !g[0].startsWith("alumni")),
      ["alumni", "졸업생", "Alumni"],
    ];
    return `<div class="wrap page">${top(t("연구진", "People"), t("대기질 및 소재응용 연구실의 교수, 연구원, 대학원생과 졸업생을 소개합니다.", "Meet the faculty, researchers, graduate students and alumni of the Air Quality & Materials Application Lab."))}
 <div class="filters">${field("people-q", t("이름 또는 소속 검색", "Search names or affiliations"), directory.q)}</div><div class="chips" role="group" aria-label="${t("연구진 구분", "Filter by role")}">${choices.map(([id, ko, en]) => `<button class="chip" data-group="${id}" aria-pressed="${directory.group === id}">${t(ko, en)}</button>`).join("")}</div><div id="people-results">${peopleResults()}</div></div>`;
  }
  function profile() {
    const timelines = [
      ["education", "학력", "Education"],
      ["career", "주요 경력", "Career"],
      ["honors", "수상 및 선정", "Honors and recognition"],
    ];
    return `<div class="wrap page"><div class="profile-hero">${media(director.photo, tr(director.name), "")}<div><span class="kicker">${t("연구실 책임교수", "Principal investigator")}</span><h1>${esc(tr(director.name))}</h1><h2>${esc(tr(director.title))}</h2><p class="secondary">${esc(tr(director.office))}</p><div class="profile-links">${director.profiles.map((p) => outside(lang === "ko" && p.urlKo ? p.urlKo : p.url, lang === "ko" && p.labelKo ? p.labelKo : p.label, "")).join("")}</div><a class="text-link" href="mailto:${esc(director.email)}">${icon("mail")}${esc(director.email)}</a></div></div>
 <section class="bio-grid"><h2>${t("소개", "Biography")}</h2><div class="body-copy">${String(
   tr(director.bio),
 )
   .split(/\n+/)
   .filter(Boolean)
   .map((v) => `<p>${esc(v)}</p>`)
   .join(
     "",
   )}</div></section>${timelines.map(([key, ko, en]) => `<section class="bio-grid"><h2>${t(ko, en)}</h2><ul class="timeline">${director[key].map((x) => `<li><time>${esc(x.date)}</time><span>${esc(tr(x.label))}</span></li>`).join("")}</ul></section>`).join("")}</div>`;
  }
  function normalize(value) {
    return String(value || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u2010-\u2014]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }
  const searchText = new Map(
    papers.map((p) => [
      p.number,
      normalize(
        [p.number, p.citation, p.title, p.authors, p.venue, p.url].join(" "),
      ),
    ]),
  );
  function filteredPapers() {
    const query=pub.q.trim();
    const labelled=query.match(/^(?:no\.?\s*|#\s*|\()(\d+)\)?$/i);
    const exactNumber=labelled ? String(Number(labelled[1])) :
      /^\d+$/.test(query) && paperByNumber.has(query) && !years.includes(Number(query)) ? query : "";
    const terms = normalize(pub.q)
      .split(" ")
      .filter(Boolean)
      .map((word) => [word, ...(searchAliases[word] || [])].map(normalize));
    const matched = allPapers.filter(
      (p) =>
        (!pub.year || String(p.year) === pub.year) &&
        (exactNumber ? String(p.number)===exactNumber : terms.every((alts) =>
          alts.some((needle) => searchText.get(p.number).includes(needle)))),
    );
    if (pub.sort === "asc") matched.reverse();
    return matched;
  }
  function pager(pageNumber, total) {
    if (total < 2) return "";
    const numbers = [
      ...new Set([
        1,
        ...[pageNumber - 1, pageNumber, pageNumber + 1].filter(
          (p) => p > 1 && p < total,
        ),
        total,
      ]),
    ].sort((a, b) => a - b);
    const buttons = numbers
      .map(
        (v, i) =>
          `${i && v - numbers[i - 1] > 1 ? '<span aria-hidden="true">…</span>' : ""}<button data-page="${v}" ${v === pageNumber ? 'aria-current="page"' : ""} aria-label="${t(`${v}페이지`, `Page ${v}`)}">${v}</button>`,
      )
      .join("");
    return `<nav class="pagination" aria-label="${t("논문 검색 결과 페이지", "Publication result pages")}"><button data-page="${pageNumber - 1}" ${pageNumber === 1 ? "disabled" : ""}>${t("이전", "Previous")}</button>${buttons}<button data-page="${pageNumber + 1}" ${pageNumber === total ? "disabled" : ""}>${t("다음", "Next")}</button></nav>`;
  }
  function archiveResults(matched) {
    const total = Math.max(1, Math.ceil(matched.length / pageSize));
    pub.page = Math.max(1, Math.min(pub.page, total));
    const start = (pub.page - 1) * pageSize,
      end = Math.min(start + pageSize, matched.length);
    return `<div class="pub-meta"><span role="status">${t(`검색 결과 ${n(matched.length)}편`, `${n(matched.length)} ${matched.length === 1 ? "publication" : "publications"}`)}</span><span>${matched.length ? t(`${n(start + 1)}–${n(end)}번째`, `${n(start + 1)}–${n(end)} shown`) : ""}</span></div>${matched.length ? `<div class="pub-list">${matched.slice(start, end).map(paperRow).join("")}</div>${pager(pub.page, total)}` : `<p class="empty">${t("조건에 맞는 논문이 없습니다.", "No publications match these filters.")} <button class="clear-button" data-pub-clear>${t("필터 초기화", "Reset filters")}</button></p>`}`;
  }
  function archiveTabs(section = "") {
    const tabs = [["", t("논문 목록","Publication list")], ["insights", t("대표 성과","Research highlights")], ["stats", t("5년 통계","Five-year statistics")]];
    return `<nav class="archive-tabs" aria-label="${t("논문 탐색","Explore publications")}">${tabs.map(([key,label]) =>
      `<a href="#/publications${key ? "/" + key : ""}" ${section===key?'aria-current="page"':""}>${label}</a>`).join("")}</nav>`;
  }
  function archive() {
    if(detail==="insights") return `<div class="wrap page">${top(t("대표 연구 성과","Research highlights"),t("AQMA 연구원이 제1저자 또는 공동제1저자로 참여한 논문 다섯 편입니다.","Five papers with an AQMA first or joint first author."))}${archiveTabs(detail)}${window.AQMA_FEATURED.render(lang)}</div>`;
    if(detail==="stats") return `<div class="wrap page">${top(t("5년 통계","Five-year statistics"),t("최근 5개 연도의 논문 수를 비교하고, 연구 주제별로 해당 논문을 찾아보세요.","Compare publication counts across five calendar years and explore the papers by research topic."))}${archiveTabs(detail)}<div id="insight-root"></div></div>`;
    const matched = filteredPapers();
    const checked = updates.checkedAt ? new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
      timeZone:"Asia/Seoul",year:"numeric",month:"short",day:"numeric"
    }).format(new Date(updates.checkedAt)) : "";
    return `<div class="wrap page">${top(t("논문 아카이브", "Publication archive"), t(`${oldest}–${newest}년 논문 ${n(papers.length)}편을 제목, 저자, 학술지 또는 연도로 찾을 수 있습니다. 논문 제목과 인용 정보는 원문으로 표시합니다.`, `Search ${n(papers.length)} entries from ${oldest} to ${newest} by title, author, journal or year. Titles and citations retain their original language.`))}
 ${archiveTabs()}<div class="archive-sources"><div class="archive-references">${checked ? `<span>${t("OpenAlex 확인","OpenAlex last checked")} ${esc(checked)}</span>` : ""}${outside("https://scholar.google.com/citations?user=RpkzepcAAAAJ&view_op=list_works&sortby=pubdate",t("김기현 교수 Google Scholar","Professor Kim on Google Scholar"))}</div>
 <button class="btn btn-green archive-excel" type="button" data-pub-excel ${matched.length ? "" : "disabled"} title="${t("검색 결과 전체를 연도별 시트로 저장","Save all matching publications in yearly sheets")}">${icon("sheet")}<span>${t("엑셀 다운로드","Download Excel")}</span></button></div>
 <p id="export-message" role="status"></p><div class="filters">${field("pub-q", t("제목·저자·학술지 검색", "Search title, author or journal"), pub.q)}${select("pub-year", t("발표 연도", "Publication year"), [["", t("전체 연도", "All years")], ...years.map((y) => [y, y])], pub.year)}${select(
   "pub-sort",
   t("정렬 순서", "Sort order"),
   [
     ["desc", t("최신순", "Newest first")],
     ["asc", t("오래된순", "Oldest first")],
   ],
   pub.sort,
 )}<button class="clear-button" data-pub-clear>${t("초기화", "Reset")}</button></div>
 <div id="pub-results">${archiveResults(matched)}</div></div>`;
  }
  // Keep the workbook code and supplementary records off the landing page.
  const exportScripts = new Map();
  function loadExportScript(src) {
    if (!exportScripts.has(src)) exportScripts.set(src, new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.onload = resolve;
      script.onerror = () => { exportScripts.delete(src); script.remove(); reject(new Error(src)); };
      script.src = src;
      document.head.append(script);
    }));
    return exportScripts.get(src);
  }
  async function downloadArchive(button) {
    const rows = filteredPapers();
    if (!rows.length || button.disabled) return;
    const label=button.querySelector("span"), normal=label.textContent, locale=lang;
    const status=document.getElementById("export-message");
    status.textContent="";
    button.disabled=true;
    button.setAttribute("aria-busy","true");
    label.textContent=t("준비 중…","Preparing…");
    try {
      const [ready] = await Promise.all([
        window.AQMA_METRICS.refresh?.() ?? true,
        loadExportScript("./data/publication-details.js"),
        loadExportScript("./publication-export.js")
      ]);
      if (!ready) throw new Error("metrics");
      if (!button.isConnected) return;
      window.AQMA_EXPORT.download(rows, locale, updates, window.AQMA_PUBLICATION_DETAILS, window.AQMA_METRICS.forPaper);
      status.textContent=t(`${n(rows.length)}편의 엑셀 파일을 준비했습니다.`,`Excel file ready · ${n(rows.length)} ${rows.length===1?"publication":"publications"}`);
    } catch {
      status.textContent=t("엑셀 파일을 만들지 못했습니다. 연결을 확인하고 다시 시도해 주세요.","Could not prepare the workbook. Check your connection and try again.");
    } finally {
      button.removeAttribute("aria-busy");
      label.textContent=normal;
      if (button.isConnected) button.disabled=!filteredPapers().length;
    }
  }
  function library() {
    return `<div class="wrap page">${top(t("연구 자료실", "Research resources"), t("연구실에서 사용하는 계산표, 재료 목록과 분석 절차입니다. 파일을 열 때 접근 권한이 있는 한양대 Google 계정으로 로그인하세요.", "Calculation sheets, a materials inventory and an analysis protocol used in the lab. Sign in to an authorized Hanyang Google account to open the original files."))}
 <div class="resource-list">${resources.map((r) => `<article class="resource"><span class="file-tag">${esc(r.type)}</span><div><h2>${esc(tr(r.title))}</h2><p>${esc(r.file)}</p></div>${outside(r.url, t("원본 열기", "Open file"), "btn btn-outline")}</article>`).join("")}</div></div>`;
  }
  function contact() {
    return `<div class="wrap page">${top(t("문의 및 오시는 길", "Contact & visit"), t("연구 협력과 대학원 진학, 학부 연구 참여에 관해 문의하실 수 있습니다.", "Get in touch about research collaborations, graduate study and undergraduate research opportunities."))}
 <div class="contact-grid"><div><section class="contact-block"><h2>${t("연구실", "Laboratory")}</h2><p>${t("서울특별시 성동구 왕십리로 222 한양대학교 재성토목관 614호", "Room 614, Jaeseong Civil Engineering Building, Hanyang University, 222 Wangsimni-ro, Seongdong-gu, Seoul 04763, Republic of Korea")}</p><div class="address-links">${outside("https://www.google.com/maps/search/?api=1&query=37.554454%2C127.044047", t("지도에서 위치 보기", "View on Google Maps"), "")}</div></section>
 <section class="contact-block"><h2>${t("김기현 교수 연구실", "Professor Kim’s office")}</h2><p>${esc(tr(director.office))}</p><div class="address-links"><a href="mailto:kkim61@hanyang.ac.kr">kkim61@hanyang.ac.kr</a><a href="mailto:kkim61@nate.com">kkim61@nate.com</a><a href="tel:+82222202325">${t("전화", "Phone")} +82 2 2220 2325</a></div></section></div>
 <aside class="contact-cta"><h2>${t("연구 참여", "Research opportunities")}</h2><p>${t("대기환경공학과 첨단 환경소재를 함께 연구할 학부 연구생과 대학원생을 수시 모집합니다. 석사, 석박사통합, 박사과정에 관심 있는 분은 김기현 교수에게 이메일로 문의해 주세요.", "We welcome undergraduate researchers and prospective master’s, integrated MS–PhD and doctoral students. Email Professor Ki-Hyun Kim to discuss opportunities in air quality engineering and advanced environmental materials.")}</p><a class="btn btn-lime" href="mailto:kkim61@hanyang.ac.kr">${icon("mail")}${t("이메일 문의", "Email the lab")}</a></aside></div></div>`;
  }
  function readRoute() {
    const hash = location.hash.slice(1).replace(/^\//, "");
    const [route, query = ""] = hash.split("?");
    const [section, sub = ""] = route.split("/");
    page = [
      "about",
      "research",
      "people",
      "director",
      "publications",
      "resources",
      "contact",
    ].includes(section)
      ? section
      : "home";
    detail = sub;
    const params = new URLSearchParams(query);
    if (page === "publications") {
      const y = params.get("year") || "";
      pub = {
        q: params.get("q") || "",
        year: years.includes(Number(y)) ? y : "",
        sort: params.get("sort") === "asc" ? "asc" : "desc",
        page: Math.max(1, Number.parseInt(params.get("page"), 10) || 1),
      };
    }
    if (page === "people") {
      const g = params.get("group") || "all";
      directory = {
        q: params.get("q") || "",
        group: ["all", "alumni", ...groups.map((x) => x[0])].includes(g)
          ? g
          : "all",
      };
    }
  }
  function storeFilters() {
    const params = new URLSearchParams();
    if (page === "publications") {
      if (pub.q) params.set("q", pub.q);
      if (pub.year) params.set("year", pub.year);
      if (pub.sort !== "desc") params.set("sort", pub.sort);
      if (pub.page > 1) params.set("page", pub.page);
    }
    if (page === "people") {
      if (directory.q) params.set("q", directory.q);
      if (directory.group !== "all") params.set("group", directory.group);
    }
    const u = new URL(location.href);
    u.hash = "/" + page + (params.size ? "?" + params : "");
    history.replaceState(history.state, "", u);
  }
  function motion() {
    observer?.disconnect();
    main
      .querySelectorAll(".research-entry,.bio-grid,.contact-block")
      .forEach((el) => el.classList.add("reveal"));
    if (
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      "IntersectionObserver" in window
    ) {
      observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.remove("waiting");
              observer.unobserve(e.target);
            }
          }),
        { threshold: 0.08 },
      );
      document.querySelectorAll(".reveal").forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight * 0.97) {
          el.classList.add("waiting");
          observer.observe(el);
        }
      });
    }
    window.AQMAGraphics.drawArts();
    window.AQMA_EXPLORER.poster(main.querySelector("[data-poster]"));
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
  }
  function render(preserveScroll = false) {
    const scroll = window.scrollY;
    clearVisual?.(); clearVisual=null;
    closeDialog();
    readRoute();
    header();
    footer();
    document.documentElement.lang = lang;
    window.AQMA_THEME.updateButton();
    const view = {
      home,
      about,
      research,
      people: team,
      director: profile,
      publications: archive,
      resources: library,
      contact,
    };
    main.innerHTML = view[page]();
    if(page==="home") {
      clearVisual=window.AQMA_MAP.mount(main.querySelector(".material-atlas"),atlasOptions());
    }
    else atlasTopic="";
    if(page==="publications" && detail==="stats") clearVisual=window.AQMA_INSIGHTS.mount(main.querySelector("#insight-root"), {papers,byNumber:paperByNumber,lang});
    window.AQMA_METRICS.paint();
    const title =
      page === "home"
        ? t(
            "한양대학교 대기질 및 소재응용 연구실",
            "Air Quality & Materials Application Lab",
          )
        : page === "director"
          ? tr(director.name)
          : page === "publications" && detail === "insights" ? t("대표 연구 성과","Research highlights")
          : page === "publications" && detail === "stats" ? t("5년 통계","Five-year statistics")
          : t(...navItems.find((item) => item[0] === page).slice(1));
    document.title = `${title} · AQMA Lab`;
    document.querySelector('meta[name="description"]').content = t(
      "한양대학교 대기질 및 소재응용 연구실의 연구, 연구진, 논문 및 연구 자료입니다.",
      "Research, people, publications and resources of the Air Quality & Materials Application Lab at Hanyang University.",
    );
    if (!preserveScroll) main.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      window.scrollTo({top:preserveScroll ? scroll : 0, behavior:"instant"});
      motion();
    });
  }
  function updateArchive() {
    const matched = filteredPapers();
    document.getElementById("pub-results").innerHTML = archiveResults(matched);
    const excel = document.querySelector("[data-pub-excel]");
    excel.disabled = excel.hasAttribute("aria-busy") || !matched.length;
    document.getElementById("export-message").textContent="";
    storeFilters();
  }
  function updatePeople() {
    document.getElementById("people-results").innerHTML = peopleResults();
    document
      .querySelectorAll("[data-group]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.group === directory.group),
        ),
      );
    storeFilters();
  }
  function resetArchive() {
    pub = { q: "", year: "", sort: "desc", page: 1 };
    document.getElementById("pub-q").value = "";
    document.getElementById("pub-year").value = "";
    document.getElementById("pub-sort").value = "desc";
    updateArchive();
  }
  function setMenu(open) {
    const nav = document.getElementById("primary-nav"),
      btn = document.querySelector("[data-menu]");
    nav.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute(
      "aria-label",
      open ? t("메뉴 닫기", "Close menu") : t("메뉴 열기", "Open menu"),
    );
    btn.innerHTML = icon(open ? "close" : "menu");
  }
  function setLanguage(next) {
    if (next === lang) return;
    lang = next;
    try {
      localStorage.setItem("aqma-language", next);
    } catch {}
    if (location.protocol !== "file:") {
      const u = new URL(location.href);
      u.searchParams.set("lang", next);
      history.replaceState(history.state, "", u);
    }
    render(true);
    document
      .querySelector(`[data-lang="${next}"]`)
      .focus({ preventScroll: true });
  }
  function openPanel(markup, kind) {
    if (dialog.open) dialog.close();
    dialog.className = kind === "model" ? "model-dialog" : "";
    dialog.innerHTML = markup;
    dialog.showModal();
    document.body.classList.add("modal-open");
    dialog.querySelector("[data-close]")?.focus({ preventScroll: true });
  }
  function xButton() {
    return `<button class="dialog-x" data-close aria-label="${t("닫기", "Close")}">${icon("close")}</button>`;
  }
  function openPaper(num) {
    const p = paperByNumber.get(num);
    if (!p) return;
    const targeted = isExternal(p.url);
    const url = targeted
      ? p.url
      : "https://scholar.google.com/scholar?q=" + encodeURIComponent(p.title);
    const warning =
      p.status === "retracted" && isExternal(p.noticeUrl)
        ? `<p class="notice">${outside(p.noticeUrl, t("출판사 철회 공지", "Publisher’s retraction notice"), "text-link")}</p>`
        : "";
    openPanel(
      `<div class="dialog-panel">${xButton()}<div class="kicker">${esc(p.year)} · ${esc(p.venue || t("논문", "Publication"))}</div><h2 id="dialog-title" lang="en">${esc(p.title)}</h2>${warning}${window.AQMA_METRICS.slot(p, true, lang)}<p class="citation" lang="en">${esc(p.citation)}</p><div class="button-row">${outside(url, targeted ? t("출판 정보 열기", "Open publication") : t("제목으로 학술검색", "Search the title"), "btn btn-green")}<button class="btn btn-outline" data-copy="${esc(num)}">${icon("copy")}${t("인용 복사", "Copy citation")}</button><span class="secondary" role="status" id="copy-status"></span></div></div>`,
      "paper",
    );
  }
  async function copyCitation(num) {
    const text = paperByNumber.get(num)?.citation;
    if (!text) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.cssText = "position:fixed;left:0;top:0;opacity:0";
      dialog.append(field);
      field.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
      field.remove();
    }
    const msg = document.getElementById("copy-status");
    if (msg)
      msg.textContent = ok
        ? t("복사했습니다.", "Copied.")
        : t(
            "인용문을 선택해 복사해 주세요.",
            "Select the citation and copy it.",
          );
  }
  function openSimulation(mode, topic) {
    if(!window.AQMASimulation || !["adsorption","reactive","photo","thermal","methanation","co2rr"].includes(mode)) return;
    viewer?.destroy(); viewer=null;
    const title=mode==="reactive"?t("반응성 흡착 → 촉매 산화","Reactive adsorption → catalytic oxidation"):t("3D 반응 시뮬레이션","3D reaction simulations");
    openPanel(`<div class="viewer sim-viewer">${xButton()}<h2 id="dialog-title">${title}</h2><div id="reaction-viewer"></div></div>`,"model");
    const molecule=topic==="carbon" && mode==="adsorption" ? "co2" : undefined;
    const material=topic==="thermal" && mode==="thermal" ? "joule" : undefined;
    viewer=window.AQMASimulation.mount(document.getElementById("reaction-viewer"),{mode,lang,molecule,material});
  }
  dialog.addEventListener("close", () => {
    viewer?.destroy();
    viewer = null;
    document.body.classList.remove("modal-open");
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeDialog();
    }
  });
  document.getElementById("skip").addEventListener("click", (e) => {
    e.preventDefault();
    main.focus();
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest("button,a");
    if (!el) {
      if (!e.target.closest(".site-head")) setMenu(false);
      return;
    }
    if (el.matches("[data-menu]")) {
      setMenu(el.getAttribute("aria-expanded") !== "true");
      return;
    }
    if (document.getElementById("primary-nav").classList.contains("is-open"))
      setMenu(false);
    if (el.dataset.researchChoice && page==="research" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if(location.hash!==el.hash) history.pushState(null,"",el.href);
      readRoute();
      const panel=main.querySelector(".research-panel");
      main.querySelectorAll("[data-research-choice]").forEach(a=>{
        if(a.dataset.researchChoice===detail)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
      });
      panel.innerHTML=window.AQMA_EXPLORER.view(researchOptions());
      window.AQMA_EXPLORER.poster(panel.querySelector("[data-poster]"));return;
    }
    if (
      el.matches('a[href^="#/"]') &&
      el.hash === location.hash &&
      !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey
    ) {
      e.preventDefault();
      render();
      return;
    }
    if (el.dataset.lang) {
      setLanguage(el.dataset.lang);
      return;
    }
    if (el.dataset.simulation) { openSimulation(el.dataset.simulation,el.dataset.simTopic);return; }
    if (el.hasAttribute("data-close")) {
      closeDialog();
      return;
    }
    if (el.hasAttribute("data-pub")) {
      openPaper(el.dataset.pub);
      return;
    }
    if (el.hasAttribute("data-copy")) {
      copyCitation(el.dataset.copy);
      return;
    }
    if (el.hasAttribute("data-page")) {
      pub.page = Number(el.dataset.page) || 1;
      updateArchive();
      document
        .getElementById("pub-results")
        .scrollIntoView({ block: "start", behavior: "instant" });
      document
        .querySelector("#pub-results .pub-title")
        ?.focus({ preventScroll: true });
      return;
    }
    if (el.hasAttribute("data-pub-excel")) {
      downloadArchive(el);
      return;
    }
    if (el.hasAttribute("data-pub-clear")) {
      resetArchive();
      document.getElementById("pub-q").focus({ preventScroll: true });
      return;
    }
    if (el.hasAttribute("data-people-clear")) {
      directory = { q: "", group: "all" };
      document.getElementById("people-q").value = "";
      updatePeople();
      return;
    }
    if (el.dataset.group) {
      directory.group = el.dataset.group;
      updatePeople();
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "pub-q") {
      pub.q = e.target.value;
      pub.page = 1;
      updateArchive();
    }
    if (e.target.id === "people-q") {
      directory.q = e.target.value;
      updatePeople();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "pub-year" || e.target.id === "pub-sort") {
      pub[e.target.id === "pub-year" ? "year" : "sort"] = e.target.value;
      pub.page = 1;
      updateArchive();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !dialog.open &&
      document.getElementById("primary-nav").classList.contains("is-open")
    ) {
      setMenu(false);
      document.querySelector("[data-menu]").focus();
    }
  });
  window.matchMedia("(min-width:831px)").addEventListener("change", (e) => {
    if (e.matches) setMenu(false);
  });
  window.addEventListener("hashchange", () => render());
  render();
})();
