(() => {
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);
  const external = (url, text, cls = "") =>
    `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

  function render(lang) {
    const data = window.AQMA_FEATURED_REVIEWS;
    const ko = lang === "ko";
    const t = (kr, en) => ko ? kr : en;
    const cards = data.papers.map(paper => {
      const titleId = "featured-" + paper.number;
      const labels = t("저자", "Authors");
      const date = paper.onlineYear !== paper.year
        ? t(paper.year+"년 권호 · "+paper.onlineYear+"년 온라인 공개",paper.year+" issue · online "+paper.onlineYear)
        : String(paper.year);
      return `<article class="featured-paper" aria-labelledby="${titleId}">
        <div class="featured-meta"><span>${esc(date)} · ${t("리뷰","Review")}</span>
          <span class="featured-jif">${data.jifYear} JIF <strong>${paper.jif.toFixed(1)}</strong></span></div>
        <h3 id="${titleId}">${esc(paper.topic[lang])}</h3>
        <p class="featured-journal" lang="en">${esc(paper.journal)}</p>
        <p class="featured-title" lang="en">${external(paper.url,paper.title)}</p>
        <p class="featured-summary">${esc(paper.summary[lang])}</p>
        <div class="featured-authorship"><p><b>${labels}</b> ${esc(paper.authors.join(", "))}</p>
          <p>${esc(paper.credit[lang])}</p></div>
        <div class="featured-links">${external(paper.url,t("논문 원문","Read the paper"),"featured-original")}
          <button type="button" class="text-link" data-pub="${paper.number}">${t("아카이브에서 보기","Archive entry")}</button></div>
      </article>`;
    }).join("");
    const sourceLinks = data.journals.map(journal => external(journal.url,journal.name)).join(" · ");
    const tiedPapers = data.papers.filter(paper =>
      data.papers.some(other => other !== paper && other.jif === paper.jif)
    );
    const asOf = new Intl.DateTimeFormat(ko ? "ko-KR" : "en-GB", {
      dateStyle: "long", timeZone: "UTC"
    }).format(new Date(data.asOf + "T00:00:00Z"));
    const tieNote = tiedPapers.length ? `<p>${t("JIF가 같은 대표 논문의 OpenAlex 인용 수", "OpenAlex citations for selected papers tied on JIF")}
      (${esc(asOf)}) · ${tiedPapers.map(paper => external(paper.citationsUrl,
        paper.authors[0] + " " + paper.citations + t("회", " citations"))).join(" / ")}</p>` : "";
    return `<section class="featured-section" aria-labelledby="featured-title">
      <div class="featured-heading"><h2 id="featured-title">${t("대표 논문 5편","Five selected reviews")}</h2>
        <span>2022–2026 · ${t("2026년 집계 중","2026 in progress")}</span></div>
      <details class="featured-method"><summary>${t("선정 기준과 출처","Selection and sources")}</summary>
        <p>${t("AQMA 연구원이 제1저자 또는 공동제1저자로 참여한 논문을 선정했습니다. 동일 DOI의 중복 기록과 철회 논문을 제외한 뒤, ISSN으로 대조한 2025 저널 영향력지수(JIF)가 높은 순으로 정렬했습니다. JIF가 같으면 OpenAlex 인용 수가 많은 논문을, 인용 수도 같으면 최근에 발표한 논문을 앞에 두었습니다.","The first or a joint first author of each selected paper was an AQMA researcher. We removed duplicate DOIs and retracted papers, matched journals by ISSN and ranked papers by 2025 Journal Impact Factor (JIF). An equal JIF was resolved by the higher OpenAlex citation count, then by the more recent publication date.")} ${external(data.teamUrl,t("AQMA 연구진 명단","AQMA team directory"))}</p>
        <p>${t("게재 연도는 권호 기준입니다. 2025 JIF는 Clarivate가 2026년에 발표한 저널 지표입니다.","Publication years refer to journal issues. The 2025 JIF is a journal-level metric released by Clarivate in 2026.")} ${external(data.jcrUrl,t("2026 JCR 발표","2026 JCR release"))} · ${sourceLinks}</p>
        ${tieNote}
      </details><div class="featured-grid">${cards}</div></section>`;
  }
  window.AQMA_FEATURED = {render};
})();
