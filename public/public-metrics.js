(() => {
  const catalog = window.AQMA_JOURNAL_METRICS;
  const state = catalog.seed;
  const {journalKeys, metricKey, normalizeJournal} = window.AQMA_JOURNAL_MATCH;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function content(key, detail, lang) {
    const row = state?.values[key];
    if (!row) return "";
    const parts = [];
    if (row.jif !== null) {
      const jif = typeof row.jif === "number" ? row.jif.toFixed(1) : row.jif;
      parts.push("<span>JIF " + escape(jif) + "</span>");
    }
    if (row.mrn !== null) parts.push("<span>mrnIF " + escape(row.mrn.toFixed(2)) + "</span>");
    parts.push("<span>" + escape(state.year) + (lang === "ko" ? "년 지표" : " metrics") + "</span>");
    if (detail && row.category) parts.push("<span data-mrn-field>" + escape(row.category) + " · " +
      (lang === "ko" ? row.total + "종 중 " + row.rank + "위" : "rank " + row.rank + " of " + row.total) + "</span>");
    return parts.join("");
  }
  function lookup(paper) {
    const name = normalizeJournal(paper.venue);
    const keys = catalog.unmapped.includes(String(paper.number)) ? [] :
      journalKeys(paper,catalog.names,catalog.papers[paper.number]);
    return {name, keys, key:keys.length ? metricKey(keys,name,state) : undefined};
  }
  function forPaper(paper) {
    const {key, keys} = lookup(paper);
    return {year:state?.year, row:state?.values[key], keys};
  }
  function slot(paper, detail, lang) {
    const {name, keys, key} = lookup(paper);
    if (catalog.unmapped.includes(String(paper.number))) return "";
    return '<span class="metric-slot' + (detail ? ' detail' : '') + '" data-journal-keys="' + escape(keys.join("|")) +
      '" data-metric-name="' + escape(name) + '">' + content(key, detail, lang) + '</span>';
  }
  function paint() {
    const lang = document.documentElement.lang;
    for (const element of document.querySelectorAll("[data-journal-keys]")) {
      const key = metricKey(element.dataset.journalKeys.split("|"),element.dataset.metricName,state);
      element.innerHTML = content(key, element.classList.contains("detail"), lang);
    }
  }
  window.AQMA_METRICS = { slot, paint, forPaper };
})();
